import { Ionicons } from '@expo/vector-icons';
import * as Linking from 'expo-linking';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/context/AuthContext';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import {
  fetchCollabsBetween,
  fetchDirectMessages,
  fetchUserBasicInfo,
  markDirectMessagesRead,
  sendDirectMessage,
  updateCollabStatus,
} from '@/services/stageService';
import { Colors } from '@/theme/colors';
import { getArtistElementImage } from '@/theme/media';
import { CollabRequest, DirectMessage } from '@/types/database';

export default function DirectChatScreen() {
  const { userId: otherUserId } = useLocalSearchParams<{ userId: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, profile, refreshUnreadCount } = useAuth();
  const listRef = useRef<FlatList<DirectMessage>>(null);

  const [peer, setPeer] = useState<{
    userId: string;
    name: string;
    artistId: string | null;
    category: string | null;
    city: string;
    avatarUrl: string | null;
  } | null>(null);
  const [messages, setMessages] = useState<DirectMessage[]>([]);
  const [collabs, setCollabs] = useState<CollabRequest[]>([]);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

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

  const handleSend = async () => {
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
      });
      setMessages((prev) =>
        prev.some((m) => m.id === created.id) ? prev : [...prev, created]
      );
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 80);
    } catch (err: unknown) {
      setText(body);
      Alert.alert(
        'Message Error',
        err instanceof Error ? err.message : 'Could not send message.'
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

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={90}
    >
      <Stack.Screen
        options={{
          title: peer?.name ?? 'Direct Message',
          headerRight: () =>
            peer?.artistId ? (
              <Pressable
                style={styles.profileHeaderBtn}
                onPress={() => router.push(`/artist/${peer.artistId}`)}
              >
                <Text style={styles.profileHeaderBtnText}>Profile</Text>
              </Pressable>
            ) : null,
        }}
      />

      {peer && (
        <Pressable
          style={styles.peerStrip}
          onPress={() => {
            if (peer.artistId) router.push(`/artist/${peer.artistId}`);
          }}
        >
          <Image
            source={{
              uri: getArtistElementImage(
                peer.category,
                peer.avatarUrl,
                peer.artistId ?? peer.userId
              ),
            }}
            style={styles.peerAvatar}
          />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={styles.peerName} numberOfLines={1}>
              {peer.name}
            </Text>
            <Text style={styles.peerMeta} numberOfLines={1}>
              {peer.category} • {peer.city}
            </Text>
          </View>
          {peer.artistId && (
            <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
          )}
        </Pressable>
      )}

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

          {!!activeCollab.reference_url && (
            <Pressable
              style={styles.refBtn}
              onPress={() => {
                const target = /^https?:\/\//i.test(activeCollab.reference_url!)
                  ? activeCollab.reference_url!
                  : `https://${activeCollab.reference_url}`;
                Linking.openURL(target).catch(() =>
                  Alert.alert('Reference Link', target)
                );
              }}
            >
              <Ionicons name="link-outline" size={14} color={Colors.primary} />
              <Text style={styles.refBtnText}>Open Attached Demo / Beat</Text>
            </Pressable>
          )}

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

          {activeCollab.status === 'accepted' && (
            <Pressable
              style={[styles.acceptBtn, { marginTop: 6 }]}
              onPress={() => handleCollabDecision(activeCollab, 'completed')}
              disabled={sending}
            >
              <Text style={styles.acceptText}>Mark Collab Completed ✓</Text>
            </Pressable>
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
            <Ionicons
              name="chatbubbles-outline"
              size={44}
              color={Colors.textMuted}
            />
            <Text style={styles.emptyTitle}>Say hello to {peer?.name ?? 'Artist'}</Text>
            <Text style={styles.emptySub}>
              Coordinate beats, verses, studio meetups, or send a collab invite!
            </Text>
          </View>
        }
      />

      <View style={[styles.composer, { paddingBottom: Math.max(insets.bottom, 10) }]}>
        <TextInput
          style={styles.input}
          placeholder="Message..."
          placeholderTextColor={Colors.textMuted}
          value={text}
          onChangeText={setText}
          multiline
        />
        <Pressable
          style={[styles.sendBtn, (!text.trim() || sending) && { opacity: 0.5 }]}
          onPress={handleSend}
          disabled={!text.trim() || sending}
        >
          {sending ? (
            <ActivityIndicator size="small" color={Colors.black} />
          ) : (
            <Ionicons name="send" size={17} color={Colors.black} />
          )}
        </Pressable>
      </View>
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
  profileHeaderBtn: {
    backgroundColor: Colors.surfaceElevated,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  profileHeaderBtnText: { color: Colors.primary, fontSize: 12, fontWeight: '800' },
  peerStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderSubtle,
  },
  peerAvatar: { width: 38, height: 38, borderRadius: 19, backgroundColor: Colors.surfaceElevated },
  peerName: { color: Colors.textBright, fontSize: 14, fontWeight: '800' },
  peerMeta: { color: Colors.textMuted, fontSize: 11 },
  collabBanner: {
    marginHorizontal: 14,
    marginTop: 10,
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.primary,
    gap: 4,
  },
  collabBannerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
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
  refBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 3 },
  refBtnText: { color: Colors.primary, fontSize: 12, fontWeight: '700' },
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
  bubbleRow: { flexDirection: 'row', marginBottom: 6 },
  rowRight: { justifyContent: 'flex-end' },
  rowLeft: { justifyContent: 'flex-start' },
  bubble: { maxWidth: '80%', borderRadius: 16, paddingHorizontal: 13, paddingVertical: 9 },
  myBubble: { backgroundColor: Colors.primary, borderBottomRightRadius: 4 },
  theirBubble: {
    backgroundColor: Colors.surfaceElevated,
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
  },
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
  emptyChat: { alignItems: 'center', justifyContent: 'center', paddingVertical: 64, gap: 8 },
  emptyTitle: { color: Colors.textBright, fontSize: 16, fontWeight: '800' },
  emptySub: { color: Colors.textMuted, fontSize: 13, textAlign: 'center', paddingHorizontal: 24 },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    paddingHorizontal: 12,
    paddingTop: 10,
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.borderSubtle,
  },
  input: {
    flex: 1,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 9,
    color: Colors.textBright,
    fontSize: 14,
    maxHeight: 110,
  },
  sendBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
