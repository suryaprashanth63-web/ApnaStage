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
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { CityFilterModal } from '@/components/CityFilterModal';
import { HostChanceModal } from '@/components/HostChanceModal';
import { HostJamModal } from '@/components/HostJamModal';
import { SetupBanner } from '@/components/SetupBanner';
import { useAuth } from '@/context/AuthContext';
import {
  applyToStageChance,
  createJam,
  createStageChance,
  fetchMyApplications,
  fetchStageChances,
  fetchVenues,
} from '@/services/stageService';
import { CHANCE_TYPES, Colors, formatINR } from '@/theme/colors';
import { getChanceCover, getVenueCover } from '@/theme/media';
import { ChanceType, StageChance, Venue } from '@/types/database';

export default function StagesAndSpotsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, profile, myArtist, exitGuestMode, refreshProfile } = useAuth();

  const [mode, setMode] = useState<'chances' | 'venues'>('chances');
  const [selectedCity, setSelectedCity] = useState<string>('All Cities');
  const [cityFilterOpen, setCityFilterOpen] = useState(false);
  const [chanceFilter, setChanceFilter] = useState<string>('All');
  const [chances, setChances] = useState<StageChance[]>([]);
  const [venues, setVenues] = useState<Venue[]>([]);
  const [appliedChanceIds, setAppliedChanceIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [hostOpen, setHostOpen] = useState(false);
  const [pitchTarget, setPitchTarget] = useState<StageChance | null>(null);
  const [pitchNote, setPitchNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [venueJamTarget, setVenueJamTarget] = useState<Venue | null>(null);

  const loadData = useCallback(
    async (isRefresh = false) => {
      try {
        if (isRefresh) setRefreshing(true);
        else setLoading(true);
        const [cList, vList] = await Promise.all([
          fetchStageChances(chanceFilter),
          fetchVenues(),
        ]);

        const cityMatch = (city: string) =>
          selectedCity === 'All Cities' ||
          city.toLowerCase() === selectedCity.toLowerCase();

        setChances(cList.filter((c) => cityMatch(c.city)));
        setVenues(vList.filter((v) => cityMatch(v.city)));

        if (user) {
          const apps = await fetchMyApplications(user.id);
          setAppliedChanceIds(apps.map((a) => a.chance_id));
        } else {
          setAppliedChanceIds([]);
        }
      } catch (err) {
        console.warn('Failed to load stages/venues:', err);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [chanceFilter, selectedCity, user]
  );

  useFocusEffect(
    useCallback(() => {
      loadData(false);
    }, [loadData])
  );

  const handleOpenPitch = (chance: StageChance) => {
    if (!user || !profile) {
      Alert.alert('Sign in required', 'Sign in to pitch for stage & studio slots.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Sign In', onPress: exitGuestMode },
      ]);
      return;
    }
    setPitchTarget(chance);
    setPitchNote('');
  };

  const handleSubmitPitch = async () => {
    if (!pitchTarget || !user || !profile) return;
    if (!pitchNote.trim()) {
      Alert.alert(
        'Add a quick pitch',
        'Tell the host why you belong on this stage or studio!'
      );
      return;
    }
    try {
      setSubmitting(true);
      await applyToStageChance({
        chance: pitchTarget,
        applicantUserId: user.id,
        applicantName: myArtist?.stage_name ?? profile.full_name,
        artistId: myArtist?.id ?? null,
        pitchNote: pitchNote.trim(),
      });
      setPitchTarget(null);
      await loadData(false);
      await refreshProfile();
      Alert.alert('Pitch Sent!', 'Track your application inside Activity → Pitches.');
    } catch (err: unknown) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Could not apply.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleHostChance = async (values: {
    title: string;
    chanceType: ChanceType;
    city: string;
    venueName: string;
    eventDate: string;
    rewardText: string;
    isPaid: boolean;
    slotsTotal: number;
    description: string;
  }) => {
    if (!user || !profile) return;
    await createStageChance({
      hostId: user.id,
      hostName: profile.full_name,
      ...values,
    });
    setHostOpen(false);
    await loadData(false);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Stages & Jam Spots</Text>
        <Pressable
          style={styles.postBtn}
          onPress={() => {
            if (!user) {
              Alert.alert('Sign in required', 'Sign in to post a stage or studio chance.');
              return;
            }
            setHostOpen(true);
          }}
        >
          <Ionicons name="add" size={16} color={Colors.black} />
          <Text style={styles.postBtnText}>Post Chance</Text>
        </Pressable>
      </View>

      <View style={styles.underlineBar}>
        <Pressable style={styles.uTab} onPress={() => setMode('chances')}>
          <Text
            style={[styles.uTabText, mode === 'chances' && styles.uTabTextActive]}
          >
            Battles, Mics & Stages
          </Text>
          {mode === 'chances' && <View style={styles.uIndicator} />}
        </Pressable>
        <Pressable style={styles.uTab} onPress={() => setMode('venues')}>
          <Text
            style={[styles.uTabText, mode === 'venues' && styles.uTabTextActive]}
          >
            Jam Pads & Studios
          </Text>
          {mode === 'venues' && <View style={styles.uIndicator} />}
        </Pressable>
      </View>

      <View style={styles.filterBar}>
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
          >
            {selectedCity}
          </Text>
          <Ionicons
            name="chevron-down"
            size={14}
            color={selectedCity !== 'All Cities' ? Colors.black : Colors.textSecondary}
          />
        </Pressable>
      </View>

      {mode === 'chances' && (
        <View style={styles.filterWrap}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterRow}
          >
            {CHANCE_TYPES.map((t) => (
              <Pressable
                key={t}
                style={[styles.chip, chanceFilter === t && styles.chipActive]}
                onPress={() => setChanceFilter(t)}
              >
                <Text
                  style={[styles.chipText, chanceFilter === t && styles.chipTextActive]}
                >
                  {t}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      )}

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Colors.bieber} />
        </View>
      ) : (
        <FlatList
          data={mode === 'chances' ? (chances as unknown[]) : (venues as unknown[])}
          keyExtractor={(_, idx) => `${mode}-${idx}`}
          contentContainerStyle={styles.list}
          ListHeaderComponent={<SetupBanner />}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadData(true)}
              tintColor={Colors.bieber}
            />
          }
          renderItem={({ item }) => {
            if (mode === 'chances') {
              const ch = item as StageChance;
              const applied = appliedChanceIds.includes(ch.id);
              return (
                <View style={styles.card}>
                  <Image
                    source={{ uri: getChanceCover(ch.chance_type, ch.cover_url, ch.id) }}
                    style={styles.cardImg}
                  />
                  <View style={styles.cardBody}>
                    <View style={styles.tagRow}>
                      <View style={styles.typePill}>
                        <Text style={styles.typePillText}>{ch.chance_type}</Text>
                      </View>
                      <Text
                        style={[
                          styles.paidLabel,
                          ch.is_paid && { color: Colors.success },
                        ]}
                      >
                        {ch.is_paid ? 'PAID GIG' : 'FREE ENTRY'}
                      </Text>
                    </View>

                    <Text style={styles.cardTitle}>{ch.title}</Text>
                    <Text style={styles.cardSub}>
                      {ch.host_name}  •  {ch.slots_total} artist slots
                    </Text>

                    <View style={styles.infoRow}>
                      <Ionicons name="location-outline" size={14} color={Colors.mauve} />
                      <Text style={styles.infoText} numberOfLines={1}>
                        {ch.venue_name}, {ch.city}
                      </Text>
                    </View>
                    <View style={styles.infoRow}>
                      <Ionicons name="calendar-outline" size={14} color={Colors.mauve} />
                      <Text style={styles.infoText}>{ch.event_date}</Text>
                    </View>
                    <View style={styles.infoRow}>
                      <Ionicons name="trophy-outline" size={14} color={Colors.bieber} />
                      <Text style={styles.rewardLine} numberOfLines={1}>
                        {ch.reward_text}
                      </Text>
                    </View>
                    {!!ch.description && (
                      <Text style={styles.desc}>{ch.description}</Text>
                    )}

                    <Pressable
                      style={[styles.pitchBtn, applied && styles.appliedBtn]}
                      disabled={applied}
                      onPress={() => handleOpenPitch(ch)}
                    >
                      <Text
                        style={[
                          styles.pitchBtnText,
                          applied && { color: Colors.mauve },
                        ]}
                      >
                        {applied ? 'Pitch Submitted' : 'Pitch for This Stage'}
                      </Text>
                    </Pressable>
                  </View>
                </View>
              );
            }

            const v = item as Venue;
            return (
              <View style={styles.card}>
                <Image
                  source={{ uri: getVenueCover(v.venue_type, v.image_url, v.id) }}
                  style={styles.cardImg}
                />
                <View style={styles.cardBody}>
                  <View style={styles.tagRow}>
                    <View style={styles.typePill}>
                      <Text style={styles.typePillText}>{v.venue_type}</Text>
                    </View>
                    <Text style={styles.priceBadge}>
                      {v.price_per_hour === 0
                        ? 'FREE SPOT'
                        : `${formatINR(v.price_per_hour)}/hr`}
                    </Text>
                  </View>

                  <Text style={styles.cardTitle}>{v.name}</Text>
                  <View style={styles.infoRow}>
                    <Ionicons name="location-outline" size={14} color={Colors.mauve} />
                    <Text style={styles.infoText}>
                      {v.neighborhood}, {v.city}
                    </Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Ionicons name="time-outline" size={14} color={Colors.mauve} />
                    <Text style={styles.infoText}>{v.timing_label}</Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Ionicons
                      name="hardware-chip-outline"
                      size={14}
                      color={Colors.bieber}
                    />
                    <Text style={styles.infoText}>{v.gear_highlights}</Text>
                  </View>

                  <Pressable
                    style={styles.pitchBtn}
                    onPress={() => {
                      if (!user) {
                        Alert.alert(
                          'Sign in required',
                          'Sign in to host an Open Jam at this venue.'
                        );
                        return;
                      }
                      setVenueJamTarget(v);
                    }}
                  >
                    <Text style={styles.pitchBtnText}>Host a Jam at This Spot</Text>
                  </Pressable>
                </View>
              </View>
            );
          }}
        />
      )}

      {user && (
        <>
          <HostChanceModal
            visible={hostOpen}
            defaultCity={profile?.city ?? 'Bengaluru'}
            onClose={() => setHostOpen(false)}
            onSubmit={handleHostChance}
          />
          <HostJamModal
            visible={Boolean(venueJamTarget)}
            defaultCity={venueJamTarget?.city ?? profile?.city ?? 'Bengaluru'}
            initialVenue={venueJamTarget?.name}
            initialNeighborhood={venueJamTarget?.neighborhood}
            onClose={() => setVenueJamTarget(null)}
            onSubmit={async (values) => {
              const jam = await createJam({
                hostId: user.id,
                hostName: profile?.full_name ?? 'Host',
                ...values,
              });
              setVenueJamTarget(null);
              await refreshProfile();
              router.push(`/jam/${jam.id}`);
            }}
          />
        </>
      )}

      <Modal visible={Boolean(pitchTarget)} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.pitchSheet,
              { paddingBottom: Math.max(insets.bottom, 20) + 12 },
            ]}
          >
            <Text style={styles.pitchTitle}>Pitch for {pitchTarget?.title}</Text>
            <Text style={styles.pitchSub}>
              Share your style, beatbox/rap vibe, or why you belong on this lineup.
            </Text>
            <TextInput
              style={styles.pitchInput}
              multiline
              placeholder="e.g. Beatboxer & looper from Indiranagar — ready with a 90s showcase set..."
              placeholderTextColor={Colors.textMuted}
              value={pitchNote}
              onChangeText={setPitchNote}
            />
            <View style={styles.pitchActions}>
              <Pressable
                style={styles.cancelBtn}
                onPress={() => setPitchTarget(null)}
              >
                <Text style={styles.cancelText}>Cancel</Text>
              </Pressable>
              <Pressable
                style={styles.sendPitchBtn}
                onPress={handleSubmitPitch}
                disabled={submitting}
              >
                {submitting ? (
                  <ActivityIndicator color={Colors.black} />
                ) : (
                  <Text style={styles.sendPitchText}>Send Pitch</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
      <CityFilterModal
        visible={cityFilterOpen}
        selectedCity={selectedCity}
        onSelect={setSelectedCity}
        onClose={() => setCityFilterOpen(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  header: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 6,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: { color: Colors.textBright, fontSize: 20, fontWeight: '900' },
  postBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  postBtnText: { color: Colors.black, fontSize: 12, fontWeight: '900' },
  underlineBar: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    gap: 24,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderSubtle,
  },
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
  filterBar: { paddingHorizontal: 16, paddingVertical: 10, alignItems: 'flex-start' },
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
  },
  locationFilterBtnActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  locationFilterText: { color: Colors.textBright, fontSize: 12, fontWeight: '800' },
  locationFilterTextActive: { color: Colors.black },
  filterWrap: { marginBottom: 6 },
  filterRow: { paddingHorizontal: 16, gap: 8 },
  chip: {
    backgroundColor: Colors.surfaceElevated,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  chipActive: { backgroundColor: Colors.primary },
  chipText: { color: Colors.textSecondary, fontSize: 12, fontWeight: '700' },
  chipTextActive: { color: Colors.black, fontWeight: '800' },
  list: { padding: 16, paddingBottom: 100 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 14,
  },
  cardImg: { width: '100%', height: 152, backgroundColor: Colors.surfaceElevated },
  cardBody: { padding: 14, gap: 6 },
  tagRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  typePill: {
    backgroundColor: Colors.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  typePillText: { color: Colors.primary, fontSize: 10, fontWeight: '900' },
  paidLabel: { color: Colors.textSecondary, fontSize: 11, fontWeight: '800' },
  priceBadge: { color: Colors.textBright, fontSize: 13, fontWeight: '900' },
  cardTitle: { color: Colors.textBright, fontSize: 17, fontWeight: '900', marginTop: 2 },
  cardSub: { color: Colors.textSecondary, fontSize: 12 },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  infoText: { color: Colors.textSecondary, fontSize: 12, flex: 1, minWidth: 0 },
  rewardLine: { color: Colors.primary, fontSize: 12, fontWeight: '800', flex: 1, minWidth: 0 },
  desc: { color: Colors.textMuted, fontSize: 13, lineHeight: 18, marginTop: 4 },
  pitchBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 999,
    paddingVertical: 11,
    alignItems: 'center',
    marginTop: 10,
  },
  appliedBtn: {
    backgroundColor: Colors.surfaceTile,
  },
  pitchBtnText: { color: Colors.black, fontSize: 14, fontWeight: '900' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(7,6,9,0.82)', justifyContent: 'flex-end' },
  pitchSheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    borderTopWidth: 1,
    borderColor: Colors.graphite,
    gap: 10,
  },
  pitchTitle: { color: Colors.ghost, fontSize: 18, fontWeight: '900' },
  pitchSub: { color: Colors.mauve, fontSize: 13 },
  pitchInput: {
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.graphite,
    borderRadius: 12,
    padding: 13,
    minHeight: 96,
    color: Colors.ghost,
    textAlignVertical: 'top',
  },
  pitchActions: { flexDirection: 'row', gap: 10, marginTop: 6 },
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
  sendPitchBtn: {
    flex: 2,
    backgroundColor: Colors.bieber,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  sendPitchText: { color: Colors.black, fontWeight: '900' },
});
