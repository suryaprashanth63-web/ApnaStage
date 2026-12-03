import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArtistCard } from '@/components/ArtistCard';
import { CityFilterModal } from '@/components/CityFilterModal';
import { CreateCrewModal } from '@/components/CreateCrewModal';
import { HostJamModal } from '@/components/HostJamModal';
import { PostDropModal } from '@/components/PostDropModal';
import { SetupBanner } from '@/components/SetupBanner';
import { SpotDots } from '@/components/SpotDots';
import { useAuth } from '@/context/AuthContext';
import { usePlayer } from '@/context/PlayerContext';
import {
  addDropComment,
  createCrew,
  createJam,
  createRawDrop,
  fetchArtists,
  fetchCrews,
  fetchDropComments,
  fetchJams,
  fetchMyCrewIds,
  fetchMyFollowingUserIds,
  fetchMyHypedDropIds,
  fetchMyJoinedJamIds,
  fetchRawDrops,
  joinCrew,
  joinJam,
  leaveCrew,
  leaveJam,
  toggleDropHype,
} from '@/services/stageService';
import { ARTIST_CATEGORIES, Colors, JAM_TYPES } from '@/theme/colors';
import { getArtistElementImage, getCrewCover, getDropCover, getJamCover } from '@/theme/media';
import {
  Artist,
  Crew,
  DropComment,
  Jam,
  RawDrop,
} from '@/types/database';

type FeedTab = 'foryou' | 'jams' | 'drops' | 'artists' | 'crews';

const TABS: { key: FeedTab; label: string }[] = [
  { key: 'foryou', label: 'For You' },
  { key: 'jams', label: 'Jams' },
  { key: 'drops', label: 'Drops' },
  { key: 'artists', label: 'Artists' },
  { key: 'crews', label: 'Crews' },
];

const VIBE_CARDS = [
  {
    key: 'Beatbox',
    title: 'Beatbox',
    color: '#9A3412',
    image:
      'https://images.unsplash.com/photo-1514320291840-2e0a9bf2a9ae?auto=format&fit=crop&w=400&q=80',
  },
  {
    key: 'Cypher',
    title: 'Gully Rap',
    color: '#854D0E',
    image:
      'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=400&q=80',
  },
  {
    key: 'Beat Session',
    title: 'Beat Lab',
    color: '#1E3A5F',
    image:
      'https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?auto=format&fit=crop&w=400&q=80',
  },
  {
    key: 'Band Practice',
    title: 'Live Band',
    color: '#3F2E56',
    image:
      'https://images.unsplash.com/photo-1511379938547-c1f69419868d?auto=format&fit=crop&w=400&q=80',
  },
];

export default function GullyFeedScreen() {
  const router = useRouter();
  const {
    user,
    profile,
    myArtist,
    journey,
    unreadInboxCount,
    guestMode,
    exitGuestMode,
    refreshProfile,
  } = useAuth();
  const { currentDrop, isPlaying, playDrop, syncDropHypes } = usePlayer();

  const [tab, setTab] = useState<FeedTab>('foryou');
  const [selectedCity, setSelectedCity] = useState<string>('All Cities');
  const [cityFilterOpen, setCityFilterOpen] = useState(false);
  const [feedScope, setFeedScope] = useState<'all' | 'following'>('all');
  const [followingIds, setFollowingIds] = useState<string[]>([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [jamFilter, setJamFilter] = useState<string>('All');
  const [artistCategory, setArtistCategory] = useState<string>('All');

  const [jams, setJams] = useState<Jam[]>([]);
  const [joinedJamIds, setJoinedJamIds] = useState<string[]>([]);
  const [drops, setDrops] = useState<RawDrop[]>([]);
  const [hypedDropIds, setHypedDropIds] = useState<string[]>([]);
  const [artists, setArtists] = useState<Artist[]>([]);
  const [crews, setCrews] = useState<Crew[]>([]);
  const [myCrewIds, setMyCrewIds] = useState<string[]>([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [hostJamOpen, setHostJamOpen] = useState(false);
  const [postDropOpen, setPostDropOpen] = useState(false);
  const [createCrewOpen, setCreateCrewOpen] = useState(false);

  const [commentDrop, setCommentDrop] = useState<RawDrop | null>(null);
  const [comments, setComments] = useState<DropComment[]>([]);
  const [commentText, setCommentText] = useState('');

  const loadAll = useCallback(
    async (isRefresh = false) => {
      try {
        if (isRefresh) setRefreshing(true);
        else setLoading(true);

        const [jamsData, dropsData, artistsData, crewsData] = await Promise.all([
          fetchJams({ search, jamType: jamFilter, city: selectedCity }),
          fetchRawDrops(search, selectedCity),
          fetchArtists({ search, category: artistCategory, city: selectedCity }),
          fetchCrews(),
        ]);

        setJams(jamsData);
        setDrops(dropsData);
        setArtists(artistsData);
        setCrews(
          selectedCity === 'All Cities'
            ? crewsData
            : crewsData.filter(
                (c) => c.city.toLowerCase() === selectedCity.toLowerCase()
              )
        );

        if (user) {
          const [jIds, hIds, cIds, fIds] = await Promise.all([
            fetchMyJoinedJamIds(user.id),
            fetchMyHypedDropIds(user.id),
            fetchMyCrewIds(user.id),
            fetchMyFollowingUserIds(user.id),
          ]);
          setJoinedJamIds(jIds);
          setHypedDropIds(hIds);
          setMyCrewIds(cIds);
          setFollowingIds(fIds);
        } else {
          setJoinedJamIds([]);
          setHypedDropIds([]);
          setMyCrewIds([]);
          setFollowingIds([]);
        }
      } catch (err) {
        console.warn('Error loading feed:', err);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [search, jamFilter, artistCategory, selectedCity, user]
  );

  useFocusEffect(
    useCallback(() => {
      loadAll(false);
    }, [loadAll])
  );

  const requireLogin = () => {
    Alert.alert(
      'Join ApnaStage',
      'Sign in or create your free artist/organizer account first.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Sign In', onPress: exitGuestMode },
      ]
    );
  };

  const handleJoinToggleJam = async (jam: Jam) => {
    if (!user || !profile) {
      requireLogin();
      return;
    }
    const isJoined = joinedJamIds.includes(jam.id);
    try {
      if (isJoined) {
        await leaveJam(jam.id, user.id);
      } else {
        if (jam.spots_filled >= jam.max_spots) {
          Alert.alert('Jam Full', 'All spots for this jam are taken.');
          return;
        }
        await joinJam({
          jam,
          userId: user.id,
          participantName: profile.full_name,
          skillTag: myArtist?.category ?? profile.role,
        });
      }
      await loadAll(false);
      await refreshProfile();
    } catch (err: unknown) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Action failed.');
    }
  };

  const handleHypeToggle = async (drop: RawDrop) => {
    if (!user) {
      requireLogin();
      return;
    }
    const isHyped = hypedDropIds.includes(drop.id);
    const nextCount = Math.max(0, drop.hypes_count + (isHyped ? -1 : 1));
    try {
      await toggleDropHype(drop.id, user.id, isHyped);
      setHypedDropIds((prev) =>
        isHyped ? prev.filter((id) => id !== drop.id) : [...prev, drop.id]
      );
      setDrops((prev) =>
        prev.map((d) =>
          d.id === drop.id ? { ...d, hypes_count: nextCount } : d
        )
      );
      syncDropHypes(drop.id, nextCount);
    } catch (err: unknown) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Could not hype.');
    }
  };

  const openComments = async (drop: RawDrop) => {
    setCommentDrop(drop);
    try {
      const list = await fetchDropComments(drop.id);
      setComments(list);
    } catch {
      setComments([]);
    }
  };

  const handleSendComment = async () => {
    if (!commentDrop || !commentText.trim()) return;
    if (!user || !profile) {
      requireLogin();
      return;
    }
    try {
      const added = await addDropComment({
        dropId: commentDrop.id,
        userId: user.id,
        authorName: profile.full_name,
        authorRole: profile.role,
        body: commentText.trim(),
      });
      setComments((prev) => [...prev, added]);
      setCommentText('');
    } catch (err: unknown) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Comment failed.');
    }
  };

  const handleToggleCrew = async (crew: Crew) => {
    if (!user || !profile) {
      requireLogin();
      return;
    }
    const joined = myCrewIds.includes(crew.id);
    try {
      if (joined) {
        await leaveCrew(crew.id, user.id);
      } else {
        await joinCrew(
          crew.id,
          user.id,
          profile.full_name,
          myArtist?.category ?? profile.role
        );
      }
      await loadAll(false);
      await refreshProfile();
    } catch (err: unknown) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Crew update failed.');
    }
  };

  const renderDropRow = (drop: RawDrop) => {
    const hyped = hypedDropIds.includes(drop.id);
    const activeTrack = currentDrop?.id === drop.id;
    return (
      <Pressable
        key={drop.id}
        style={[styles.dropRow, activeTrack && styles.dropRowActive]}
        onPress={() => playDrop(drop)}
      >
        <Image
          source={{ uri: getDropCover(drop.drop_type, drop.media_url, drop.id) }}
          style={styles.dropThumb}
        />
        <View style={styles.dropMid}>
          <Text
            style={[styles.dropTitle, activeTrack && { color: Colors.primary }]}
            numberOfLines={1}
          >
            {drop.title}
          </Text>
          <Text style={styles.dropMeta} numberOfLines={1}>
            {drop.artist_name}  •  {drop.drop_type.toUpperCase()}  •  {drop.city}
          </Text>
        </View>
        <Pressable
          style={[styles.hypePill, hyped && styles.hypePillActive]}
          onPress={() => handleHypeToggle(drop)}
          hitSlop={6}
        >
          <Ionicons
            name={hyped ? 'flame' : 'flame-outline'}
            size={13}
            color={hyped ? Colors.black : Colors.textSecondary}
          />
          <Text style={[styles.hypeCount, hyped && { color: Colors.black }]}>
            {drop.hypes_count}
          </Text>
        </Pressable>
        <Pressable
          onPress={() => openComments(drop)}
          style={styles.moreBtn}
          hitSlop={8}
        >
          <Ionicons
            name={activeTrack && isPlaying ? 'volume-high' : 'chatbubble-outline'}
            size={16}
            color={activeTrack ? Colors.volt : Colors.textMuted}
          />
        </Pressable>
      </Pressable>
    );
  };

  const renderJamCard = (jam: Jam) => {
    const isJoined = joinedJamIds.includes(jam.id);
    return (
      <Pressable
        key={jam.id}
        style={styles.card}
        onPress={() => router.push(`/jam/${jam.id}`)}
      >
        <Image
          source={{ uri: getJamCover(jam.jam_type, jam.cover_url, jam.id) }}
          style={styles.cardImage}
        />
        <View style={styles.cardBody}>
          <View style={styles.tagRow}>
            <View style={styles.liveTag}>
              <View style={styles.voltDot} />
              <Text style={styles.liveTagText}>{jam.jam_type.toUpperCase()}</Text>
            </View>
            <Text style={styles.feeLabel}>{jam.fee_split}</Text>
          </View>

          <Text style={styles.cardTitle} numberOfLines={2}>
            {jam.title}
          </Text>
          <Text style={styles.cardSub} numberOfLines={1}>
            Host: {jam.host_name}  •  {jam.skill_level}
          </Text>

          <View style={styles.infoRow}>
            <Ionicons name="location-outline" size={14} color={Colors.textSecondary} />
            <Text style={styles.infoText} numberOfLines={1}>
              {jam.venue_name}, {jam.neighborhood} ({jam.city})
            </Text>
          </View>
          <View style={styles.infoRow}>
            <Ionicons name="time-outline" size={14} color={Colors.textSecondary} />
            <Text style={styles.infoText} numberOfLines={1}>
              {jam.date_time}
            </Text>
          </View>
          <View style={styles.infoRow}>
            <Ionicons name="musical-notes-outline" size={14} color={Colors.primary} />
            <Text style={styles.needText} numberOfLines={1}>
              Need: {jam.looking_for}
            </Text>
          </View>

          <View style={styles.jamFooter}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <SpotDots filled={jam.spots_filled} max={jam.max_spots} />
            </View>
            <Pressable
              style={[styles.joinBtn, isJoined && styles.joinedBtn]}
              onPress={() => handleJoinToggleJam(jam)}
            >
              <Text style={[styles.joinBtnText, isJoined && styles.joinedBtnText]}>
                {isJoined ? 'Joined' : 'Grab Spot'}
              </Text>
            </Pressable>
          </View>
        </View>
      </Pressable>
    );
  };

  const visibleArtists =
    feedScope === 'following' && user
      ? artists.filter((a) => a.user_id && followingIds.includes(a.user_id))
      : artists;

  const visibleDrops =
    feedScope === 'following' && user
      ? drops.filter((d) => d.user_id && followingIds.includes(d.user_id))
      : drops;

  const extraCityNames = Array.from(
    new Set([
      ...artists.map((a) => a.city),
      ...jams.map((j) => j.city),
      ...drops.map((d) => d.city),
    ])
  );

  const quickActions = [
    {
      title: 'Jam Nearby',
      sub: 'Playo-style circles',
      img: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=300&q=80',
      onPress: () => setTab('jams'),
    },
    {
      title: 'Drop Raw',
      sub: 'Beatbox, rap, vocal',
      img: 'https://images.unsplash.com/photo-1514320291840-2e0a9bf2a9ae?auto=format&fit=crop&w=300&q=80',
      onPress: () => (user ? setPostDropOpen(true) : requireLogin()),
    },
    {
      title: 'Get Co-Signed',
      sub: 'Mentor spotlight',
      img: 'https://images.unsplash.com/photo-1516280440614-37939bbacd81?auto=format&fit=crop&w=300&q=80',
      onPress: () => setTab('artists'),
    },
    {
      title: 'Hit the Stage',
      sub: 'Battles & studios',
      img: 'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?auto=format&fit=crop&w=300&q=80',
      onPress: () => router.push('/(tabs)/stages'),
    },
  ];

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.topBar}>
        <View style={styles.brandRow}>
          <Image
            source={require('../../../assets/logo-mark.png')}
            style={styles.brandLogo}
            resizeMode="contain"
          />
          <Text style={styles.brandTitle}>ApnaStage</Text>
        </View>

        <View style={styles.topActions}>
          <Pressable
            style={styles.iconBtn}
            onPress={() => setSearchOpen((s) => !s)}
            hitSlop={8}
          >
            <Ionicons
              name={searchOpen ? 'close' : 'search'}
              size={21}
              color={Colors.textBright}
            />
          </Pressable>
          {user && (
            <Pressable
              style={styles.iconBtn}
              onPress={() => router.push('/(tabs)/bookings?tab=messages')}
              hitSlop={8}
            >
              <Ionicons
                name="chatbubble-ellipses-outline"
                size={21}
                color={Colors.textBright}
              />
              {unreadInboxCount > 0 && <View style={styles.msgDot} />}
            </Pressable>
          )}
          <Pressable
            style={styles.hostMiniBtn}
            onPress={() => (user ? setHostJamOpen(true) : requireLogin())}
          >
            <Ionicons name="add" size={15} color={Colors.black} />
            <Text style={styles.hostMiniText}>Jam</Text>
          </Pressable>
          {guestMode && (
            <Pressable style={styles.signInBtn} onPress={exitGuestMode}>
              <Text style={styles.signInText}>Sign In</Text>
            </Pressable>
          )}
        </View>
      </View>

      {searchOpen && (
        <View style={styles.searchWrap}>
          <Ionicons name="search" size={16} color={Colors.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search beatbox, rap cypher, artist, area..."
            placeholderTextColor={Colors.textMuted}
            value={search}
            onChangeText={setSearch}
            autoFocus
          />
          {search.length > 0 && (
            <Pressable onPress={() => setSearch('')} hitSlop={8}>
              <Ionicons name="close-circle" size={17} color={Colors.textMuted} />
            </Pressable>
          )}
        </View>
      )}

      <View style={styles.underlineBar}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.underlineRow}
        >
          {TABS.map((t) => {
            const active = tab === t.key;
            return (
              <Pressable
                key={t.key}
                style={styles.uTab}
                onPress={() => setTab(t.key)}
              >
                <Text style={[styles.uTabText, active && styles.uTabTextActive]}>
                  {t.label}
                </Text>
                {active && <View style={styles.uIndicator} />}
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <View style={styles.filterBarRow}>
        <Pressable
          style={[
            styles.locationFilterBtn,
            selectedCity !== 'All Cities' && styles.locationFilterBtnActive,
          ]}
          onPress={() => setCityFilterOpen(true)}
        >
          <Ionicons
            name="options-outline"
            size={14}
            color={selectedCity !== 'All Cities' ? Colors.black : Colors.primary}
          />
          <Text
            style={[
              styles.locationFilterText,
              selectedCity !== 'All Cities' && styles.locationFilterTextActive,
            ]}
            numberOfLines={1}
          >
            Filter: {selectedCity}
          </Text>
          <Ionicons
            name="chevron-down"
            size={14}
            color={selectedCity !== 'All Cities' ? Colors.black : Colors.textSecondary}
          />
        </Pressable>

        {user && (
          <View style={styles.scopePills}>
            <Pressable
              style={[
                styles.scopeChip,
                feedScope === 'all' && styles.scopeChipActive,
              ]}
              onPress={() => setFeedScope('all')}
            >
              <Text
                style={[
                  styles.scopeChipText,
                  feedScope === 'all' && styles.scopeChipTextActive,
                ]}
              >
                All Users
              </Text>
            </Pressable>
            <Pressable
              style={[
                styles.scopeChip,
                feedScope === 'following' && styles.scopeChipActive,
              ]}
              onPress={() => setFeedScope('following')}
            >
              <Text
                style={[
                  styles.scopeChipText,
                  feedScope === 'following' && styles.scopeChipTextActive,
                ]}
              >
                Following ({followingIds.length})
              </Text>
            </Pressable>
          </View>
        )}
      </View>

      {tab === 'jams' && (
        <View style={styles.subFilterWrap}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.subFilterRow}
          >
            {JAM_TYPES.map((jt) => (
              <Pressable
                key={jt}
                style={[styles.chip, jamFilter === jt && styles.chipActive]}
                onPress={() => setJamFilter(jt)}
              >
                <Text
                  style={[styles.chipText, jamFilter === jt && styles.chipTextActive]}
                >
                  {jt}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      )}

      {tab === 'artists' && (
        <View style={styles.subFilterWrap}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.subFilterRow}
          >
            {ARTIST_CATEGORIES.map((cat) => (
              <Pressable
                key={cat}
                style={[styles.chip, artistCategory === cat && styles.chipActive]}
                onPress={() => setArtistCategory(cat)}
              >
                <Text
                  style={[
                    styles.chipText,
                    artistCategory === cat && styles.chipTextActive,
                  ]}
                >
                  {cat}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      )}

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      ) : tab === 'foryou' ? (
        <ScrollView
          contentContainerStyle={styles.forYouContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadAll(true)}
              tintColor={Colors.primary}
            />
          }
        >
          <SetupBanner />

          <Text style={styles.missionText}>
            Street cypher to main stage — pick what you want to do
          </Text>

          <View style={styles.quickGrid}>
            {quickActions.map((qa) => (
              <Pressable
                key={qa.title}
                style={({ pressed }) => [
                  styles.quickTile,
                  pressed && { opacity: 0.85 },
                ]}
                onPress={qa.onPress}
              >
                <Image source={{ uri: qa.img }} style={styles.quickImg} />
                <View style={styles.quickMeta}>
                  <Text style={styles.quickTitle} numberOfLines={1}>
                    {qa.title}
                  </Text>
                  <Text style={styles.quickSub} numberOfLines={1}>
                    {qa.sub}
                  </Text>
                </View>
              </Pressable>
            ))}
          </View>

          <Pressable
            style={styles.riseStrip}
            onPress={() => router.push('/(tabs)/studio')}
          >
            <View style={styles.riseTop}>
              <Text style={styles.riseKicker}>APNA TIME AAYEGA • YOUR RISE</Text>
              <Text style={styles.riseStage}>{journey.completedCount}/4</Text>
            </View>
            <View style={styles.riseSteps}>
              {[
                { label: 'Drop', done: journey.streetDone },
                { label: 'Co-Sign', done: journey.coSignedDone },
                { label: 'Crew', done: journey.crewStudioDone },
                { label: 'Stage', done: journey.mainStageDone },
              ].map((s, idx) => (
                <View key={s.label} style={styles.riseStepItem}>
                  <View
                    style={[
                      styles.risePill,
                      s.done && { backgroundColor: Colors.primary },
                    ]}
                  >
                    <Text
                      style={[
                        styles.risePillText,
                        s.done && { color: Colors.black },
                      ]}
                    >
                      {idx + 1}. {s.label}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          </Pressable>

          <View style={[styles.sectionHeader, { marginTop: 20 }]}>
            <Text style={styles.sectionTitle}>Explore by Vibe</Text>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.vibeRow}
          >
            {VIBE_CARDS.map((v) => (
              <Pressable
                key={v.key}
                style={[styles.vibeCard, { backgroundColor: v.color }]}
                onPress={() => {
                  setJamFilter(v.key);
                  setTab('jams');
                }}
              >
                <Text style={styles.vibeTitle}>{v.title}</Text>
                <Image source={{ uri: v.image }} style={styles.vibeArt} />
              </Pressable>
            ))}
          </ScrollView>

          <View style={[styles.sectionHeader, { marginTop: 22 }]}>
            <Text style={styles.sectionTitle}>Open Jams & Beatbox</Text>
            <Pressable onPress={() => setTab('jams')}>
              <Text style={styles.seeAll}>See All</Text>
            </Pressable>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.horizList}
          >
            {jams.slice(0, 5).map((jam) => (
              <Pressable
                key={jam.id}
                style={styles.miniJamCard}
                onPress={() => router.push(`/jam/${jam.id}`)}
              >
                <Image
                  source={{ uri: getJamCover(jam.jam_type, jam.cover_url, jam.id) }}
                  style={styles.miniJamArt}
                />
                <View style={styles.miniJamBody}>
                  <View style={styles.liveTag}>
                    <View style={styles.voltDot} />
                    <Text style={styles.liveTagText}>
                      {jam.jam_type} • {jam.city}
                    </Text>
                  </View>
                  <Text style={styles.miniTitle} numberOfLines={1}>
                    {jam.title}
                  </Text>
                  <Text style={styles.miniMeta} numberOfLines={1}>
                    {jam.date_time}
                  </Text>
                  <SpotDots filled={jam.spots_filled} max={jam.max_spots} />
                </View>
              </Pressable>
            ))}
          </ScrollView>

          <View style={[styles.sectionHeader, { marginTop: 22 }]}>
            <Text style={styles.sectionTitle}>
              {feedScope === 'following' ? 'Following Artists' : 'Artists on ApnaStage'}
            </Text>
            <Pressable onPress={() => setTab('artists')}>
              <Text style={styles.seeAll}>See All</Text>
            </Pressable>
          </View>
          {visibleArtists.length === 0 ? (
            <View style={styles.emptyFeedBox}>
              <Text style={styles.emptyFeedText}>
                {feedScope === 'following'
                  ? 'You are not following anyone yet. Switch to "All Users" to discover & follow real artists.'
                  : 'No real artist profiles found for this filter yet.'}
              </Text>
              {feedScope === 'following' && (
                <Pressable
                  style={styles.emptyFeedBtn}
                  onPress={() => setFeedScope('all')}
                >
                  <Text style={styles.emptyFeedBtnText}>Discover App Artists</Text>
                </Pressable>
              )}
            </View>
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.artistCircleRow}
            >
              {visibleArtists.slice(0, 12).map((a) => (
                <Pressable
                  key={a.id}
                  style={styles.artistCircleItem}
                  onPress={() => router.push(`/artist/${a.id}`)}
                >
                  <Image
                    source={{
                      uri: getArtistElementImage(
                        a.category,
                        a.avatar_url || a.cover_url,
                        a.id
                      ),
                    }}
                    style={styles.artistCircleImg}
                  />
                  <View style={styles.verifiedRow}>
                    <Text style={styles.artistCircleName} numberOfLines={1}>
                      {a.stage_name}
                    </Text>
                    <Ionicons name="checkmark-circle" size={12} color={Colors.primary} />
                  </View>
                  <Text style={styles.artistCircleRole} numberOfLines={1}>
                    {a.user_id && followingIds.includes(a.user_id)
                      ? 'Following'
                      : a.category}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          )}

          <View style={[styles.sectionHeader, { marginTop: 22 }]}>
            <Text style={styles.sectionTitle}>Raw Drops (Tap to Play)</Text>
            <Pressable onPress={() => setTab('drops')}>
              <Text style={styles.seeAll}>See All</Text>
            </Pressable>
          </View>
          <View>
            {visibleDrops.length === 0 ? (
              <Text style={styles.emptyFeedText}>
                {feedScope === 'following'
                  ? 'No drops from artists you follow yet.'
                  : 'No raw drops posted for this filter yet.'}
              </Text>
            ) : (
              visibleDrops.slice(0, 5).map(renderDropRow)
            )}
          </View>
        </ScrollView>
      ) : (
        <FlatList
          data={
            tab === 'jams'
              ? (jams as unknown[])
              : tab === 'drops'
              ? (visibleDrops as unknown[])
              : tab === 'artists'
              ? (visibleArtists as unknown[])
              : (crews as unknown[])
          }
          keyExtractor={(_, idx) => `${tab}-${idx}`}
          contentContainerStyle={styles.listContent}
          ListHeaderComponent={
            <>
              <SetupBanner />
              {tab === 'drops' && (
                <Pressable
                  style={styles.bannerAction}
                  onPress={() => (user ? setPostDropOpen(true) : requireLogin())}
                >
                  <Ionicons name="mic-outline" size={18} color={Colors.black} />
                  <Text style={styles.bannerActionText}>
                    Post Your Raw Track / Beatbox
                  </Text>
                </Pressable>
              )}
              {tab === 'crews' && (
                <Pressable
                  style={styles.bannerAction}
                  onPress={() => (user ? setCreateCrewOpen(true) : requireLogin())}
                >
                  <Ionicons name="people-outline" size={18} color={Colors.black} />
                  <Text style={styles.bannerActionText}>
                    Start a New Crew / Squad
                  </Text>
                </Pressable>
              )}
            </>
          }
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadAll(true)}
              tintColor={Colors.primary}
            />
          }
          renderItem={({ item }) => {
            if (tab === 'jams') return renderJamCard(item as Jam);
            if (tab === 'drops') return renderDropRow(item as RawDrop);
            if (tab === 'artists') {
              const artist = item as Artist;
              return (
                <ArtistCard
                  artist={artist}
                  onPress={() => router.push(`/artist/${artist.id}`)}
                />
              );
            }
            const crew = item as Crew;
            const inCrew = myCrewIds.includes(crew.id);
            return (
              <View style={styles.card}>
                <Image
                  source={{ uri: getCrewCover(crew.cover_url, crew.id) }}
                  style={styles.cardImage}
                />
                <View style={styles.cardBody}>
                  <View style={styles.tagRow}>
                    <View style={styles.liveTag}>
                      <Text style={styles.liveTagText}>{crew.vibe}</Text>
                    </View>
                    <Text style={styles.feeLabel}>{crew.city}</Text>
                  </View>
                  <Text style={styles.cardTitle}>{crew.name}</Text>
                  <Text style={styles.cardSub}>Led by {crew.leader_name}</Text>
                  <Text style={styles.infoText}>{crew.bio}</Text>
                  <Pressable
                    style={[
                      styles.joinBtn,
                      inCrew && styles.joinedBtn,
                      { marginTop: 10 },
                    ]}
                    onPress={() => handleToggleCrew(crew)}
                  >
                    <Text
                      style={[styles.joinBtnText, inCrew && styles.joinedBtnText]}
                    >
                      {inCrew ? 'In This Crew' : 'Join Crew'}
                    </Text>
                  </Pressable>
                </View>
              </View>
            );
          }}
        />
      )}

      {user && (
        <>
          <HostJamModal
            visible={hostJamOpen}
            defaultCity={profile?.city ?? 'Bengaluru'}
            onClose={() => setHostJamOpen(false)}
            onSubmit={async (values) => {
              await createJam({
                hostId: user.id,
                hostName: profile?.full_name ?? 'Artist',
                ...values,
              });
              setHostJamOpen(false);
              await loadAll(false);
              await refreshProfile();
            }}
          />
          <PostDropModal
            visible={postDropOpen}
            userId={user.id}
            defaultCity={profile?.city ?? 'Bengaluru'}
            onClose={() => setPostDropOpen(false)}
            onSubmit={async (values) => {
              await createRawDrop({
                artistId: myArtist?.id ?? null,
                userId: user.id,
                artistName: myArtist?.stage_name ?? profile?.full_name ?? 'Artist',
                ...values,
              });
              setPostDropOpen(false);
              await loadAll(false);
              await refreshProfile();
            }}
          />
          <CreateCrewModal
            visible={createCrewOpen}
            defaultCity={profile?.city ?? 'Bengaluru'}
            onClose={() => setCreateCrewOpen(false)}
            onSubmit={async (values) => {
              await createCrew({
                ...values,
                leaderId: user.id,
                leaderName: profile?.full_name ?? 'Crew Lead',
              });
              setCreateCrewOpen(false);
              await loadAll(false);
              await refreshProfile();
            }}
          />
        </>
      )}

      <Modal visible={Boolean(commentDrop)} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.commentSheet}>
            <View style={styles.commentHead}>
              <Text style={styles.commentTitle} numberOfLines={1}>
                {`Props on "${commentDrop?.title ?? ''}"`}
              </Text>
              <Pressable onPress={() => setCommentDrop(null)} hitSlop={10}>
                <Ionicons name="close" size={24} color={Colors.textBright} />
              </Pressable>
            </View>
            <ScrollView style={{ maxHeight: 280 }}>
              {comments.length === 0 ? (
                <Text style={styles.emptyComment}>
                  Be the first to drop respect or ask for a collab!
                </Text>
              ) : (
                comments.map((c) => (
                  <View key={c.id} style={styles.commentItem}>
                    <Text style={styles.commentAuthor}>
                      {c.author_name} ({c.author_role})
                    </Text>
                    <Text style={styles.commentBody}>{c.body}</Text>
                  </View>
                ))
              )}
            </ScrollView>
            <View style={styles.commentComposer}>
              <TextInput
                style={styles.commentInput}
                placeholder="Write props or collab note..."
                placeholderTextColor={Colors.textMuted}
                value={commentText}
                onChangeText={setCommentText}
              />
              <Pressable style={styles.commentSend} onPress={handleSendComment}>
                <Ionicons name="send" size={16} color={Colors.black} />
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
      <CityFilterModal
        visible={cityFilterOpen}
        selectedCity={selectedCity}
        extraCities={extraCityNames}
        onSelect={setSelectedCity}
        onClose={() => setCityFilterOpen(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  topBar: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandLogo: {
    width: 42,
    height: 42,
  },
  brandTitle: { color: Colors.textBright, fontSize: 22, fontWeight: '900', letterSpacing: -0.3 },
  topActions: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  iconBtn: { padding: 4, position: 'relative' },
  msgDot: {
    position: 'absolute',
    right: 2,
    top: 2,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.primary,
  },
  hostMiniBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: Colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  hostMiniText: { color: Colors.black, fontSize: 12, fontWeight: '900' },
  signInBtn: {
    backgroundColor: Colors.surfaceElevated,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 999,
  },
  signInText: { color: Colors.textBright, fontSize: 11, fontWeight: '700' },
  searchWrap: {
    marginHorizontal: 16,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.surfaceElevated,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  searchInput: { flex: 1, color: Colors.textBright, fontSize: 14, padding: 0 },
  underlineBar: { borderBottomWidth: 1, borderBottomColor: Colors.borderSubtle },
  underlineRow: { paddingHorizontal: 16, gap: 22 },
  uTab: { paddingVertical: 10, alignItems: 'center' },
  uTabText: { color: Colors.textMuted, fontSize: 14, fontWeight: '700' },
  uTabTextActive: { color: Colors.primary, fontWeight: '800' },
  uIndicator: {
    height: 2.5,
    width: '100%',
    backgroundColor: Colors.primary,
    borderRadius: 99,
    marginTop: 6,
  },
  filterBarRow: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  locationFilterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.surfaceElevated,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: Colors.border,
    flexShrink: 1,
  },
  locationFilterBtnActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  locationFilterText: {
    color: Colors.textBright,
    fontSize: 12,
    fontWeight: '800',
    flexShrink: 1,
  },
  locationFilterTextActive: { color: Colors.black },
  scopePills: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderRadius: 999,
    padding: 3,
    gap: 3,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
  },
  scopeChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  scopeChipActive: { backgroundColor: Colors.primary },
  scopeChipText: { color: Colors.textSecondary, fontSize: 11, fontWeight: '700' },
  scopeChipTextActive: { color: Colors.black, fontWeight: '900' },
  emptyFeedBox: {
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 16,
    alignItems: 'center',
    gap: 10,
  },
  emptyFeedText: {
    color: Colors.textMuted,
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
  },
  emptyFeedBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  emptyFeedBtnText: { color: Colors.black, fontSize: 12, fontWeight: '900' },
  subFilterWrap: { marginBottom: 6 },
  subFilterRow: { paddingHorizontal: 16, gap: 8 },
  chip: {
    backgroundColor: Colors.surfaceElevated,
    paddingHorizontal: 13,
    paddingVertical: 6,
    borderRadius: 999,
  },
  chipActive: { backgroundColor: Colors.primary },
  chipText: { color: Colors.textSecondary, fontSize: 12, fontWeight: '700' },
  chipTextActive: { color: Colors.black, fontWeight: '800' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  forYouContent: { padding: 16, paddingBottom: 100 },
  listContent: { padding: 16, paddingBottom: 100 },
  missionText: {
    color: Colors.textSecondary,
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 10,
  },
  quickGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 8,
  },
  quickTile: {
    width: '48.6%',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceTile,
    borderRadius: 10,
    overflow: 'hidden',
    gap: 9,
    paddingRight: 8,
  },
  quickImg: { width: 52, height: 52, backgroundColor: Colors.surfaceElevated },
  quickMeta: { flex: 1, minWidth: 0 },
  quickTitle: { color: Colors.textBright, fontSize: 12, fontWeight: '800' },
  quickSub: { color: Colors.textMuted, fontSize: 10, marginTop: 1 },
  riseStrip: {
    marginTop: 14,
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 12,
    gap: 10,
  },
  riseTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  riseKicker: { color: Colors.primary, fontSize: 10, fontWeight: '900', letterSpacing: 0.8 },
  riseStage: { color: Colors.volt, fontSize: 12, fontWeight: '900' },
  riseSteps: { flexDirection: 'row', gap: 6 },
  riseStepItem: { flex: 1 },
  risePill: {
    backgroundColor: Colors.surfaceElevated,
    borderRadius: 999,
    paddingVertical: 6,
    alignItems: 'center',
  },
  risePillText: { color: Colors.textSecondary, fontSize: 10, fontWeight: '800' },
  vibeRow: { gap: 10, paddingRight: 8 },
  vibeCard: {
    width: 138,
    height: 82,
    borderRadius: 12,
    padding: 12,
    overflow: 'hidden',
    justifyContent: 'flex-start',
  },
  vibeTitle: { color: Colors.white, fontSize: 15, fontWeight: '900' },
  vibeArt: {
    width: 58,
    height: 58,
    borderRadius: 8,
    position: 'absolute',
    right: -8,
    bottom: -6,
    transform: [{ rotate: '18deg' }],
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionTitle: { color: Colors.textBright, fontSize: 18, fontWeight: '900' },
  seeAll: { color: Colors.textMuted, fontSize: 12, fontWeight: '800' },
  horizList: { gap: 12, paddingRight: 8 },
  miniJamCard: {
    width: 220,
    backgroundColor: Colors.surface,
    borderRadius: 14,
    overflow: 'hidden',
  },
  miniJamArt: { width: '100%', height: 124, backgroundColor: Colors.surfaceElevated },
  miniJamBody: { padding: 11, gap: 5 },
  liveTag: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  voltDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: Colors.volt },
  liveTagText: { color: Colors.primary, fontSize: 10, fontWeight: '900', letterSpacing: 0.4 },
  miniTitle: { color: Colors.textBright, fontSize: 14, fontWeight: '800' },
  miniMeta: { color: Colors.textMuted, fontSize: 11, marginBottom: 4 },
  artistCircleRow: { gap: 16, paddingRight: 8 },
  artistCircleItem: { width: 86, alignItems: 'center', gap: 5 },
  artistCircleImg: {
    width: 78,
    height: 78,
    borderRadius: 39,
    backgroundColor: Colors.surfaceElevated,
  },
  verifiedRow: { flexDirection: 'row', alignItems: 'center', gap: 3, maxWidth: 86 },
  artistCircleName: {
    color: Colors.textBright,
    fontSize: 12,
    fontWeight: '800',
    flexShrink: 1,
  },
  artistCircleRole: { color: Colors.textMuted, fontSize: 10, textAlign: 'center' },
  dropRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 6,
    marginBottom: 4,
  },
  dropRowActive: { backgroundColor: Colors.surface },
  dropThumb: { width: 52, height: 52, borderRadius: 8, backgroundColor: Colors.surfaceElevated },
  dropMid: { flex: 1, minWidth: 0, gap: 2 },
  dropTitle: { color: Colors.textBright, fontSize: 14, fontWeight: '800' },
  dropMeta: { color: Colors.textMuted, fontSize: 11 },
  hypePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.surfaceElevated,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 999,
  },
  hypePillActive: { backgroundColor: Colors.primary },
  hypeCount: { color: Colors.textSecondary, fontSize: 11, fontWeight: '800' },
  moreBtn: { padding: 6 },
  bannerAction: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.primary,
    borderRadius: 999,
    paddingVertical: 12,
    marginBottom: 16,
  },
  bannerActionText: { color: Colors.black, fontSize: 14, fontWeight: '900' },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 14,
  },
  cardImage: { width: '100%', height: 152, backgroundColor: Colors.surfaceElevated },
  cardBody: { padding: 14, gap: 6 },
  tagRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  feeLabel: { color: Colors.textSecondary, fontSize: 12, fontWeight: '800' },
  cardTitle: { color: Colors.textBright, fontSize: 17, fontWeight: '900', marginTop: 2 },
  cardSub: { color: Colors.textSecondary, fontSize: 12 },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  infoText: { color: Colors.textSecondary, fontSize: 12, flex: 1, minWidth: 0 },
  needText: { color: Colors.primary, fontSize: 12, fontWeight: '700', flex: 1, minWidth: 0 },
  jamFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 8,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.borderSubtle,
  },
  joinBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 999,
    alignItems: 'center',
  },
  joinedBtn: { backgroundColor: Colors.surfaceTile },
  joinBtnText: { color: Colors.black, fontSize: 13, fontWeight: '900' },
  joinedBtnText: { color: Colors.volt },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(9,9,11,0.85)', justifyContent: 'flex-end' },
  commentSheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 18,
    gap: 12,
  },
  commentHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  commentTitle: { color: Colors.textBright, fontSize: 16, fontWeight: '800', flex: 1, minWidth: 0 },
  emptyComment: { color: Colors.textMuted, fontSize: 13, paddingVertical: 18, textAlign: 'center' },
  commentItem: {
    backgroundColor: Colors.surfaceElevated,
    borderRadius: 12,
    padding: 10,
    marginBottom: 8,
  },
  commentAuthor: { color: Colors.primary, fontSize: 11, fontWeight: '800' },
  commentBody: { color: Colors.textBright, fontSize: 13, marginTop: 3 },
  commentComposer: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  commentInput: {
    flex: 1,
    backgroundColor: Colors.surfaceElevated,
    borderRadius: 12,
    paddingHorizontal: 13,
    paddingVertical: 10,
    color: Colors.textBright,
  },
  commentSend: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
