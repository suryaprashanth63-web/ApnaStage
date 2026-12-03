import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as Linking from 'expo-linking';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AudioRecorderBox } from '@/components/AudioRecorderBox';
import { CollabRequestModal } from '@/components/CollabRequestModal';
import { MiniPlayerBar } from '@/components/MiniPlayerBar';
import { useAuth } from '@/context/AuthContext';
import { isDirectAudioUrl, usePlayer } from '@/context/PlayerContext';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import {
  createCollabRequest,
  fetchArtistById,
  fetchCollabsBetween,
  fetchDirectMessages,
  fetchRawDrops,
  fetchUserBasicInfo,
  FollowPersonItem,
  markDirectMessagesRead,
  sendDirectMessage,
  updateCollabStatus,
  uploadImageToStorage,
  uploadImageUriToStorage,
} from '@/services/stageService';
import { Colors, formatActiveStatus, getErrorMessage } from '@/theme/colors';
import { getArtistElementImage, getDropCover } from '@/theme/media';
import { Artist, CollabRequest, DirectMessage, RawDrop } from '@/types/database';

export default function DirectChatScreen() {
  const { userId: otherUserId } = useLocalSearchParams<{ userId: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, profile, myArtist, refreshUnreadCount } = useAuth();
  const { currentDrop, isPlaying, playCustomAudio } = usePlayer();
  const listRef = useRef<FlatList<DirectMessage>>(null);

  const [peer, setPeer] = useState<FollowPersonItem | null>(null);
  const [peerArtist, setPeerArtist] = useState<Artist | null>(null);
  const [messages, setMessages] = useState<DirectMessage[]>([]);
  const [collabs, setCollabs] = useState<CollabRequest[]>([]);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  const [micOpen, setMicOpen] = useState(false);
  const [dropPickerOpen, setDropPickerOpen] = useState(false);
  const [dropsToShare, setDropsToShare] = useState<RawDrop[]>([]);
  const [collabOpen, setCollabOpen] = useState(false);
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);

  const loadChat = useCallback(async () => {
    if (!user || !otherUserId) {
      setLoading(false);
      return;
    }
    try {
      const [info, msgs, colList] = await Promise.all([
        fetchUserBasicInfo(otherUserId),
        fetchDirectMessages(user.id, otherUserId),
        fetchCollabsBetween(user.id, otherUserId),
      ]);
      setPeer(info);
      setMessages(msgs);
      setCollabs(colList);
      if (info?.artistId) {
        fetchArtistById(info.artistId)
          .then(setPeerArtist)
          .catch(() => {});
      }
      await markDirectMessagesRead(user.id, otherUserId);
      await refreshUnreadCount();
    } catch (err) {
      console.warn('Error loading chat:', err);
    } finally {
      setLoading(false);
    }
  }, [user, otherUserId, refreshUnreadCount]);

  useEffect(() => {
    Promise.resolve().then(() => loadChat());
  }, [loadChat]);

  useEffect(() => {
    if (!user || !otherUserId || !isSupabaseConfigured) return;

    const channel = supabase
      .channel(`dm-${[user.id, otherUserId].sort().join('-')}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'direct_messages' },
        (payload) => {
          const row = payload.new as DirectMessage;
          const matchesPair =
            (row.sender_id === user.id && row.recipient_id === otherUserId) ||
            (row.sender_id === otherUserId && row.recipient_id === user.id);
          if (matchesPair) {
            loadChat();
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'collab_requests' },
        () => {
          loadChat();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, otherUserId, loadChat]);

  const appendMessage = (created: DirectMessage) => {
    setMessages((prev) =>
      prev.some((m) => m.id === created.id) ? prev : [...prev, created]
    );
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 80);
  };

  const handleSendText = async () => {
    if (!user || !profile || !otherUserId || !text.trim()) return;
    const body = text.trim();
    try {
      setSending(true);
      setText('');
      const created = await sendDirectMessage({
        senderId: user.id,
        senderName: profile.full_name,
        recipientId: otherUserId,
        recipientName: peer?.name ?? 'Artist',
        body,
        messageType: 'text',
      });
      appendMessage(created);
    } catch (err: unknown) {
      setText(body);
      Alert.alert(
        'Message Error',
        getErrorMessage(err, 'Could not send message.')
      );
    } finally {
      setSending(false);
    }
  };

  const handlePickAndSendPhoto = async (useCamera: boolean) => {
    if (!user || !profile || !otherUserId) return;
    try {
      if (useCamera) {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) {
          Alert.alert('Permission needed', 'Allow camera access to snap & send photos.');
          return;
        }
      } else {
        const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!perm.granted) {
          Alert.alert('Permission needed', 'Allow photo gallery access to send photos.');
          return;
        }
      }
      const res = useCamera
        ? await ImagePicker.launchCameraAsync({
            mediaTypes: ['images'],
            allowsEditing: false,
            quality: 0.65,
            base64: true,
          })
        : await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsEditing: false,
            quality: 0.65,
            base64: true,
          });
      const asset = res.assets?.[0];
      if (res.canceled || !asset) return;

      setSending(true);
      const url = asset.base64
        ? await uploadImageToStorage(
            user.id,
            asset.base64,
            asset.mimeType ?? 'image/jpeg',
            'dm_photos'
          )
        : await uploadImageUriToStorage(
            user.id,
            asset.uri,
            asset.mimeType ?? 'image/jpeg',
            'dm_photos'
          );
      const created = await sendDirectMessage({
        senderId: user.id,
        senderName: profile.full_name,
        recipientId: otherUserId,
        recipientName: peer?.name ?? 'Artist',
        body: 'Sent a photo',
        messageType: 'image',
        mediaUrl: url,
        mediaTitle: 'Photo',
      });
      appendMessage(created);
    } catch (err: unknown) {
      Alert.alert(
        'Photo Error',
        getErrorMessage(err, 'Could not send photo.')
      );
    } finally {
      setSending(false);
    }
  };

  const handleOpenDropPicker = async () => {
    setDropPickerOpen(true);
    try {
      const all = await fetchRawDrops();
      setDropsToShare(all);
    } catch {
      setDropsToShare([]);
    }
  };

  const handleShareDrop = async (drop: RawDrop) => {
    if (!user || !profile || !otherUserId) return;
    try {
      setDropPickerOpen(false);
      setSending(true);
      const cover = getDropCover(drop.drop_type, drop.media_url, drop.id);
      const created = await sendDirectMessage({
        senderId: user.id,
        senderName: profile.full_name,
        recipientId: otherUserId,
        recipientName: peer?.name ?? 'Artist',
        body: `${drop.artist_name} • ${drop.drop_type.toUpperCase()}`,
        messageType: 'drop_share',
        mediaUrl: drop.media_url || cover,
        mediaTitle: drop.title,
        dropId: drop.id,
      });
      appendMessage(created);
    } catch (err: unknown) {
      Alert.alert(
        'Share Error',
        getErrorMessage(err, 'Could not share track.')
      );
    } finally {
      setSending(false);
    }
  };

  const handleCollabDecision = async (
    collab: CollabRequest,
    status: 'accepted' | 'declined' | 'completed'
  ) => {
    if (!user || !profile) return;
    try {
      setSending(true);
      await updateCollabStatus({
        collab,
        status,
        actorId: user.id,
        actorName: profile.full_name,
      });
      await loadChat();
    } catch (err: unknown) {
      Alert.alert(
        'Update Error',
        err instanceof Error ? err.message : 'Could not update collab.'
      );
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  const activeCollab = collabs[0] ?? null;
  const activeStatus = formatActiveStatus(
    peer?.lastActiveAt,
    peerArtist?.last_active_at ?? peerArtist?.updated_at
  );

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={90}
    >
      <Stack.Screen
        options={{
          title: '',
          headerTitle: () => (
            <Pressable
              style={styles.igHeaderTitle}
              onPress={() => {
                if (peer?.artistId) router.push(`/artist/${peer.artistId}`);
              }}
            >
              <View style={styles.headerAvatarWrap}>
                <Image
                  source={{
                    uri: getArtistElementImage(
                      peer?.category,
                      peer?.avatarUrl,
                      peer?.artistId ?? peer?.userId ?? 'peer'
                    ),
                  }}
                  style={styles.headerAvatar}
                />
                {activeStatus.isOnline && <View style={styles.headerOnlineDot} />}
              </View>
              <View style={{ minWidth: 0 }}>
                <Text style={styles.headerName} numberOfLines={1}>
                  {peer?.name ?? 'Direct Message'}
                </Text>
                <Text
                  style={[
                    styles.headerSub,
                    activeStatus.isOnline && { color: Colors.success },
                  ]}
                  numberOfLines={1}
                >
                  {activeStatus.label}
                </Text>
              </View>
            </Pressable>
          ),
          headerRight: () => (
            <View style={styles.headerRightRow}>
              {peerArtist && (
                <Pressable
                  style={styles.headerActionBtn}
                  onPress={() => setCollabOpen(true)}
                  hitSlop={8}
                >
                  <Ionicons name="git-merge-outline" size={20} color={Colors.primary} />
                </Pressable>
              )}
              {peer?.artistId && (
                <Pressable
                  style={styles.headerActionBtn}
                  onPress={() => router.push(`/artist/${peer.artistId}`)}
                  hitSlop={8}
                >
                  <Ionicons name="person-circle-outline" size={22} color={Colors.ghost} />
                </Pressable>
              )}
            </View>
          ),
        }}
      />

      {activeCollab && (
        <View style={styles.collabBanner}>
          <View style={styles.collabBannerTop}>
            <View style={styles.collabPill}>
              <Ionicons name="git-merge-outline" size={12} color={Colors.black} />
              <Text style={styles.collabPillText}>{activeCollab.collab_type}</Text>
            </View>
            <Text style={styles.collabStatusText}>
              {activeCollab.status.toUpperCase()}
            </Text>
          </View>

          <Text style={styles.collabTitle}>{activeCollab.project_title}</Text>
          <Text style={styles.collabMeta}>
            Bringing: {activeCollab.sender_contribution} • {activeCollab.split_terms}
          </Text>

          {activeCollab.status === 'pending' &&
            user &&
            activeCollab.recipient_user_id === user.id && (
              <View style={styles.decisionRow}>
                <Pressable
                  style={styles.acceptBtn}
                  onPress={() => handleCollabDecision(activeCollab, 'accepted')}
                  disabled={sending}
                >
                  <Text style={styles.acceptText}>Accept Collab</Text>
                </Pressable>
                <Pressable
                  style={styles.declineBtn}
                  onPress={() => handleCollabDecision(activeCollab, 'declined')}
                  disabled={sending}
                >
                  <Text style={styles.declineText}>Decline</Text>
                </Pressable>
              </View>
            )}
        </View>
      )}

      <FlatList
        ref={listRef}
        data={messages}
        keyExtractor={(m) => m.id}
        contentContainerStyle={styles.msgList}
        onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
        renderItem={({ item }) => {
          const isMe = Boolean(user && item.sender_id === user.id);
          const msgType = item.message_type ?? 'text';

          if (msgType === 'image' && item.media_url) {
            return (
              <View style={[styles.bubbleRow, isMe ? styles.rowRight : styles.rowLeft]}>
                <Pressable
                  style={styles.igMediaCard}
                  onPress={() => setPreviewImageUrl(item.media_url!)}
                >
                  <Image source={{ uri: item.media_url }} style={styles.igMediaImg} />
                  <View style={styles.igMediaTimeBadge}>
                    <Text style={styles.igMediaTimeText}>
                      {new Date(item.created_at).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </Text>
                  </View>
                </Pressable>
              </View>
            );
          }

          if (msgType === 'drop_share') {
            const isAudio = isDirectAudioUrl(item.media_url);
            const isActive = Boolean(currentDrop?.id && currentDrop.id === (item.drop_id ?? item.id));
            const cardImage = getDropCover('freestyle', item.media_url, item.id);
            return (
              <View style={[styles.bubbleRow, isMe ? styles.rowRight : styles.rowLeft]}>
                <Pressable
                  style={styles.igMediaCard}
                  onPress={() => {
                    if (isAudio && item.media_url) {
                      playCustomAudio({
                        id: item.drop_id ?? item.id,
                        title: item.media_title || 'Shared Track',
                        artistName: item.body.split('•')[0]?.trim() || item.sender_name,
                        audioUrl: item.media_url,
                        city: peer?.city ?? 'India',
                      });
                    } else if (item.media_url && !/\.(png|jpg|jpeg|webp)$/i.test(item.media_url)) {
                      Linking.openURL(item.media_url).catch(() => {});
                    }
                  }}
                >
                  <Image source={{ uri: cardImage }} style={styles.igMediaImg} />
                  <View style={styles.igCardTopBar}>
                    <Text style={styles.igCardAuthor} numberOfLines={1}>
                      {item.body}
                    </Text>
                  </View>
                  <View style={styles.igPlayCenter}>
                    <View style={styles.igPlayCircle}>
                      <Ionicons
                        name={isActive && isPlaying ? 'pause' : 'play'}
                        size={24}
                        color={Colors.white}
                      />
                    </View>
                  </View>
                  <View style={styles.igCardBottomBar}>
                    <Text style={styles.igCardTitle} numberOfLines={2}>
                      {item.media_title || 'Raw Drop'}
                    </Text>
                  </View>
                </Pressable>
              </View>
            );
          }

          if (msgType === 'audio' && item.media_url) {
            const isActive = currentDrop?.id === item.id;
            return (
              <View style={[styles.bubbleRow, isMe ? styles.rowRight : styles.rowLeft]}>
                <Pressable
                  style={[styles.audioBubble, isMe ? styles.myBubble : styles.theirBubble]}
                  onPress={() =>
                    playCustomAudio({
                      id: item.id,
                      title: item.media_title || 'Voice / Audio Clip',
                      artistName: item.sender_name,
                      audioUrl: item.media_url!,
                      city: peer?.city ?? 'India',
                    })
                  }
                >
                  <Ionicons
                    name={isActive && isPlaying ? 'pause-circle' : 'play-circle'}
                    size={30}
                    color={isMe ? Colors.black : Colors.primary}
                  />
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text
                      style={[styles.msgBody, isMe && styles.myMsgBody, { fontWeight: '800' }]}
                      numberOfLines={1}
                    >
                      {item.media_title || 'Voice Note / Beat'}
                    </Text>
                    <Text style={[styles.msgTime, isMe && styles.myMsgTime]}>
                      {isActive && isPlaying ? 'Playing now' : 'Tap to listen'}
                    </Text>
                  </View>
                </Pressable>
              </View>
            );
          }

          return (
            <View style={[styles.bubbleRow, isMe ? styles.rowRight : styles.rowLeft]}>
              <View style={[styles.bubble, isMe ? styles.myBubble : styles.theirBubble]}>
                {item.collab_id && (
                  <Text style={styles.collabTagInMsg}>COLLAB UPDATE</Text>
                )}
                <Text style={[styles.msgBody, isMe && styles.myMsgBody]}>
                  {item.body}
                </Text>
                <Text style={[styles.msgTime, isMe && styles.myMsgTime]}>
                  {new Date(item.created_at).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </Text>
              </View>
            </View>
          );
        }}
        ListEmptyComponent={
          <View style={styles.emptyChat}>
            <Image
              source={{
                uri: getArtistElementImage(
                  peer?.category,
                  peer?.avatarUrl,
                  peer?.artistId ?? peer?.userId ?? 'peer'
                ),
              }}
              style={styles.emptyAvatar}
            />
            <Text style={styles.emptyTitle}>{peer?.name ?? 'Artist'}</Text>
            <Text style={styles.emptySub}>
              {activeStatus.label} • Send a photo, voice note, raw drop, or collab message!
            </Text>
          </View>
        }
      />

      {currentDrop && <MiniPlayerBar bottomOffset={76 + insets.bottom} />}

      {micOpen && user && profile && otherUserId && (
        <View style={styles.micPanel}>
          <View style={styles.micPanelHead}>
            <Text style={styles.micPanelTitle}>Record Voice / Beatbox or Pick Audio</Text>
            <Pressable onPress={() => setMicOpen(false)} hitSlop={8}>
              <Ionicons name="close" size={20} color={Colors.ghost} />
            </Pressable>
          </View>
          <AudioRecorderBox
            userId={user.id}
            folder="dm_audio"
            onUploaded={async (publicUrl, suggestedTitle) => {
              const created = await sendDirectMessage({
                senderId: user.id,
                senderName: profile.full_name,
                recipientId: otherUserId,
                recipientName: peer?.name ?? 'Artist',
                body: `Audio note: ${suggestedTitle}`,
                messageType: 'audio',
                mediaUrl: publicUrl,
                mediaTitle: suggestedTitle,
              });
              appendMessage(created);
              setMicOpen(false);
            }}
          />
        </View>
      )}

      <View
        style={{
          paddingBottom: Math.max(insets.bottom, 16) + 8,
          paddingHorizontal: 10,
          paddingTop: 6,
          backgroundColor: Colors.background,
        }}
      >
        <View style={styles.igComposerBar}>
          <Pressable
            style={styles.cameraCircleBtn}
            onPress={() => handlePickAndSendPhoto(true)}
            disabled={sending}
          >
            <Ionicons name="camera" size={18} color={Colors.black} />
          </Pressable>

          <TextInput
            style={styles.igInput}
            placeholder="Message..."
            placeholderTextColor={Colors.textMuted}
            value={text}
            onChangeText={setText}
            multiline
          />

          {text.trim().length > 0 ? (
            <Pressable
              style={styles.sendPlaneBtn}
              onPress={handleSendText}
              disabled={sending}
            >
              {sending ? (
                <ActivityIndicator size="small" color={Colors.black} />
              ) : (
                <Ionicons name="paper-plane" size={17} color={Colors.black} />
              )}
            </Pressable>
          ) : (
            <View style={styles.mediaToolIcons}>
              <Pressable
                style={styles.mediaIconBtn}
                onPress={() => setMicOpen((v) => !v)}
                disabled={sending}
              >
                <Ionicons
                  name="mic-outline"
                  size={21}
                  color={micOpen ? Colors.primary : Colors.ghost}
                />
              </Pressable>
              <Pressable
                style={styles.mediaIconBtn}
                onPress={() => handlePickAndSendPhoto(false)}
                disabled={sending}
              >
                <Ionicons name="image-outline" size={21} color={Colors.ghost} />
              </Pressable>
              <Pressable
                style={styles.mediaIconBtn}
                onPress={handleOpenDropPicker}
                disabled={sending}
              >
                <Ionicons name="musical-notes-outline" size={21} color={Colors.ghost} />
              </Pressable>
            </View>
          )}
        </View>
      </View>

      <Modal visible={dropPickerOpen} animationType="slide" transparent>
        <Pressable style={styles.modalOverlay} onPress={() => setDropPickerOpen(false)}>
          <Pressable
            style={[
              styles.dropPickerSheet,
              { paddingBottom: Math.max(insets.bottom, 20) + 12 },
            ]}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={styles.micPanelHead}>
              <Text style={styles.dropPickerTitle}>Share a Raw Drop / Track</Text>
              <Pressable onPress={() => setDropPickerOpen(false)} hitSlop={8}>
                <Ionicons name="close" size={24} color={Colors.ghost} />
              </Pressable>
            </View>
            <ScrollView style={{ maxHeight: 340 }}>
              {dropsToShare.length === 0 ? (
                <Text style={styles.emptyDropsText}>
                  No raw drops posted yet. Post one from Home first!
                </Text>
              ) : (
                dropsToShare.map((d) => (
                  <Pressable
                    key={d.id}
                    style={styles.dropPickRow}
                    onPress={() => handleShareDrop(d)}
                  >
                    <Image
                      source={{ uri: getDropCover(d.drop_type, d.media_url, d.id) }}
                      style={styles.dropPickImg}
                    />
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text style={styles.dropPickTitle} numberOfLines={1}>
                        {d.title}
                      </Text>
                      <Text style={styles.dropPickSub} numberOfLines={1}>
                        {d.artist_name} • {d.drop_type.toUpperCase()}
                      </Text>
                    </View>
                    <Ionicons name="paper-plane-outline" size={18} color={Colors.primary} />
                  </Pressable>
                ))
              )}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>

      <Modal visible={Boolean(previewImageUrl)} transparent animationType="fade">
        <Pressable
          style={styles.fullPreviewOverlay}
          onPress={() => setPreviewImageUrl(null)}
        >
          {previewImageUrl && (
            <Image
              source={{ uri: previewImageUrl }}
              style={styles.fullPreviewImg}
              resizeMode="contain"
            />
          )}
        </Pressable>
      </Modal>

      {user && profile && peerArtist && (
        <CollabRequestModal
          visible={collabOpen}
          recipientArtist={peerArtist}
          senderUserId={user.id}
          onClose={() => setCollabOpen(false)}
          onSubmit={async (values) => {
            await createCollabRequest({
              senderUserId: user.id,
              senderName: profile.full_name,
              senderArtistId: myArtist?.id ?? null,
              recipientArtist: peerArtist,
              ...values,
            });
            setCollabOpen(false);
            await loadChat();
          }}
        />
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  center: {
    flex: 1,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  igHeaderTitle: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  headerAvatarWrap: { position: 'relative' },
  headerAvatar: { width: 34, height: 34, borderRadius: 17, backgroundColor: Colors.surfaceElevated },
  headerOnlineDot: {
    position: 'absolute',
    right: -1,
    bottom: -1,
    width: 11,
    height: 11,
    borderRadius: 5.5,
    backgroundColor: Colors.success,
    borderWidth: 1.5,
    borderColor: Colors.background,
  },
  headerName: { color: Colors.textBright, fontSize: 15, fontWeight: '800' },
  headerSub: { color: Colors.textMuted, fontSize: 11, fontWeight: '600' },
  headerRightRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  headerActionBtn: { padding: 4 },
  collabBanner: {
    marginHorizontal: 14,
    marginTop: 8,
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.primary,
    gap: 4,
  },
  collabBannerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  collabPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.primary,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  collabPillText: { color: Colors.black, fontSize: 10, fontWeight: '900' },
  collabStatusText: { color: Colors.primary, fontSize: 10, fontWeight: '900' },
  collabTitle: { color: Colors.textBright, fontSize: 14, fontWeight: '900', marginTop: 2 },
  collabMeta: { color: Colors.textSecondary, fontSize: 12 },
  decisionRow: { flexDirection: 'row', gap: 8, marginTop: 6 },
  acceptBtn: {
    flex: 1,
    backgroundColor: Colors.primary,
    paddingVertical: 8,
    borderRadius: 10,
    alignItems: 'center',
  },
  acceptText: { color: Colors.black, fontSize: 12, fontWeight: '900' },
  declineBtn: {
    flex: 1,
    backgroundColor: Colors.surfaceElevated,
    paddingVertical: 8,
    borderRadius: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  declineText: { color: Colors.textSecondary, fontSize: 12, fontWeight: '800' },
  msgList: { padding: 14, gap: 8, flexGrow: 1 },
  bubbleRow: { flexDirection: 'row', marginBottom: 8 },
  rowRight: { justifyContent: 'flex-end' },
  rowLeft: { justifyContent: 'flex-start' },
  bubble: { maxWidth: '78%', borderRadius: 18, paddingHorizontal: 14, paddingVertical: 10 },
  myBubble: { backgroundColor: Colors.primary, borderBottomRightRadius: 4 },
  theirBubble: {
    backgroundColor: Colors.surfaceElevated,
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
  },
  audioBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minWidth: 210,
    maxWidth: '78%',
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  igMediaCard: {
    width: 215,
    height: 265,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  igMediaImg: { width: '100%', height: '100%' },
  igCardTopBar: {
    position: 'absolute',
    top: 10,
    left: 10,
    right: 10,
    backgroundColor: 'rgba(11,11,14,0.68)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  igCardAuthor: { color: Colors.white, fontSize: 11, fontWeight: '800' },
  igPlayCenter: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  igPlayCircle: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(11,11,14,0.65)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
  },
  igCardBottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(11,11,14,0.74)',
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  igCardTitle: { color: Colors.white, fontSize: 12, fontWeight: '800' },
  igMediaTimeBadge: {
    position: 'absolute',
    right: 8,
    bottom: 8,
    backgroundColor: 'rgba(11,11,14,0.68)',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  igMediaTimeText: { color: Colors.white, fontSize: 10, fontWeight: '700' },
  collabTagInMsg: {
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.6,
    color: Colors.black,
    backgroundColor: Colors.primaryLight,
    alignSelf: 'flex-start',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    marginBottom: 4,
  },
  msgBody: { color: Colors.textBright, fontSize: 14, lineHeight: 19 },
  myMsgBody: { color: Colors.black, fontWeight: '600' },
  msgTime: { color: Colors.textMuted, fontSize: 10, marginTop: 4, alignSelf: 'flex-end' },
  myMsgTime: { color: 'rgba(11,11,14,0.65)' },
  emptyChat: { alignItems: 'center', justifyContent: 'center', paddingVertical: 54, gap: 8 },
  emptyAvatar: { width: 72, height: 72, borderRadius: 36, backgroundColor: Colors.surfaceElevated },
  emptyTitle: { color: Colors.textBright, fontSize: 17, fontWeight: '900' },
  emptySub: { color: Colors.textMuted, fontSize: 12, textAlign: 'center', paddingHorizontal: 28 },
  micPanel: {
    backgroundColor: Colors.surface,
    padding: 14,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    gap: 8,
  },
  micPanelHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  micPanelTitle: { color: Colors.ghost, fontSize: 13, fontWeight: '800' },
  igComposerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 8,
    paddingVertical: 6,
    backgroundColor: Colors.surfaceElevated,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  cameraCircleBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  igInput: {
    flex: 1,
    color: Colors.textBright,
    fontSize: 14,
    paddingVertical: 6,
    paddingHorizontal: 4,
    maxHeight: 96,
  },
  mediaToolIcons: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingRight: 4 },
  mediaIconBtn: { padding: 6 },
  sendPlaneBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(9,9,11,0.84)', justifyContent: 'flex-end' },
  dropPickerSheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 18,
    gap: 12,
    borderTopWidth: 1,
    borderColor: Colors.border,
  },
  dropPickerTitle: { color: Colors.textBright, fontSize: 16, fontWeight: '900' },
  emptyDropsText: { color: Colors.textMuted, fontSize: 13, paddingVertical: 20, textAlign: 'center' },
  dropPickRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.surfaceElevated,
    padding: 10,
    borderRadius: 12,
    marginBottom: 8,
  },
  dropPickImg: { width: 44, height: 44, borderRadius: 8 },
  dropPickTitle: { color: Colors.textBright, fontSize: 14, fontWeight: '800' },
  dropPickSub: { color: Colors.textMuted, fontSize: 11 },
  fullPreviewOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.95)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  fullPreviewImg: { width: '100%', height: '85%' },
});
