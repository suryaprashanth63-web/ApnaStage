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
import { JourneyLadder } from '@/components/JourneyLadder';
import { MiniPlayerBar } from '@/components/MiniPlayerBar';
import { useAuth } from '@/context/AuthContext';
import { isDirectAudioUrl, usePlayer } from '@/context/PlayerContext';
import {
  createBookingRequest,
  fetchArtistById,
  fetchArtistCoSigns,
  fetchArtistMedia,
  fetchMyJourneyProgress,
  giveArtistCoSign,
} from '@/services/stageService';
import { Colors, formatINR } from '@/theme/colors';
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
        const jp = await fetchMyJourneyProgress(a.user_id, a.id);
        setJourney({
          ...jp,
          coSignedDone: jp.coSignedDone || cs.length > 0,
        });
      }
    } catch (err) {
      console.warn('Error loading artist:', err);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadArtistData();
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
          <Text style={styles.name}>{artist.stage_name}</Text>
          <Text style={styles.meta}>
            {artist.category}  |  {artist.city}  |  {formatINR(artist.base_price)} {artist.price_label}
          </Text>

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
                {isOwnProfile ? 'Your Profile' : 'Book / Invite'}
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
              No co-signs yet. Tap "Co-Sign" above if you spot raw potential!
            </Text>
          ) : (
            coSigns.map((cs) => (
              <View key={cs.id} style={styles.coSignItem}>
                <View style={styles.coSignHead}>
                  <Text style={styles.coSignMentor}>{cs.mentor_name}</Text>
                  <Text style={styles.coSignBadge}>{cs.mentor_badge}</Text>
                </View>
                <Text style={styles.coSignQuote}>"{cs.shoutout}"</Text>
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

      <Modal visible={coSignOpen} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.coSignSheet}>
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
  artwork: {
    width: 176,
    height: 176,
    borderRadius: 24,
    backgroundColor: Colors.surfaceElevated,
    marginBottom: 14,
  },
  name: {
    color: Colors.textBright,
    fontSize: 24,
    fontWeight: '900',
    textAlign: 'center',
  },
  meta: {
    color: Colors.mauve,
    fontSize: 13,
    fontWeight: '600',
    marginTop: 5,
    textAlign: 'center',
  },
  actionPair: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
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
