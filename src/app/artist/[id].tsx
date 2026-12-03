import { Ionicons } from '@expo/vector-icons';
import * as Linking from 'expo-linking';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BookingRequestModal } from '@/components/BookingRequestModal';
import { CollabRequestModal } from '@/components/CollabRequestModal';
import { FollowListModal } from '@/components/FollowListModal';
import { JourneyLadder } from '@/components/JourneyLadder';
import { MiniPlayerBar } from '@/components/MiniPlayerBar';
import { useAuth } from '@/context/AuthContext';
import { isDirectAudioUrl, usePlayer } from '@/context/PlayerContext';
import {
  createBookingRequest,
  createCollabRequest,
  fetchArtistById,
  fetchArtistCoSigns,
  fetchArtistMedia,
  fetchFollowerProfiles,
  fetchFollowingProfiles,
  fetchFollowStats,
  fetchMyJourneyProgress,
  FollowPersonItem,
  FollowStats,
  giveArtistCoSign,
  toggleArtistFollow,
} from '@/services/stageService';
import { Colors, formatActiveStatus, formatINR } from '@/theme/colors';
import { getArtistElementImage } from '@/theme/media';
import { Artist, ArtistMedia, CoSign, JourneyProgress } from '@/types/database';

const EMPTY_JOURNEY: JourneyProgress = {
  streetDone: false,
  coSignedDone: false,
  crewStudioDone: false,
  mainStageDone: false,
  completedCount: 0,
  currentLabel: 'Street / Raw Drop',
};

export default function ArtistDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user, profile, exitGuestMode } = useAuth();
  const { currentDrop, isPlaying, isBuffering, playCustomAudio } = usePlayer();

  const [artist, setArtist] = useState<Artist | null>(null);
  const [media, setMedia] = useState<ArtistMedia[]>([]);
  const [coSigns, setCoSigns] = useState<CoSign[]>([]);
  const [journey, setJourney] = useState<JourneyProgress>(EMPTY_JOURNEY);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  const [coSignOpen, setCoSignOpen] = useState(false);
  const [shoutout, setShoutout] = useState('');
  const [coSigning, setCoSigning] = useState(false);

  const [followStats, setFollowStats] = useState<FollowStats>({
    followersCount: 0,
    followingCount: 0,
    isFollowing: false,
    followsYou: false,
  });
  const [followBusy, setFollowBusy] = useState(false);
  const [collabOpen, setCollabOpen] = useState(false);
  const [followListTitle, setFollowListTitle] = useState('');
  const [followListOpen, setFollowListOpen] = useState(false);
  const [followListLoading, setFollowListLoading] = useState(false);
  const [followListPeople, setFollowListPeople] = useState<FollowPersonItem[]>([]);

  const loadArtistData = useCallback(async () => {
    if (!id) return;
    try {
      const [a, m, cs] = await Promise.all([
        fetchArtistById(id),
        fetchArtistMedia(id),
        fetchArtistCoSigns(id),
      ]);
      setArtist(a);
      setMedia(m);
      setCoSigns(cs);

      if (a) {
        const [jp, fStats] = await Promise.all([
          fetchMyJourneyProgress(a.user_id, a.id),
          fetchFollowStats(a.user_id, user?.id),
        ]);
        setJourney({
          ...jp,
          coSignedDone: jp.coSignedDone || cs.length > 0,
        });
        setFollowStats(fStats);
      }
    } catch (err) {
      console.warn('Error loading artist:', err);
    } finally {
      setLoading(false);
    }
  }, [id, user]);

  useEffect(() => {
    Promise.resolve().then(() => loadArtistData());
  }, [loadArtistData]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={Colors.bieber} />
      </View>
    );
  }

  if (!artist) {
    return (
      <View style={styles.center}>
        <Text style={styles.notFound}>Artist profile not found.</Text>
      </View>
    );
  }

  const isOwnProfile = Boolean(user && artist.user_id === user.id);
  const activeStatus = formatActiveStatus(
    artist.last_active_at,
    artist.updated_at
  );

  const requireAuth = (reason: string): boolean => {
    if (user && profile) return true;
    Alert.alert('Sign in required', reason, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign In', onPress: exitGuestMode },
    ]);
    return false;
  };

  const handleToggleFollow = async () => {
    if (!requireAuth('Sign in to follow this artist.')) return;
    if (!user || !profile || isOwnProfile) return;
    try {
      setFollowBusy(true);
      const nowFollowing = await toggleArtistFollow({
        artist,
        followerId: user.id,
        followerName: profile.full_name,
        currentlyFollowing: followStats.isFollowing,
      });
      setFollowStats((prev) => ({
        ...prev,
        isFollowing: nowFollowing,
        followersCount: Math.max(
          0,
          prev.followersCount + (nowFollowing ? 1 : -1)
        ),
      }));
    } catch (err: unknown) {
      Alert.alert(
        'Follow Error',
        err instanceof Error ? err.message : 'Could not update follow.'
      );
    } finally {
      setFollowBusy(false);
    }
  };

  const handleOpenMessage = () => {
    if (!requireAuth('Sign in to send a direct message.')) return;
    if (!artist.user_id) {
      Alert.alert('Unavailable', 'This user cannot receive messages yet.');
      return;
    }
    if (isOwnProfile) {
      router.push('/(tabs)/bookings?tab=messages');
      return;
    }
    router.push(`/chat/${artist.user_id}`);
  };

  const handleOpenCollab = () => {
    if (!requireAuth('Sign in to propose a collaboration.')) return;
    if (isOwnProfile) {
      Alert.alert('Your Profile', 'Open Activity -> Collabs to view incoming invites.');
      return;
    }
    setCollabOpen(true);
  };

  const handleOpenFollowList = async (kind: 'followers' | 'following') => {
    if (!artist.user_id) return;
    setFollowListTitle(kind === 'followers' ? 'Followers' : 'Following');
    setFollowListOpen(true);
    setFollowListLoading(true);
    try {
      const list =
        kind === 'followers'
          ? await fetchFollowerProfiles(artist.user_id)
          : await fetchFollowingProfiles(artist.user_id);
      setFollowListPeople(list);
    } catch {
      setFollowListPeople([]);
    } finally {
      setFollowListLoading(false);
    }
  };

  const handleOpenBook = () => {
    if (!user || !profile) {
      Alert.alert(
        'Sign in required',
        'Sign in or create a free account to send a booking request.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Sign In', onPress: exitGuestMode },
        ]
      );
      return;
    }
    if (isOwnProfile) {
      Alert.alert('Your Profile', 'This is your own artist showcase.');
      return;
    }
    setModalOpen(true);
  };

  const handleSubmitBooking = async (values: {
    eventTitle: string;
    eventDate: string;
    venue: string;
    offerAmount: number;
    notes: string;
  }) => {
    if (!user || !profile) return;
    const booking = await createBookingRequest({
      artist,
      organizerId: user.id,
      organizerName: profile.full_name,
      ...values,
    });
    setModalOpen(false);
    router.replace(`/booking/${booking.id}`);
  };

  const handleOpenCoSign = () => {
    if (!user || !profile) {
      Alert.alert('Sign in required', 'Sign in to Co-Sign this rising artist.');
      return;
    }
    if (isOwnProfile) {
      Alert.alert('Cannot Co-Sign Yourself', 'Mentors and peers can co-sign your profile.');
      return;
    }
    setShoutout('');
    setCoSignOpen(true);
  };

  const handleSendCoSign = async () => {
    if (!user || !profile) return;
    if (!shoutout.trim()) {
      Alert.alert('Write a shoutout', 'Tell everyone why this artist deserves recognition.');
      return;
    }
    try {
      setCoSigning(true);
      const badge =
        profile.role === 'mentor'
          ? 'Mentor Co-Sign'
          : profile.role === 'organizer'
          ? 'Stage Scout Co-Sign'
          : 'Peer Artist Co-Sign';
      await giveArtistCoSign({
        artist,
        mentorUserId: user.id,
        mentorName: profile.full_name,
        mentorBadge: badge,
        shoutout: shoutout.trim(),
      });
      setCoSignOpen(false);
      await loadArtistData();
      Alert.alert('Co-Signed!', `${artist.stage_name} received your recognition!`);
    } catch (err: unknown) {
      Alert.alert(
        'Co-Sign Error',
        err instanceof Error ? err.message : 'Already co-signed or failed.'
      );
    } finally {
      setCoSigning(false);
    }
  };

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingBottom: currentDrop ? 104 + insets.bottom : 36 + insets.bottom },
        ]}
      >
        <View style={styles.heroCenter}>
          <View style={styles.artworkWrap}>
            <Image
              source={{
                uri: getArtistElementImage(
                  artist.category,
                  artist.avatar_url || artist.cover_url,
                  artist.id
                ),
              }}
              style={styles.artwork}
            />
            <View
              style={[
                styles.presenceRing,
                {
                  backgroundColor: activeStatus.isOnline
                    ? Colors.success
                    : Colors.textMuted,
                },
              ]}
            />
          </View>
          <View style={styles.nameBadgeRow}>
            <Text style={styles.name}>{artist.stage_name}</Text>
            <Ionicons name="checkmark-circle" size={18} color={Colors.primary} />
          </View>
          <View style={styles.presencePill}>
            <View
              style={[
                styles.presenceDot,
                {
                  backgroundColor: activeStatus.isOnline
                    ? Colors.success
                    : Colors.textMuted,
                },
              ]}
            />
            <Text
              style={[
                styles.presenceText,
                activeStatus.isOnline && { color: Colors.success },
              ]}
            >
              {activeStatus.label}
            </Text>
          </View>
          {followStats.followsYou && !isOwnProfile && (
            <View style={styles.followsYouPill}>
              <Text style={styles.followsYouText}>Follows you</Text>
            </View>
          )}
          <Text style={styles.meta}>
            {artist.category}  |  {artist.city}  |  {formatINR(artist.base_price)} {artist.price_label}
          </Text>

          <View style={styles.statsBar}>
            <Pressable
              style={styles.statCol}
              onPress={() => handleOpenFollowList('followers')}
            >
              <Text style={styles.statValue}>{followStats.followersCount}</Text>
              <Text style={styles.statLabel}>Followers</Text>
            </Pressable>
            <View style={styles.statDivider} />
            <Pressable
              style={styles.statCol}
              onPress={() => handleOpenFollowList('following')}
            >
              <Text style={styles.statValue}>{followStats.followingCount}</Text>
              <Text style={styles.statLabel}>Following</Text>
            </Pressable>
            <View style={styles.statDivider} />
            <View style={styles.statCol}>
              <Text style={styles.statValue}>{coSigns.length}</Text>
              <Text style={styles.statLabel}>Co-Signs</Text>
            </View>
          </View>

          {!isOwnProfile && (
            <View style={styles.socialRow}>
              <Pressable
                style={[
                  styles.followBtn,
                  followStats.isFollowing && styles.followingBtn,
                ]}
                onPress={handleToggleFollow}
                disabled={followBusy}
              >
                <Ionicons
                  name={followStats.isFollowing ? 'checkmark' : 'person-add-outline'}
                  size={15}
                  color={followStats.isFollowing ? Colors.ghost : Colors.black}
                />
                <Text
                  style={[
                    styles.followBtnText,
                    followStats.isFollowing && styles.followingBtnText,
                  ]}
                >
                  {followStats.isFollowing ? 'Following' : 'Follow'}
                </Text>
              </Pressable>

              <Pressable style={styles.socialBtn} onPress={handleOpenMessage}>
                <Ionicons name="chatbubble-outline" size={15} color={Colors.ghost} />
                <Text style={styles.socialBtnText}>Message</Text>
              </Pressable>

              <Pressable style={styles.collabBtn} onPress={handleOpenCollab}>
                <Ionicons name="git-merge-outline" size={15} color={Colors.primary} />
                <Text style={styles.collabBtnText}>Collab</Text>
              </Pressable>
            </View>
          )}

          <View style={styles.actionPair}>
            <Pressable style={styles.coSignPill} onPress={handleOpenCoSign}>
              <Ionicons name="ribbon-outline" size={16} color={Colors.ghost} />
              <Text style={styles.coSignPillText}>Co-Sign</Text>
            </Pressable>
            <Pressable
              style={[styles.bookPill, isOwnProfile && { opacity: 0.6 }]}
              onPress={handleOpenBook}
            >
              <Ionicons name="calendar-outline" size={16} color={Colors.black} />
              <Text style={styles.bookPillText}>
                {isOwnProfile ? 'Edit in Journey' : 'Book / Invite'}
              </Text>
            </Pressable>
          </View>
        </View>

        {artist.genres.length > 0 && (
          <View style={styles.genreRow}>
            {artist.genres.map((g) => (
              <View key={g} style={styles.genreChip}>
                <Text style={styles.genreText}>{g}</Text>
              </View>
            ))}
          </View>
        )}

        <View style={{ paddingHorizontal: 16, marginTop: 14 }}>
          <JourneyLadder journey={journey} />
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Mentor & Scout Co-Signs ({coSigns.length})</Text>
          {coSigns.length === 0 ? (
            <Text style={styles.emptyMedia}>
              No co-signs yet. Tap &quot;Co-Sign&quot; above if you spot raw potential!
            </Text>
          ) : (
            coSigns.map((cs) => (
              <View key={cs.id} style={styles.coSignItem}>
                <View style={styles.coSignHead}>
                  <Text style={styles.coSignMentor}>{cs.mentor_name}</Text>
                  <Text style={styles.coSignBadge}>{cs.mentor_badge}</Text>
                </View>
                <Text style={styles.coSignQuote}>{`"${cs.shoutout}"`}</Text>
              </View>
            ))
          )}
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Story & Vibe</Text>
          {!!artist.tagline && <Text style={styles.tagline}>{artist.tagline}</Text>}
          <Text style={styles.bio}>
            {artist.bio || 'Building from street cyphers to the main stage.'}
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Media & Performances</Text>
          {media.length === 0 ? (
            <Text style={styles.emptyMedia}>No media uploaded yet.</Text>
          ) : (
            media.map((item) =>
              item.media_type === 'photo' ? (
                <View key={item.id} style={styles.photoCard}>
                  <Image
                    source={{ uri: item.media_url }}
                    style={styles.mediaPhoto}
                  />
                  <Text style={styles.mediaTitle}>{item.title}</Text>
                  {!!item.caption && (
                    <Text style={styles.mediaCaption}>{item.caption}</Text>
                  )}
                </View>
              ) : (
                (() => {
                  const playable = isDirectAudioUrl(item.media_url);
                  const isActive = currentDrop?.id === item.id;
                  return (
                    <Pressable
                      key={item.id}
                      style={[
                        styles.linkCard,
                        isActive && { borderColor: Colors.primary },
                      ]}
                      onPress={() => {
                        if (playable) {
                          playCustomAudio({
                            id: item.id,
                            title: item.title,
                            artistName: artist.stage_name,
                            audioUrl: item.media_url,
                            city: artist.city,
                          });
                        } else {
                          const targetUrl = /^https?:\/\//i.test(item.media_url)
                            ? item.media_url
                            : `https://${item.media_url}`;
                          Linking.openURL(targetUrl).catch(() =>
                            Alert.alert('Cannot Open Link', item.media_url)
                          );
                        }
                      }}
                    >
                      <Ionicons
                        name={
                          playable
                            ? isActive && isPlaying
                              ? 'pause-circle'
                              : 'play-circle'
                            : item.media_type === 'video'
                            ? 'logo-youtube'
                            : 'musical-notes-outline'
                        }
                        size={26}
                        color={Colors.primary}
                      />
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <Text
                          style={[
                            styles.mediaTitle,
                            isActive && { color: Colors.primary },
                          ]}
                        >
                          {item.title}
                        </Text>
                        <Text style={styles.mediaCaption} numberOfLines={1}>
                          {playable
                            ? isActive
                              ? isBuffering
                                ? 'Loading audio...'
                                : isPlaying
                                ? 'Playing now • Tap to pause'
                                : 'Paused • Tap to resume'
                              : 'Tap to play recorded audio'
                            : `Tap to open ${item.media_type} link`}
                        </Text>
                      </View>
                      <Ionicons
                        name={
                          playable
                            ? isActive && isPlaying
                              ? 'volume-high'
                              : 'musical-note-outline'
                            : 'open-outline'
                        }
                        size={18}
                        color={isActive ? Colors.primary : Colors.mauve}
                      />
                    </Pressable>
                  );
                })()
              )
            )
          )}
        </View>
      </ScrollView>

      <MiniPlayerBar bottomOffset={insets.bottom} />

      <BookingRequestModal
        visible={modalOpen}
        artist={artist}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSubmitBooking}
      />

      {user && profile && (
        <CollabRequestModal
          visible={collabOpen}
          recipientArtist={artist}
          senderUserId={user.id}
          onClose={() => setCollabOpen(false)}
          onSubmit={async (values) => {
            await createCollabRequest({
              senderUserId: user.id,
              senderName: profile.full_name,
              senderArtistId: null,
              recipientArtist: artist,
              ...values,
            });
            setCollabOpen(false);
            Alert.alert(
              'Collab Invite Sent!',
              `Sent "${values.projectTitle}" to ${artist.stage_name}. Opening your DM thread now!`
            );
            if (artist.user_id) {
              router.push(`/chat/${artist.user_id}`);
            }
          }}
        />
      )}

      <FollowListModal
        visible={followListOpen}
        title={followListTitle}
        people={followListPeople}
        loading={followListLoading}
        onClose={() => setFollowListOpen(false)}
        onPressProfile={(person) => {
          if (person.artistId) router.push(`/artist/${person.artistId}`);
        }}
        onPressMessage={(person) => {
          if (!requireAuth('Sign in to send a message.')) return;
          router.push(`/chat/${person.userId}`);
        }}
      />

      <Modal visible={coSignOpen} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.coSignSheet,
              { paddingBottom: Math.max(insets.bottom, 26) + 12 },
            ]}
          >
            <Text style={styles.coSignTitle}>Co-Sign {artist.stage_name}</Text>
            <Text style={styles.coSignSub}>
              Give a public shoutout to boost them into Stage 2 (Recognized Talent).
            </Text>
            <TextInput
              style={styles.coSignInput}
              multiline
              placeholder="e.g. Crazy flow and stage hunger. Ready for studio sessions!"
              placeholderTextColor={Colors.textMuted}
              value={shoutout}
              onChangeText={setShoutout}
            />
            <View style={styles.coSignActions}>
              <Pressable
                style={styles.cancelBtn}
                onPress={() => setCoSignOpen(false)}
              >
                <Text style={styles.cancelText}>Cancel</Text>
              </Pressable>
              <Pressable
                style={styles.sendCoSignBtn}
                onPress={handleSendCoSign}
                disabled={coSigning}
              >
                {coSigning ? (
                  <ActivityIndicator color={Colors.black} />
                ) : (
                  <Text style={styles.sendCoSignText}>Send Co-Sign</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  center: { flex: 1, backgroundColor: Colors.background, alignItems: 'center', justifyContent: 'center' },
  notFound: { color: Colors.textMuted, fontSize: 15 },
  scroll: { paddingBottom: 36 },
  heroCenter: {
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 6,
  },
  artworkWrap: {
    position: 'relative',
    marginBottom: 12,
  },
  artwork: {
    width: 128,
    height: 128,
    borderRadius: 64,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 2,
    borderColor: Colors.primary,
  },
  presenceRing: {
    position: 'absolute',
    right: 6,
    bottom: 6,
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 3,
    borderColor: Colors.background,
  },
  presencePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 5,
    backgroundColor: Colors.surface,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  presenceDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  presenceText: {
    color: Colors.textMuted,
    fontSize: 11,
    fontWeight: '700',
  },
  nameBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  name: {
    color: Colors.textBright,
    fontSize: 24,
    fontWeight: '900',
    textAlign: 'center',
  },
  followsYouPill: {
    marginTop: 5,
    backgroundColor: Colors.surfaceElevated,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  followsYouText: { color: Colors.textSecondary, fontSize: 11, fontWeight: '700' },
  meta: {
    color: Colors.mauve,
    fontSize: 13,
    fontWeight: '600',
    marginTop: 5,
    textAlign: 'center',
  },
  statsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    backgroundColor: Colors.surface,
    borderRadius: 14,
    paddingVertical: 12,
    marginTop: 14,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
  },
  statCol: { flex: 1, alignItems: 'center', gap: 2 },
  statValue: { color: Colors.textBright, fontSize: 17, fontWeight: '900' },
  statLabel: { color: Colors.textMuted, fontSize: 11, fontWeight: '700' },
  statDivider: { width: 1, height: 26, backgroundColor: Colors.borderSubtle },
  socialRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
    width: '100%',
  },
  followBtn: {
    flex: 1.1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: Colors.primary,
    paddingVertical: 10,
    borderRadius: 999,
  },
  followingBtn: {
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.graphite,
  },
  followBtnText: { color: Colors.black, fontSize: 13, fontWeight: '900' },
  followingBtnText: { color: Colors.ghost },
  socialBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.graphite,
    paddingVertical: 10,
    borderRadius: 999,
  },
  socialBtnText: { color: Colors.ghost, fontSize: 13, fontWeight: '800' },
  collabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: Colors.primarySoft,
    borderWidth: 1,
    borderColor: Colors.primary,
    paddingVertical: 10,
    borderRadius: 999,
  },
  collabBtnText: { color: Colors.primary, fontSize: 13, fontWeight: '900' },
  actionPair: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 10,
    width: '100%',
  },
  coSignPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.graphite,
    paddingVertical: 12,
    borderRadius: 999,
  },
  coSignPillText: { color: Colors.ghost, fontSize: 14, fontWeight: '800' },
  bookPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Colors.bieber,
    paddingVertical: 12,
    borderRadius: 999,
  },
  bookPillText: { color: Colors.black, fontSize: 14, fontWeight: '900' },
  genreRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 18,
    marginTop: 12,
  },
  genreChip: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
  },
  genreText: { color: Colors.mauve, fontSize: 12, fontWeight: '600' },
  card: {
    marginHorizontal: 16,
    marginTop: 14,
    backgroundColor: Colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    padding: 16,
    gap: 8,
  },
  sectionTitle: { color: Colors.textBright, fontSize: 16, fontWeight: '800' },
  coSignItem: {
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    borderRadius: 12,
    padding: 11,
    gap: 4,
  },
  coSignHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  coSignMentor: { color: Colors.ghost, fontSize: 13, fontWeight: '800', flex: 1, minWidth: 0 },
  coSignBadge: { color: Colors.bieber, fontSize: 11, fontWeight: '800' },
  coSignQuote: { color: Colors.mauve, fontSize: 13, fontStyle: 'italic' },
  tagline: { color: Colors.mauve, fontSize: 14, fontWeight: '600' },
  bio: { color: Colors.textSecondary, fontSize: 14, lineHeight: 21 },
  emptyMedia: { color: Colors.textMuted, fontSize: 13 },
  photoCard: {
    backgroundColor: Colors.background,
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    marginTop: 4,
  },
  mediaPhoto: { width: '100%', height: 170, borderRadius: 8, marginBottom: 8 },
  linkCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.background,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    marginTop: 4,
  },
  mediaTitle: { color: Colors.ghost, fontSize: 14, fontWeight: '700' },
  mediaCaption: { color: Colors.textMuted, fontSize: 12, marginTop: 2 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(7,6,9,0.82)', justifyContent: 'flex-end' },
  coSignSheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    borderTopWidth: 1,
    borderColor: Colors.graphite,
    gap: 10,
  },
  coSignTitle: { color: Colors.ghost, fontSize: 18, fontWeight: '900' },
  coSignSub: { color: Colors.mauve, fontSize: 13 },
  coSignInput: {
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.graphite,
    borderRadius: 12,
    padding: 13,
    minHeight: 88,
    color: Colors.ghost,
    textAlignVertical: 'top',
  },
  coSignActions: { flexDirection: 'row', gap: 10, marginTop: 6 },
  cancelBtn: {
    flex: 1,
    backgroundColor: Colors.surfaceElevated,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.graphite,
  },
  cancelText: { color: Colors.mauve, fontWeight: '700' },
  sendCoSignBtn: {
    flex: 2,
    backgroundColor: Colors.bieber,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  sendCoSignText: { color: Colors.black, fontWeight: '900' },
});
