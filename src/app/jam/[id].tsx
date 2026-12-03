import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SpotDots } from '@/components/SpotDots';
import { useAuth } from '@/context/AuthContext';
import {
  fetchJamById,
  fetchJamParticipants,
  joinJam,
  leaveJam,
} from '@/services/stageService';
import { Colors } from '@/theme/colors';
import { getJamCover } from '@/theme/media';
import { Jam, JamParticipant } from '@/types/database';

export default function JamDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { user, profile, myArtist, exitGuestMode, refreshProfile } = useAuth();

  const [jam, setJam] = useState<Jam | null>(null);
  const [participants, setParticipants] = useState<JamParticipant[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const loadJam = useCallback(async () => {
    if (!id) return;
    try {
      const [j, p] = await Promise.all([
        fetchJamById(id),
        fetchJamParticipants(id),
      ]);
      setJam(j);
      setParticipants(p);
    } catch (err) {
      console.warn('Error loading jam:', err);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    Promise.resolve().then(() => loadJam());
  }, [loadJam]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={Colors.bieber} />
      </View>
    );
  }

  if (!jam) {
    return (
      <View style={styles.center}>
        <Text style={styles.empty}>Jam session not found.</Text>
      </View>
    );
  }

  const isJoined = Boolean(user && participants.some((p) => p.user_id === user.id));
  const spotsLeft = Math.max(0, jam.max_spots - jam.spots_filled);

  const handleToggleJoin = async () => {
    if (!user || !profile) {
      Alert.alert('Sign in required', 'Sign in to grab a spot in this jam.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Sign In', onPress: exitGuestMode },
      ]);
      return;
    }
    try {
      setBusy(true);
      if (isJoined) {
        await leaveJam(jam.id, user.id);
      } else {
        if (spotsLeft === 0) {
          Alert.alert('Jam Full', 'No open spots remaining.');
          return;
        }
        await joinJam({
          jam,
          userId: user.id,
          participantName: profile.full_name,
          skillTag: myArtist?.category ?? profile.role,
        });
      }
      await loadJam();
      await refreshProfile();
    } catch (err: unknown) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Action failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.heroCard}>
          <Image
            source={{ uri: getJamCover(jam.jam_type, jam.cover_url) }}
            style={styles.heroImg}
          />
          <View style={styles.heroBody}>
            <View style={styles.topRow}>
              <View style={styles.typePill}>
                <Text style={styles.typeText}>{jam.jam_type}</Text>
              </View>
              <Text style={styles.skill}>{jam.skill_level}</Text>
            </View>
            <Text style={styles.title}>{jam.title}</Text>
            <Text style={styles.host}>Hosted by {jam.host_name}</Text>
          </View>
        </View>

        <View style={styles.spotsBox}>
          <Text style={styles.spotsHeading}>
            LIVE SPOTS ({jam.spots_filled}/{jam.max_spots} FILLED)
          </Text>
          <SpotDots filled={jam.spots_filled} max={jam.max_spots} />
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Session Details</Text>
          <View style={styles.detailRow}>
            <Ionicons name="location-outline" size={16} color={Colors.bieber} />
            <Text style={styles.detail}>
              {jam.venue_name}, {jam.neighborhood} ({jam.city})
            </Text>
          </View>
          <View style={styles.detailRow}>
            <Ionicons name="time-outline" size={16} color={Colors.bieber} />
            <Text style={styles.detail}>{jam.date_time}</Text>
          </View>
          <View style={styles.detailRow}>
            <Ionicons name="wallet-outline" size={16} color={Colors.bieber} />
            <Text style={styles.detail}>Entry / Split: {jam.fee_split}</Text>
          </View>
          <View style={styles.detailRow}>
            <Ionicons name="musical-notes-outline" size={16} color={Colors.bieber} />
            <Text style={styles.detail}>Looking for: {jam.looking_for}</Text>
          </View>
          {!!jam.notes && <Text style={styles.notes}>{jam.notes}</Text>}
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Who&apos;s Coming ({participants.length})</Text>
          {participants.length === 0 ? (
            <Text style={styles.notes}>
              Host + early jammers are locked in. Grab the next open spot!
            </Text>
          ) : (
            participants.map((p) => (
              <View key={p.user_id} style={styles.memberRow}>
                <Ionicons name="person-circle-outline" size={22} color={Colors.bieber} />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={styles.memberName}>{p.participant_name}</Text>
                  <Text style={styles.memberSkill}>{p.skill_tag}</Text>
                </View>
              </View>
            ))
          )}
        </View>
      </ScrollView>

      <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom, 22) + 10 }]}>
        <View>
          <Text style={styles.bottomLabel}>Entry</Text>
          <Text style={styles.bottomVal}>{jam.fee_split}</Text>
        </View>
        <Pressable
          style={[styles.joinBtn, isJoined && styles.leaveBtn]}
          onPress={handleToggleJoin}
          disabled={busy}
        >
          {busy ? (
            <ActivityIndicator color={Colors.black} />
          ) : (
            <Text style={[styles.joinText, isJoined && { color: Colors.textBright }]}>
              {isJoined ? 'Leave Jam' : 'Grab Open Spot'}
            </Text>
          )}
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  center: { flex: 1, backgroundColor: Colors.background, alignItems: 'center', justifyContent: 'center' },
  empty: { color: Colors.textMuted, fontSize: 15 },
  scroll: { padding: 16, paddingBottom: 100, gap: 14 },
  heroCard: {
    backgroundColor: Colors.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    overflow: 'hidden',
  },
  heroImg: { width: '100%', height: 170, backgroundColor: Colors.surfaceElevated },
  heroBody: { padding: 16, gap: 5 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  typePill: {
    backgroundColor: Colors.bieber,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  typeText: { color: Colors.black, fontSize: 11, fontWeight: '900' },
  skill: { color: Colors.mauve, fontSize: 12, fontWeight: '700' },
  title: { color: Colors.textBright, fontSize: 21, fontWeight: '900', marginTop: 4 },
  host: { color: Colors.mauve, fontSize: 13, fontWeight: '700' },
  spotsBox: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    gap: 10,
  },
  spotsHeading: { color: Colors.mauve, fontSize: 11, fontWeight: '800', letterSpacing: 0.7 },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    padding: 16,
    gap: 8,
  },
  sectionTitle: { color: Colors.textBright, fontSize: 16, fontWeight: '800', marginBottom: 2 },
  detailRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  detail: { color: Colors.textSecondary, fontSize: 13, flex: 1, minWidth: 0 },
  notes: { color: Colors.textMuted, fontSize: 13, lineHeight: 19, marginTop: 4 },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderSubtle,
  },
  memberName: { color: Colors.ghost, fontSize: 14, fontWeight: '700' },
  memberSkill: { color: Colors.mauve, fontSize: 11 },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.graphite,
    paddingHorizontal: 18,
    paddingVertical: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  bottomLabel: { color: Colors.textMuted, fontSize: 11 },
  bottomVal: { color: Colors.textBright, fontSize: 17, fontWeight: '900' },
  joinBtn: {
    backgroundColor: Colors.bieber,
    paddingHorizontal: 22,
    paddingVertical: 13,
    borderRadius: 999,
  },
  leaveBtn: {
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.danger,
  },
  joinText: { color: Colors.black, fontSize: 15, fontWeight: '900' },
});
