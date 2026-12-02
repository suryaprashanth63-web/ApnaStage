import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SetupBanner } from '@/components/SetupBanner';
import { StatusBadge } from '@/components/StatusBadge';
import { useAuth } from '@/context/AuthContext';
import {
  fetchJams,
  fetchMyApplications,
  fetchMyBookings,
  fetchMyJoinedJamIds,
} from '@/services/stageService';
import { Colors, formatINR } from '@/theme/colors';
import { Booking, Jam, StageApplication } from '@/types/database';

type ActivityTab = 'bookings' | 'jams' | 'pitches';

export default function ActivityScreen() {
  const router = useRouter();
  const { user, exitGuestMode } = useAuth();

  const [tab, setTab] = useState<ActivityTab>('bookings');
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [myJams, setMyJams] = useState<Jam[]>([]);
  const [pitches, setPitches] = useState<StageApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(
    async (isRefresh = false) => {
      if (!user) {
        setLoading(false);
        return;
      }
      try {
        if (isRefresh) setRefreshing(true);
        else setLoading(true);
        const [bRows, allJams, joinedIds, appRows] = await Promise.all([
          fetchMyBookings(user.id),
          fetchJams(),
          fetchMyJoinedJamIds(user.id),
          fetchMyApplications(user.id),
        ]);
        setBookings(bRows);
        setMyJams(
          allJams.filter((j) => j.host_id === user.id || joinedIds.includes(j.id))
        );
        setPitches(appRows);
      } catch (err) {
        console.warn('Error loading activity:', err);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [user]
  );

  useFocusEffect(
    useCallback(() => {
      loadData(false);
    }, [loadData])
  );

  if (!user) {
    return (
      <View style={styles.authGate}>
        <SetupBanner />
        <Ionicons name="calendar-outline" size={48} color={Colors.bieber} />
        <Text style={styles.gateTitle}>Sign in to track Activity</Text>
        <Text style={styles.gateSub}>
          View your joined Playo-style jams, stage/studio pitches, and direct gig bookings.
        </Text>
        <Pressable style={styles.gateBtn} onPress={exitGuestMode}>
          <Text style={styles.gateBtnText}>Sign In / Create Account</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <View style={styles.segment}>
        {(
          [
            { key: 'bookings', label: `Bookings (${bookings.length})` },
            { key: 'jams', label: `My Jams (${myJams.length})` },
            { key: 'pitches', label: `Pitches (${pitches.length})` },
          ] as Array<{ key: ActivityTab; label: string }>
        ).map((t) => (
          <Pressable
            key={t.key}
            style={[styles.segBtn, tab === t.key && styles.segBtnActive]}
            onPress={() => setTab(t.key)}
          >
            <Text style={[styles.segText, tab === t.key && styles.segTextActive]}>
              {t.label}
            </Text>
          </Pressable>
        ))}
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Colors.bieber} />
        </View>
      ) : (
        <FlatList
          data={
            tab === 'bookings'
              ? (bookings as unknown[])
              : tab === 'jams'
              ? (myJams as unknown[])
              : (pitches as unknown[])
          }
          keyExtractor={(_, idx) => `${tab}-${idx}`}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadData(true)}
              tintColor={Colors.bieber}
            />
          }
          renderItem={({ item }) => {
            if (tab === 'bookings') {
              const b = item as Booking;
              const isOrg = b.organizer_id === user.id;
              const counterpart = isOrg
                ? b.artist?.stage_name ?? 'Artist'
                : b.organizer?.full_name ?? 'Organizer';
              return (
                <Pressable
                  style={styles.card}
                  onPress={() => router.push(`/booking/${b.id}`)}
                >
                  <View style={styles.cardTop}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.cardTitle}>{b.event_title}</Text>
                      <Text style={styles.cardSub}>
                        {isOrg ? 'Artist: ' : 'Organizer: '}
                        {counterpart}
                      </Text>
                    </View>
                    <StatusBadge status={b.status} />
                  </View>
                  <View style={styles.metaLine}>
                    <Ionicons name="calendar-outline" size={13} color={Colors.mauve} />
                    <Text style={styles.meta}>{b.event_date}</Text>
                  </View>
                  <View style={styles.metaLine}>
                    <Ionicons name="location-outline" size={13} color={Colors.mauve} />
                    <Text style={styles.meta}>{b.venue}</Text>
                  </View>
                  <View style={styles.cardBottom}>
                    <Text style={styles.offer}>
                      Offer: {formatINR(b.current_offer)}
                    </Text>
                    <Text style={styles.openLink}>Negotiate →</Text>
                  </View>
                </Pressable>
              );
            }

            if (tab === 'jams') {
              const jam = item as Jam;
              return (
                <Pressable
                  style={styles.card}
                  onPress={() => router.push(`/jam/${jam.id}`)}
                >
                  <View style={styles.cardTop}>
                    <Text style={styles.typePill}>{jam.jam_type}</Text>
                    <Text style={styles.spots}>
                      {jam.spots_filled}/{jam.max_spots} joined
                    </Text>
                  </View>
                  <Text style={styles.cardTitle}>{jam.title}</Text>
                  <View style={styles.metaLine}>
                    <Ionicons name="location-outline" size={13} color={Colors.mauve} />
                    <Text style={styles.meta}>
                      {jam.venue_name}, {jam.neighborhood}
                    </Text>
                  </View>
                  <View style={styles.metaLine}>
                    <Ionicons name="time-outline" size={13} color={Colors.mauve} />
                    <Text style={styles.meta}>{jam.date_time}</Text>
                  </View>
                </Pressable>
              );
            }

            const app = item as StageApplication;
            return (
              <View style={styles.card}>
                <View style={styles.cardTop}>
                  <Text style={styles.typePill}>
                    {app.chance?.chance_type ?? 'Stage Chance'}
                  </Text>
                  <Text style={styles.appStatus}>
                    {app.status.toUpperCase()}
                  </Text>
                </View>
                <Text style={styles.cardTitle}>
                  {app.chance?.title ?? 'Stage Application'}
                </Text>
                <View style={styles.metaLine}>
                  <Ionicons name="location-outline" size={13} color={Colors.mauve} />
                  <Text style={styles.meta}>
                    {app.chance?.venue_name}, {app.chance?.city}
                  </Text>
                </View>
                <Text style={styles.pitchQuote}>"{app.pitch_note}"</Text>
              </View>
            );
          }}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons
                name="musical-notes-outline"
                size={42}
                color={Colors.textMuted}
              />
              <Text style={styles.emptyTitle}>Nothing here yet</Text>
              <Text style={styles.emptySub}>
                Join an Open Jam, pitch for an Open Mic/Studio slot, or book an artist!
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  segment: {
    flexDirection: 'row',
    margin: 14,
    backgroundColor: Colors.surface,
    borderRadius: 12,
    padding: 4,
    borderWidth: 1,
    borderColor: Colors.graphite,
  },
  segBtn: { flex: 1, paddingVertical: 9, borderRadius: 9, alignItems: 'center' },
  segBtnActive: { backgroundColor: Colors.bieber },
  segText: { color: Colors.mauve, fontSize: 12, fontWeight: '700' },
  segTextActive: { color: Colors.black, fontWeight: '900' },
  list: { paddingHorizontal: 14, paddingBottom: 100 },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 15,
    marginBottom: 10,
    gap: 5,
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  cardTitle: { color: Colors.ghost, fontSize: 16, fontWeight: '800' },
  cardSub: { color: Colors.mauve, fontSize: 12 },
  metaLine: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  meta: { color: Colors.textSecondary, fontSize: 12 },
  cardBottom: {
    marginTop: 8,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.graphite,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  offer: { color: Colors.ghost, fontSize: 15, fontWeight: '900' },
  openLink: { color: Colors.bieber, fontSize: 13, fontWeight: '800' },
  typePill: {
    backgroundColor: Colors.primarySoft,
    color: Colors.ghost,
    fontSize: 11,
    fontWeight: '800',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  spots: { color: Colors.success, fontSize: 12, fontWeight: '800' },
  appStatus: { color: Colors.bieber, fontSize: 11, fontWeight: '900' },
  pitchQuote: { color: Colors.mauve, fontSize: 13, fontStyle: 'italic', marginTop: 4 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  empty: { alignItems: 'center', paddingVertical: 64, gap: 8 },
  emptyTitle: { color: Colors.ghost, fontSize: 17, fontWeight: '700' },
  emptySub: { color: Colors.textMuted, fontSize: 13, textAlign: 'center', maxWidth: 260 },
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
