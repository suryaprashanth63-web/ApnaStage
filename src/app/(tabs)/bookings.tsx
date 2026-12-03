import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SetupBanner } from '@/components/SetupBanner';
import { StatusBadge } from '@/components/StatusBadge';
import { useAuth } from '@/context/AuthContext';
import {
  fetchChatThreads,
  fetchJams,
  fetchMyApplications,
  fetchMyBookings,
  fetchMyCollabs,
  fetchMyJoinedJamIds,
  updateCollabStatus,
} from '@/services/stageService';
import { Colors, formatINR } from '@/theme/colors';
import { getArtistElementImage } from '@/theme/media';
import {
  Booking,
  ChatThreadSummary,
  CollabRequest,
  Jam,
  StageApplication,
} from '@/types/database';

type ActivityTab = 'bookings' | 'collabs' | 'messages' | 'jams' | 'pitches';

export default function ActivityScreen() {
  const router = useRouter();
  const { tab: paramTab } = useLocalSearchParams<{ tab?: string }>();
  const { user, profile, exitGuestMode, refreshUnreadCount } = useAuth();

  const [tab, setTab] = useState<ActivityTab>('bookings');
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [collabs, setCollabs] = useState<CollabRequest[]>([]);
  const [threads, setThreads] = useState<ChatThreadSummary[]>([]);
  const [myJams, setMyJams] = useState<Jam[]>([]);
  const [pitches, setPitches] = useState<StageApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (
      paramTab === 'messages' ||
      paramTab === 'collabs' ||
      paramTab === 'bookings' ||
      paramTab === 'jams' ||
      paramTab === 'pitches'
    ) {
      Promise.resolve().then(() => setTab(paramTab));
    }
  }, [paramTab]);

  const loadData = useCallback(
    async (isRefresh = false) => {
      if (!user) {
        setLoading(false);
        return;
      }
      try {
        if (isRefresh) setRefreshing(true);
        else setLoading(true);
        const [bRows, colRows, msgThreads, allJams, joinedIds, appRows] =
          await Promise.all([
            fetchMyBookings(user.id),
            fetchMyCollabs(user.id),
            fetchChatThreads(user.id),
            fetchJams(),
            fetchMyJoinedJamIds(user.id),
            fetchMyApplications(user.id),
          ]);
        setBookings(bRows);
        setCollabs(colRows);
        setThreads(msgThreads);
        setMyJams(
          allJams.filter((j) => j.host_id === user.id || joinedIds.includes(j.id))
        );
        setPitches(appRows);
        await refreshUnreadCount();
      } catch (err) {
        console.warn('Error loading activity:', err);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [user, refreshUnreadCount]
  );

  const handleCollabDecision = async (
    collab: CollabRequest,
    status: 'accepted' | 'declined'
  ) => {
    if (!user || !profile) return;
    try {
      await updateCollabStatus({
        collab,
        status,
        actorId: user.id,
        actorName: profile.full_name,
      });
      await loadData(false);
    } catch (err: unknown) {
      Alert.alert(
        'Collab Error',
        err instanceof Error ? err.message : 'Could not update collab.'
      );
    }
  };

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
      <View style={styles.segmentWrap}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.segment}
        >
          {(
            [
              { key: 'bookings', label: `Bookings (${bookings.length})` },
              { key: 'collabs', label: `Collabs (${collabs.length})` },
              { key: 'messages', label: `Messages (${threads.length})` },
              { key: 'jams', label: `My Jams (${myJams.length})` },
              { key: 'pitches', label: `Pitches (${pitches.length})` },
            ] as { key: ActivityTab; label: string }[]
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
        </ScrollView>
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
              : tab === 'collabs'
              ? (collabs as unknown[])
              : tab === 'messages'
              ? (threads as unknown[])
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
            if (tab === 'collabs') {
              const col = item as CollabRequest;
              const isIncoming = col.recipient_user_id === user.id;
              const counterpartId = isIncoming ? col.sender_user_id : col.recipient_user_id;
              const counterpartName = isIncoming ? col.sender_name : col.recipient_name;
              return (
                <View style={styles.card}>
                  <View style={styles.cardTop}>
                    <Text style={styles.typePill}>{col.collab_type}</Text>
                    <Text style={styles.appStatus}>{col.status.toUpperCase()}</Text>
                  </View>
                  <Text style={styles.cardTitle}>{col.project_title}</Text>
                  <Text style={styles.cardSub}>
                    {isIncoming ? 'From: ' : 'To: '}
                    {counterpartName} • {col.split_terms}
                  </Text>
                  <Text style={styles.meta}>Bringing: {col.sender_contribution}</Text>
                  {!!col.pitch_notes && (
                    <Text style={styles.pitchQuote}>{`"${col.pitch_notes}"`}</Text>
                  )}
                  <View style={styles.collabBtnRow}>
                    {isIncoming && col.status === 'pending' && (
                      <>
                        <Pressable
                          style={styles.acceptCollabBtn}
                          onPress={() => handleCollabDecision(col, 'accepted')}
                        >
                          <Text style={styles.acceptCollabText}>Accept</Text>
                        </Pressable>
                        <Pressable
                          style={styles.declineCollabBtn}
                          onPress={() => handleCollabDecision(col, 'declined')}
                        >
                          <Text style={styles.declineCollabText}>Decline</Text>
                        </Pressable>
                      </>
                    )}
                    <Pressable
                      style={styles.chatLinkBtn}
                      onPress={() => router.push(`/chat/${counterpartId}`)}
                    >
                      <Ionicons
                        name="chatbubble-ellipses-outline"
                        size={14}
                        color={Colors.primary}
                      />
                      <Text style={styles.chatLinkText}>Open Chat</Text>
                    </Pressable>
                  </View>
                </View>
              );
            }

            if (tab === 'messages') {
              const th = item as ChatThreadSummary;
              return (
                <Pressable
                  style={styles.threadCard}
                  onPress={() => router.push(`/chat/${th.otherUserId}`)}
                >
                  <Image
                    source={{
                      uri: getArtistElementImage(
                        th.otherCategory,
                        th.otherAvatarUrl,
                        th.otherArtistId ?? th.otherUserId
                      ),
                    }}
                    style={styles.threadAvatar}
                  />
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <View style={styles.cardTop}>
                      <Text style={styles.threadName} numberOfLines={1}>
                        {th.otherName}
                      </Text>
                      <Text style={styles.threadTime}>
                        {new Date(th.lastTimestamp).toLocaleDateString()}
                      </Text>
                    </View>
                    <Text style={styles.threadPreview} numberOfLines={1}>
                      {th.lastMessage}
                    </Text>
                  </View>
                  {th.unreadCount > 0 && (
                    <View style={styles.unreadPill}>
                      <Text style={styles.unreadPillText}>{th.unreadCount}</Text>
                    </View>
                  )}
                </Pressable>
              );
            }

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
                <Text style={styles.pitchQuote}>{`"${app.pitch_note}"`}</Text>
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
  segmentWrap: { paddingHorizontal: 14, paddingVertical: 12 },
  segment: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderRadius: 12,
    padding: 4,
    gap: 4,
    borderWidth: 1,
    borderColor: Colors.graphite,
  },
  segBtn: { paddingVertical: 9, paddingHorizontal: 13, borderRadius: 9, alignItems: 'center' },
  segBtnActive: { backgroundColor: Colors.bieber },
  segText: { color: Colors.mauve, fontSize: 12, fontWeight: '700' },
  segTextActive: { color: Colors.black, fontWeight: '900' },
  collabBtnRow: { flexDirection: 'row', gap: 8, marginTop: 8, alignItems: 'center' },
  acceptCollabBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  acceptCollabText: { color: Colors.black, fontSize: 12, fontWeight: '900' },
  declineCollabBtn: {
    backgroundColor: Colors.surfaceElevated,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.graphite,
  },
  declineCollabText: { color: Colors.textSecondary, fontSize: 12, fontWeight: '800' },
  chatLinkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.primarySoft,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  chatLinkText: { color: Colors.primary, fontSize: 12, fontWeight: '800' },
  threadCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 12,
    marginBottom: 8,
  },
  threadAvatar: { width: 46, height: 46, borderRadius: 23, backgroundColor: Colors.surfaceElevated },
  threadName: { color: Colors.ghost, fontSize: 15, fontWeight: '800', flex: 1 },
  threadTime: { color: Colors.textMuted, fontSize: 11 },
  threadPreview: { color: Colors.textSecondary, fontSize: 13, marginTop: 3 },
  unreadPill: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  unreadPillText: { color: Colors.black, fontSize: 11, fontWeight: '900' },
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
