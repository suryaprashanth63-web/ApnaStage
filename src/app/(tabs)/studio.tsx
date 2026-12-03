import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as Linking from 'expo-linking';
import { useRouter } from 'expo-router';
import * as Updates from 'expo-updates';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { AudioRecorderBox } from '@/components/AudioRecorderBox';
import { FollowListModal } from '@/components/FollowListModal';
import { JourneyLadder } from '@/components/JourneyLadder';
import { SetupBanner } from '@/components/SetupBanner';
import { useAuth } from '@/context/AuthContext';
import { isDirectAudioUrl, usePlayer } from '@/context/PlayerContext';
import {
  addArtistMedia,
  deleteArtistMedia,
  fetchArtistMedia,
  fetchFollowerProfiles,
  fetchFollowingProfiles,
  fetchFollowStats,
  FollowPersonItem,
  FollowStats,
  uploadImageToStorage,
  upsertMyArtistProfile,
  upsertProfile,
} from '@/services/stageService';
import { ARTIST_CATEGORIES, Colors } from '@/theme/colors';
import { Artist, ArtistMedia, MediaType } from '@/types/database';

const CATEGORIES = ARTIST_CATEGORIES.filter((c) => c !== 'All');

function normalizeExternalUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

function deriveLinkTitle(url: string, mediaType: MediaType): string {
  const lower = url.toLowerCase();
  if (lower.includes('youtube.com') || lower.includes('youtu.be')) {
    return mediaType === 'audio' ? 'YouTube Audio' : 'YouTube Video';
  }
  if (lower.includes('soundcloud.com')) return 'SoundCloud Track';
  if (lower.includes('spotify.com')) return 'Spotify Track';
  if (lower.includes('instagram.com')) return 'Instagram Reel';
  return mediaType === 'video' ? 'Video Performance Link' : 'External Audio Link';
}

export default function StudioAndJourneyScreen() {
  const router = useRouter();
  const {
    user,
    profile,
    myArtist,
    journey,
    unreadInboxCount,
    refreshProfile,
    signOut,
    exitGuestMode,
  } = useAuth();
  const { currentDrop, isPlaying, isBuffering, playCustomAudio } = usePlayer();

  const [followStats, setFollowStats] = useState<FollowStats>({
    followersCount: 0,
    followingCount: 0,
    isFollowing: false,
    followsYou: false,
  });
  const [followModalOpen, setFollowModalOpen] = useState(false);
  const [followModalTitle, setFollowModalTitle] = useState('');
  const [followListLoading, setFollowListLoading] = useState(false);
  const [followPeople, setFollowPeople] = useState<FollowPersonItem[]>([]);

  const [fullName, setFullName] = useState('');
  const [city, setCity] = useState('');
  const [orgBio, setOrgBio] = useState('');

  const [stageName, setStageName] = useState('');
  const [category, setCategory] = useState('Rapper / MC');
  const [genresText, setGenresText] = useState('');
  const [tagline, setTagline] = useState('');
  const [bio, setBio] = useState('');
  const [basePrice, setBasePrice] = useState('5000');
  const [priceLabel, setPriceLabel] = useState('per live set');
  const [isAvailable, setIsAvailable] = useState(true);
  const [coverUrl, setCoverUrl] = useState<string | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);

  const [media, setMedia] = useState<ArtistMedia[]>([]);
  const [mediaTitle, setMediaTitle] = useState('');
  const [linkTitle, setLinkTitle] = useState('');
  const [mediaUrl, setMediaUrl] = useState('');
  const [mediaType, setMediaType] = useState<MediaType>('audio');
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [checkingUpdate, setCheckingUpdate] = useState(false);

  useEffect(() => {
    if (user) {
      fetchFollowStats(user.id, user.id)
        .then(setFollowStats)
        .catch(() => {});
    }
    Promise.resolve().then(() => {
      if (profile) {
        setFullName(profile.full_name);
        setCity(profile.city);
        setOrgBio(profile.bio);
        if (!myArtist) {
          setAvatarUrl(profile.avatar_url ?? null);
        }
      }
      if (myArtist) {
        setStageName(myArtist.stage_name);
        setCategory(myArtist.category);
        setGenresText(myArtist.genres.join(', '));
        setTagline(myArtist.tagline);
        setBio(myArtist.bio);
        setBasePrice(String(myArtist.base_price));
        setPriceLabel(myArtist.price_label);
        setIsAvailable(myArtist.is_available);
        setCoverUrl(myArtist.cover_url);
        setAvatarUrl(myArtist.avatar_url || profile?.avatar_url || null);
      }
    });
    if (myArtist) {
      fetchArtistMedia(myArtist.id)
        .then(setMedia)
        .catch(() => {});
    }
  }, [user, profile, myArtist]);

  const openMyFollowList = async (kind: 'followers' | 'following') => {
    if (!user) return;
    setFollowModalTitle(kind === 'followers' ? 'Your Followers' : 'People You Follow');
    setFollowModalOpen(true);
    setFollowListLoading(true);
    try {
      const rows =
        kind === 'followers'
          ? await fetchFollowerProfiles(user.id)
          : await fetchFollowingProfiles(user.id);
      setFollowPeople(rows);
    } catch {
      setFollowPeople([]);
    } finally {
      setFollowListLoading(false);
    }
  };

  if (!user || !profile) {
    return (
      <View style={styles.authGate}>
        <SetupBanner />
        <Ionicons name="sparkles-outline" size={52} color={Colors.bieber} />
        <Text style={styles.gateTitle}>Track Your ApnaStage Journey</Text>
        <Text style={styles.gateSub}>
          Sign in to unlock your 4-stage Apna Time Aayega progression, upload photos, and join jams & crews.
        </Text>
        <Pressable style={styles.gateBtn} onPress={exitGuestMode}>
          <Text style={styles.gateBtnText}>Sign In / Create Account</Text>
        </Pressable>
      </View>
    );
  }

  const ensureArtistProfile = async (): Promise<Artist> => {
    if (myArtist) return myArtist;
    const cleanPrice = Number(basePrice.replace(/[^0-9]/g, ''));
    const created = await upsertMyArtistProfile(user.id, {
      stage_name: stageName.trim() || profile.full_name,
      category,
      genres: genresText
        .split(',')
        .map((g) => g.trim())
        .filter(Boolean),
      city: city.trim() || profile.city || 'Bengaluru',
      tagline:
        tagline.trim() ||
        (profile.role === 'mentor'
          ? 'Mentor & Established Artist on ApnaStage'
          : 'Rising Independent Artist on ApnaStage'),
      bio: bio.trim() || profile.bio || 'Building from street cyphers to the main stage.',
      base_price: cleanPrice || 5000,
      price_label: priceLabel.trim() || 'per live set',
      is_available: isAvailable,
      cover_url: coverUrl,
      avatar_url: avatarUrl,
    });
    await refreshProfile();
    return created;
  };

  const pickAndUploadImage = async (target: 'avatar' | 'cover' | 'gallery') => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: target === 'cover' ? [16, 9] : [1, 1],
        quality: 0.75,
        base64: true,
      });

      const asset = result.assets?.[0];
      if (result.canceled || !asset?.base64) return;

      setUploadingPhoto(true);
      const uploadedUrl = await uploadImageToStorage(
        user.id,
        asset.base64,
        asset.mimeType ?? 'image/jpeg',
        target
      );

      if (target === 'cover') {
        setCoverUrl(uploadedUrl);
        if (myArtist) {
          await upsertMyArtistProfile(user.id, {
            stage_name: stageName.trim() || profile.full_name,
            category,
            genres: genresText
              .split(',')
              .map((g) => g.trim())
              .filter(Boolean),
            city: city.trim() || 'Bengaluru',
            tagline: tagline.trim(),
            bio: bio.trim(),
            base_price: Number(basePrice) || 5000,
            price_label: priceLabel.trim() || 'per live set',
            is_available: isAvailable,
            cover_url: uploadedUrl,
            avatar_url: avatarUrl,
          });
          await refreshProfile();
        }
      } else if (target === 'avatar') {
        setAvatarUrl(uploadedUrl);
        await upsertProfile(user.id, { avatar_url: uploadedUrl });
        if (myArtist) {
          await upsertMyArtistProfile(user.id, {
            stage_name: stageName.trim() || profile.full_name,
            category,
            genres: genresText
              .split(',')
              .map((g) => g.trim())
              .filter(Boolean),
            city: city.trim() || 'Bengaluru',
            tagline: tagline.trim(),
            bio: bio.trim(),
            base_price: Number(basePrice) || 5000,
            price_label: priceLabel.trim() || 'per live set',
            is_available: isAvailable,
            cover_url: coverUrl,
            avatar_url: uploadedUrl,
          });
        }
        await refreshProfile();
      } else if (target === 'gallery') {
        const artistRow = await ensureArtistProfile();
        const added = await addArtistMedia({
          artist_id: artistRow.id,
          media_type: 'photo',
          title: mediaTitle.trim() || 'Stage Photo',
          media_url: uploadedUrl,
          caption: 'Uploaded from ApnaStage mobile',
        });
        setMedia((prev) => [added, ...prev]);
        setMediaTitle('');
      }

      Alert.alert('Uploaded!', 'Saved to Supabase Storage.');
    } catch (err: unknown) {
      Alert.alert('Upload Error', err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSaveOrganizer = async () => {
    try {
      setSaving(true);
      await upsertProfile(user.id, {
        full_name: fullName.trim() || profile.full_name,
        city: city.trim(),
        bio: orgBio.trim(),
      });
      await refreshProfile();
      Alert.alert('Saved', 'Your organizer profile was updated.');
    } catch (err: unknown) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleSwitchToArtist = async () => {
    try {
      setSaving(true);
      await upsertProfile(user.id, { role: 'artist' });
      await upsertMyArtistProfile(user.id, {
        stage_name: profile.full_name,
        category: 'Rapper / MC',
        genres: [],
        city: profile.city || 'Bengaluru',
        tagline: 'Rising Independent Artist on ApnaStage',
        bio: profile.bio || 'From street cyphers to the main stage.',
        base_price: 5000,
        price_label: 'per live set',
        is_available: true,
      });
      await refreshProfile();
      Alert.alert('Switched!', 'Your Artist Studio & Journey are now active.');
    } catch (err: unknown) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Switch failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveArtist = async () => {
    const cleanPrice = Number(basePrice.replace(/[^0-9]/g, ''));
    if (!stageName.trim()) {
      Alert.alert('Missing Stage Name', 'Please enter your stage name.');
      return;
    }
    try {
      setSaving(true);
      await upsertProfile(user.id, {
        full_name: stageName.trim(),
        city: city.trim() || 'Bengaluru',
        bio: bio.trim(),
      });
      await upsertMyArtistProfile(user.id, {
        stage_name: stageName.trim(),
        category,
        genres: genresText
          .split(',')
          .map((g) => g.trim())
          .filter(Boolean),
        city: city.trim() || 'Bengaluru',
        tagline: tagline.trim(),
        bio: bio.trim(),
        base_price: cleanPrice || 5000,
        price_label: priceLabel.trim() || 'per live set',
        is_available: isAvailable,
        cover_url: coverUrl,
        avatar_url: avatarUrl,
      });
      await refreshProfile();
      Alert.alert('Published!', 'Your ApnaStage profile is live.');
    } catch (err: unknown) {
      Alert.alert('Save Error', err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddLinkMedia = async () => {
    const normalizedUrl = normalizeExternalUrl(mediaUrl);
    if (!normalizedUrl) {
      Alert.alert('Missing URL', 'Paste a YouTube, SoundCloud, or audio URL first.');
      return;
    }
    try {
      setSaving(true);
      const artistRow = await ensureArtistProfile();
      const finalTitle =
        linkTitle.trim() ||
        mediaTitle.trim() ||
        deriveLinkTitle(normalizedUrl, mediaType);
      const added = await addArtistMedia({
        artist_id: artistRow.id,
        media_type: mediaType,
        title: finalTitle,
        media_url: normalizedUrl,
      });
      setMedia((prev) => [added, ...prev]);
      setLinkTitle('');
      setMediaTitle('');
      setMediaUrl('');
      Alert.alert(
        'Link Added!',
        `"${finalTitle}" is now saved below and visible on your Artist Profile.`
      );
    } catch (err: unknown) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Could not add media.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteMedia = async (id: string) => {
    try {
      await deleteArtistMedia(id);
      setMedia((prev) => prev.filter((m) => m.id !== id));
    } catch (err: unknown) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.accountCard}>
        <Pressable
          style={styles.topAvatarWrap}
          onPress={() => pickAndUploadImage('avatar')}
          disabled={uploadingPhoto}
        >
          {avatarUrl ? (
            <Image source={{ uri: avatarUrl }} style={styles.topAvatarImg} />
          ) : (
            <View style={styles.topAvatarPlaceholder}>
              <Ionicons name="person" size={24} color={Colors.primary} />
            </View>
          )}
          <View style={styles.topAvatarBadge}>
            <Ionicons
              name={uploadingPhoto ? 'hourglass-outline' : 'camera'}
              size={11}
              color={Colors.black}
            />
          </View>
        </Pressable>

        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={styles.rolePill}>
            {profile.role === 'mentor'
              ? 'MENTOR / STUDIO'
              : profile.role === 'artist'
              ? 'RISING ARTIST'
              : 'STAGE ORGANIZER'}
          </Text>
          <Text style={styles.accountName} numberOfLines={1}>
            {profile.full_name}
          </Text>
          <Text style={styles.accountEmail} numberOfLines={1}>
            Tap photo to change • {profile.email}
          </Text>
        </View>
        <Pressable style={styles.logoutBtn} onPress={signOut}>
          <Ionicons name="log-out-outline" size={18} color={Colors.danger} />
          <Text style={styles.logoutText}>Sign Out</Text>
        </Pressable>
      </View>

      <View style={styles.socialStatsCard}>
        <Pressable
          style={styles.socialStatCol}
          onPress={() => openMyFollowList('followers')}
        >
          <Text style={styles.socialStatVal}>{followStats.followersCount}</Text>
          <Text style={styles.socialStatLbl}>Followers</Text>
        </Pressable>
        <View style={styles.socialDivider} />
        <Pressable
          style={styles.socialStatCol}
          onPress={() => openMyFollowList('following')}
        >
          <Text style={styles.socialStatVal}>{followStats.followingCount}</Text>
          <Text style={styles.socialStatLbl}>Following</Text>
        </Pressable>
        <View style={styles.socialDivider} />
        <Pressable
          style={styles.socialStatCol}
          onPress={() => router.push('/(tabs)/bookings?tab=collabs')}
        >
          <Text style={[styles.socialStatVal, { color: Colors.primary }]}>
            {unreadInboxCount}
          </Text>
          <Text style={styles.socialStatLbl}>Collabs / DMs</Text>
        </Pressable>
      </View>

      <JourneyLadder journey={journey} />

      {profile.role === 'organizer' ? (
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Organizer Details</Text>
          <Text style={styles.label}>Name / Collective</Text>
          <TextInput
            style={styles.input}
            value={fullName}
            onChangeText={setFullName}
            placeholderTextColor={Colors.textMuted}
          />
          <Text style={styles.label}>City</Text>
          <TextInput
            style={styles.input}
            value={city}
            onChangeText={setCity}
            placeholderTextColor={Colors.textMuted}
          />
          <Text style={styles.label}>About Your Stages / Events</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            multiline
            value={orgBio}
            onChangeText={setOrgBio}
            placeholder="Tell independent artists about your open mics, cyphers & festivals..."
            placeholderTextColor={Colors.textMuted}
          />
          <Pressable
            style={styles.primaryBtn}
            onPress={handleSaveOrganizer}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator color={Colors.black} />
            ) : (
              <Text style={styles.primaryBtnText}>Save Profile</Text>
            )}
          </Pressable>

          <Pressable
            style={styles.secondaryBtn}
            onPress={handleSwitchToArtist}
            disabled={saving}
          >
            <Ionicons name="mic-outline" size={18} color={Colors.mauve} />
            <Text style={styles.secondaryBtnText}>
              Also perform? Switch to Artist Studio
            </Text>
          </Pressable>
        </View>
      ) : (
        <>
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>Photos & Cover</Text>
            <View style={styles.photoActions}>
              <Pressable
                style={styles.photoBox}
                onPress={() => pickAndUploadImage('cover')}
                disabled={uploadingPhoto}
              >
                {coverUrl ? (
                  <Image source={{ uri: coverUrl }} style={styles.coverPreview} />
                ) : (
                  <Ionicons name="image-outline" size={26} color={Colors.bieber} />
                )}
                <Text style={styles.photoBtnText}>
                  {uploadingPhoto ? 'Uploading...' : 'Change Cover'}
                </Text>
              </Pressable>

              <Pressable
                style={styles.photoBox}
                onPress={() => pickAndUploadImage('avatar')}
                disabled={uploadingPhoto}
              >
                {avatarUrl ? (
                  <Image source={{ uri: avatarUrl }} style={styles.avatarPreview} />
                ) : (
                  <Ionicons
                    name="person-add-outline"
                    size={26}
                    color={Colors.bieber}
                  />
                )}
                <Text style={styles.photoBtnText}>
                  {uploadingPhoto ? 'Uploading...' : 'Change Profile Photo'}
                </Text>
              </Pressable>
            </View>
          </View>

          <View style={styles.sectionCard}>
            <View style={styles.availRow}>
              <View>
                <Text style={styles.sectionTitle}>Artist Showcase</Text>
                <Text style={styles.hint}>Visible in Gully Feed & Search</Text>
              </View>
              <View style={styles.switchWrap}>
                <Text style={styles.switchLabel}>
                  {isAvailable ? 'Available' : 'Busy'}
                </Text>
                <Switch
                  value={isAvailable}
                  onValueChange={setIsAvailable}
                  trackColor={{ false: Colors.graphite, true: Colors.bieber }}
                  thumbColor={Colors.white}
                />
              </View>
            </View>

            <Text style={styles.label}>Stage Name</Text>
            <TextInput
              style={styles.input}
              value={stageName}
              onChangeText={setStageName}
              placeholderTextColor={Colors.textMuted}
            />

            <Text style={styles.label}>Art Form</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.catRow}
            >
              {CATEGORIES.map((c) => (
                <Pressable
                  key={c}
                  style={[styles.catChip, category === c && styles.catChipActive]}
                  onPress={() => setCategory(c)}
                >
                  <Text
                    style={[styles.catText, category === c && styles.catTextActive]}
                  >
                    {c}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>

            <Text style={styles.label}>City</Text>
            <TextInput
              style={styles.input}
              value={city}
              onChangeText={setCity}
              placeholderTextColor={Colors.textMuted}
            />

            <Text style={styles.label}>Styles / Genres (comma separated)</Text>
            <TextInput
              style={styles.input}
              placeholder="Gully Rap, Boom Bap, Freestyle"
              placeholderTextColor={Colors.textMuted}
              value={genresText}
              onChangeText={setGenresText}
            />

            <View style={styles.priceRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Live Set Rate (₹)</Text>
                <TextInput
                  style={styles.input}
                  keyboardType="numeric"
                  value={basePrice}
                  onChangeText={setBasePrice}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Rate Unit</Text>
                <TextInput
                  style={styles.input}
                  placeholder="per live set"
                  placeholderTextColor={Colors.textMuted}
                  value={priceLabel}
                  onChangeText={setPriceLabel}
                />
              </View>
            </View>

            <Text style={styles.label}>Tagline</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Raw street bars & studio hooks"
              placeholderTextColor={Colors.textMuted}
              value={tagline}
              onChangeText={setTagline}
            />

            <Text style={styles.label}>Your Story</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              multiline
              value={bio}
              onChangeText={setBio}
              placeholderTextColor={Colors.textMuted}
            />

            <Pressable
              style={styles.primaryBtn}
              onPress={handleSaveArtist}
              disabled={saving}
            >
              {saving ? (
                <ActivityIndicator color={Colors.black} />
              ) : (
                <Text style={styles.primaryBtnText}>Save & Publish Profile</Text>
              )}
            </Pressable>
          </View>

          <View style={styles.sectionCard}>
            <View style={styles.mediaHeaderRow}>
              <Text style={styles.sectionTitle}>
                Media & Recorded Audio ({media.length})
              </Text>
              {myArtist && (
                <Pressable
                  style={styles.publicLinkPill}
                  onPress={() => router.push(`/artist/${myArtist.id}`)}
                >
                  <Ionicons name="eye-outline" size={14} color={Colors.black} />
                  <Text style={styles.publicLinkText}>View Showcase</Text>
                </Pressable>
              )}
            </View>
            <Text style={styles.hint}>
              Record your voice/beatbox live, upload song files (.mp3/.m4a), stage photos, or YouTube/SoundCloud URLs. Saved items appear below & on your public Artist Profile.
            </Text>

            <Text style={styles.label}>Optional Title (before recording or photo upload)</Text>
            <TextInput
              style={styles.input}
              placeholder="Track, beatbox or cypher title"
              placeholderTextColor={Colors.textMuted}
              value={mediaTitle}
              onChangeText={setMediaTitle}
            />

            <AudioRecorderBox
              userId={user.id}
              folder="tracks"
              onUploaded={async (publicUrl, suggestedTitle) => {
                const artistRow = await ensureArtistProfile();
                const added = await addArtistMedia({
                  artist_id: artistRow.id,
                  media_type: 'audio',
                  title: mediaTitle.trim() || suggestedTitle,
                  media_url: publicUrl,
                  caption: 'Recorded / uploaded audio track',
                });
                setMedia((prev) => [added, ...prev]);
                setMediaTitle('');
              }}
            />

            <Pressable
              style={styles.secondaryBtn}
              onPress={() => pickAndUploadImage('gallery')}
              disabled={uploadingPhoto}
            >
              <Ionicons name="image-outline" size={18} color={Colors.primary} />
              <Text style={styles.secondaryBtnText}>
                {uploadingPhoto ? 'Uploading Photo...' : 'Upload Stage Photo from Gallery'}
              </Text>
            </Pressable>

            <View style={styles.subDivider}>
              <Text style={styles.label}>Or Add External Audio / YouTube URL</Text>
            </View>

            <View style={styles.mediaTypeRow}>
              {(['audio', 'video'] as MediaType[]).map((t) => (
                <Pressable
                  key={t}
                  style={[styles.catChip, mediaType === t && styles.catChipActive]}
                  onPress={() => setMediaType(t)}
                >
                  <Text
                    style={[
                      styles.catText,
                      mediaType === t && styles.catTextActive,
                    ]}
                  >
                    {t === 'audio' ? 'Audio Link' : 'Video Link'}
                  </Text>
                </Pressable>
              ))}
            </View>

            <TextInput
              style={styles.input}
              placeholder="Optional Link Title (e.g. Live Cypher Take)"
              placeholderTextColor={Colors.textMuted}
              value={linkTitle}
              onChangeText={setLinkTitle}
            />

            <TextInput
              style={[styles.input, { marginTop: 8 }]}
              placeholder="https://youtube.com/... or SoundCloud URL"
              placeholderTextColor={Colors.textMuted}
              autoCapitalize="none"
              keyboardType="url"
              value={mediaUrl}
              onChangeText={setMediaUrl}
            />
            <Pressable
              style={styles.addLinkBtn}
              onPress={handleAddLinkMedia}
              disabled={saving}
            >
              {saving ? (
                <ActivityIndicator size="small" color={Colors.ghost} />
              ) : (
                <Text style={styles.addLinkText}>Add External Link</Text>
              )}
            </Pressable>

            {media.map((m) => {
              const playable = isDirectAudioUrl(m.media_url);
              const isPhoto = m.media_type === 'photo';
              const isActive = currentDrop?.id === m.id;
              const targetUrl = normalizeExternalUrl(m.media_url);
              return (
                <Pressable
                  key={m.id}
                  style={[
                    styles.mediaItem,
                    isActive && { borderColor: Colors.primary },
                  ]}
                  onPress={() => {
                    if (playable) {
                      playCustomAudio({
                        id: m.id,
                        title: m.title,
                        artistName: myArtist?.stage_name ?? profile.full_name,
                        audioUrl: m.media_url,
                        city: city || profile.city,
                      });
                    } else if (targetUrl) {
                      Linking.openURL(targetUrl).catch(() =>
                        Alert.alert('Cannot Open URL', targetUrl)
                      );
                    }
                  }}
                >
                  {isPhoto ? (
                    <Image
                      source={{ uri: m.media_url }}
                      style={styles.mediaThumb}
                    />
                  ) : (
                    <Ionicons
                      name={
                        playable
                          ? isActive && isPlaying
                            ? 'pause-circle'
                            : 'play-circle'
                          : m.media_type === 'video'
                          ? 'logo-youtube'
                          : 'musical-notes-outline'
                      }
                      size={24}
                      color={Colors.primary}
                    />
                  )}
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text
                      style={[
                        styles.mediaItemTitle,
                        isActive && { color: Colors.primary },
                      ]}
                      numberOfLines={1}
                    >
                      {m.title}
                    </Text>
                    <Text style={styles.mediaItemSub} numberOfLines={1}>
                      {playable
                        ? isActive
                          ? isBuffering
                            ? 'Loading audio...'
                            : isPlaying
                            ? 'Playing now • Tap to pause'
                            : 'Paused • Tap to resume'
                          : 'Tap to play in Mini Player'
                        : isPhoto
                        ? 'Stage Photo • Tap to view'
                        : `Tap to open link • ${m.media_url}`}
                    </Text>
                  </View>
                  {!playable && !isPhoto && (
                    <Ionicons
                      name="open-outline"
                      size={16}
                      color={Colors.primary}
                    />
                  )}
                  <Pressable
                    onPress={(e) => {
                      e.stopPropagation();
                      handleDeleteMedia(m.id);
                    }}
                    hitSlop={8}
                  >
                    <Ionicons name="trash-outline" size={18} color={Colors.danger} />
                  </Pressable>
                </Pressable>
              );
            })}
          </View>
          </>
        )}

      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>App Version & OTA Updates</Text>
        <Text style={styles.hint}>
          {Updates.updateId
            ? `Live OTA Update: ${Updates.updateId.slice(0, 8)} (${Updates.channel ?? 'preview'})`
            : 'Built-in APK Bundle (v1.0.0)'}
        </Text>
        <Pressable
          style={styles.secondaryBtn}
          disabled={checkingUpdate}
          onPress={async () => {
            if (__DEV__ || !Updates.isEnabled) {
              Alert.alert('Development Mode', 'OTA updates work inside the installed preview APK.');
              return;
            }
            try {
              setCheckingUpdate(true);
              const res = await Updates.checkForUpdateAsync();
              if (!res.isAvailable) {
                Alert.alert('Up to Date', 'You already have the latest ApnaStage update!');
                return;
              }
              await Updates.fetchUpdateAsync();
              Alert.alert('Update Ready', 'Reloading app with the newest fixes now.', [
                { text: 'Reload', onPress: () => Updates.reloadAsync() },
              ]);
            } catch (err: unknown) {
              Alert.alert(
                'Update Check Failed',
                err instanceof Error ? err.message : 'Check your internet connection.'
              );
            } finally {
              setCheckingUpdate(false);
            }
          }}
        >
          <Ionicons name="cloud-download-outline" size={18} color={Colors.primary} />
          <Text style={styles.secondaryBtnText}>
            {checkingUpdate ? 'Checking & Downloading...' : 'Check & Apply App Update'}
          </Text>
        </Pressable>
      </View>

      <FollowListModal
        visible={followModalOpen}
        title={followModalTitle}
        people={followPeople}
        loading={followListLoading}
        onClose={() => setFollowModalOpen(false)}
        onPressProfile={(person) => {
          if (person.artistId) router.push(`/artist/${person.artistId}`);
        }}
        onPressMessage={(person) => {
          router.push(`/chat/${person.userId}`);
        }}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  content: { padding: 16, paddingBottom: 100, gap: 14 },
  accountCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
  },
  topAvatarWrap: {
    position: 'relative',
    width: 56,
    height: 56,
  },
  topAvatarImg: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.surfaceElevated,
  },
  topAvatarPlaceholder: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  topAvatarBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: Colors.surface,
  },
  rolePill: { color: Colors.bieber, fontSize: 11, fontWeight: '900', letterSpacing: 0.7 },
  accountName: { color: Colors.ghost, fontSize: 19, fontWeight: '900', marginTop: 2 },
  accountEmail: { color: Colors.textMuted, fontSize: 12, marginTop: 2 },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.dangerSoft,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  logoutText: { color: Colors.danger, fontWeight: '700', fontSize: 12 },
  socialStatsCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
  },
  socialStatCol: { flex: 1, alignItems: 'center', gap: 2 },
  socialStatVal: { color: Colors.ghost, fontSize: 17, fontWeight: '900' },
  socialStatLbl: { color: Colors.textMuted, fontSize: 11, fontWeight: '700' },
  socialDivider: { width: 1, height: 24, backgroundColor: Colors.borderSubtle },
  sectionCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
  },
  sectionTitle: { color: Colors.ghost, fontSize: 17, fontWeight: '800' },
  hint: { color: Colors.textMuted, fontSize: 12, marginTop: 2 },
  label: { color: Colors.mauve, fontSize: 12, fontWeight: '700', marginTop: 12, marginBottom: 6 },
  input: {
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.graphite,
    borderRadius: 12,
    paddingHorizontal: 13,
    paddingVertical: 11,
    color: Colors.ghost,
    fontSize: 14,
  },
  textArea: { minHeight: 84, textAlignVertical: 'top' },
  primaryBtn: {
    backgroundColor: Colors.bieber,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: 16,
  },
  primaryBtnText: { color: Colors.black, fontSize: 15, fontWeight: '900' },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: Colors.bieber,
    backgroundColor: Colors.primarySoft,
    borderRadius: 12,
    paddingVertical: 12,
    marginTop: 12,
  },
  secondaryBtnText: { color: Colors.ghost, fontSize: 13, fontWeight: '700' },
  photoActions: { flexDirection: 'row', gap: 10, marginTop: 12 },
  photoBox: {
    flex: 1,
    backgroundColor: Colors.background,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.graphite,
    padding: 12,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  coverPreview: { width: '100%', height: 60, borderRadius: 8 },
  avatarPreview: { width: 60, height: 60, borderRadius: 30 },
  photoBtnText: { color: Colors.mauve, fontSize: 12, fontWeight: '600', textAlign: 'center' },
  availRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  switchWrap: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  switchLabel: { color: Colors.mauve, fontSize: 12, fontWeight: '700' },
  catRow: { gap: 8, paddingVertical: 2 },
  catChip: {
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.graphite,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  catChipActive: { backgroundColor: Colors.bieber, borderColor: Colors.bieber },
  catText: { color: Colors.mauve, fontSize: 12, fontWeight: '600' },
  catTextActive: { color: Colors.black, fontWeight: '800' },
  priceRow: { flexDirection: 'row', gap: 10 },
  mediaHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  publicLinkPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  publicLinkText: { color: Colors.black, fontSize: 11, fontWeight: '900' },
  subDivider: {
    marginTop: 14,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.graphite,
  },
  mediaTypeRow: { flexDirection: 'row', gap: 8, marginTop: 4, marginBottom: 10 },
  mediaThumb: {
    width: 38,
    height: 38,
    borderRadius: 8,
    backgroundColor: Colors.surfaceElevated,
  },
  addLinkBtn: {
    backgroundColor: Colors.surfaceElevated,
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: 'center',
    marginTop: 10,
    borderWidth: 1,
    borderColor: Colors.graphite,
  },
  addLinkText: { color: Colors.ghost, fontWeight: '700', fontSize: 13 },
  mediaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.background,
    borderRadius: 10,
    padding: 10,
    marginTop: 10,
    borderWidth: 1,
    borderColor: Colors.graphite,
  },
  mediaItemTitle: { color: Colors.ghost, fontSize: 13, fontWeight: '700' },
  mediaItemSub: { color: Colors.textMuted, fontSize: 11 },
  authGate: {
    flex: 1,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 12,
  },
  gateTitle: { color: Colors.ghost, fontSize: 20, fontWeight: '800' },
  gateSub: { color: Colors.textMuted, fontSize: 14, textAlign: 'center', lineHeight: 20 },
  gateBtn: {
    backgroundColor: Colors.bieber,
    paddingHorizontal: 20,
    paddingVertical: 13,
    borderRadius: 12,
    marginTop: 6,
  },
  gateBtnText: { color: Colors.black, fontWeight: '800', fontSize: 14 },
});
