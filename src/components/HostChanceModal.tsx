import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CHANCE_TYPES, Colors } from '@/theme/colors';
import { ChanceType } from '@/types/database';

const TYPES = CHANCE_TYPES.filter((t) => t !== 'All') as ChanceType[];

interface HostChanceModalProps {
  visible: boolean;
  defaultCity: string;
  onClose: () => void;
  onSubmit: (values: {
    title: string;
    chanceType: ChanceType;
    city: string;
    venueName: string;
    eventDate: string;
    rewardText: string;
    isPaid: boolean;
    slotsTotal: number;
    description: string;
  }) => Promise<void>;
}

export function HostChanceModal({
  visible,
  defaultCity,
  onClose,
  onSubmit,
}: HostChanceModalProps) {
  const insets = useSafeAreaInsets();
  const [title, setTitle] = useState('');
  const [chanceType, setChanceType] = useState<ChanceType>('Open Mic');
  const [city, setCity] = useState(defaultCity || 'Bengaluru');
  const [venueName, setVenueName] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [rewardText, setRewardText] = useState('Live Stage Slot + Reel');
  const [isPaid, setIsPaid] = useState(false);
  const [slotsTotal, setSlotsTotal] = useState('5');
  const [description, setDescription] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSave = async () => {
    if (!title.trim() || !venueName.trim() || !eventDate.trim()) {
      Alert.alert('Missing fields', 'Enter title, venue, and date.');
      return;
    }
    try {
      setBusy(true);
      await onSubmit({
        title: title.trim(),
        chanceType,
        city: city.trim() || 'Bengaluru',
        venueName: venueName.trim(),
        eventDate: eventDate.trim(),
        rewardText: rewardText.trim() || 'Stage Slot',
        isPaid,
        slotsTotal: Math.max(1, Number(slotsTotal) || 5),
        description: description.trim(),
      });
      setTitle('');
      setVenueName('');
      setEventDate('');
      setDescription('');
    } catch (err: unknown) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Failed to post.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.overlay}
      >
        <View
          style={[
            styles.sheet,
            { paddingBottom: Math.max(insets.bottom, 26) + 12 },
          ]}
        >
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>Post a Stage / Studio Chance</Text>
              <Text style={styles.sub}>Give independent artists their breakthrough slot</Text>
            </View>
            <Pressable onPress={onClose} hitSlop={10}>
              <Ionicons name="close" size={24} color={Colors.ghost} />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.form}>
            <Text style={styles.label}>Opportunity Type</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
              {TYPES.map((t) => (
                <Pressable
                  key={t}
                  style={[styles.chip, chanceType === t && styles.chipActive]}
                  onPress={() => setChanceType(t)}
                >
                  <Text style={[styles.chipText, chanceType === t && styles.chipTextActive]}>
                    {t}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>

            <Text style={styles.label}>Title *</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Saturday Cypher Battle or Free Studio Track"
              placeholderTextColor={Colors.textMuted}
              value={title}
              onChangeText={setTitle}
            />

            <View style={styles.twoCol}>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>City *</Text>
                <TextInput
                  style={styles.input}
                  value={city}
                  onChangeText={setCity}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Artist Slots</Text>
                <TextInput
                  style={styles.input}
                  keyboardType="numeric"
                  value={slotsTotal}
                  onChangeText={setSlotsTotal}
                />
              </View>
            </View>

            <Text style={styles.label}>Venue / Studio *</Text>
            <TextInput
              style={styles.input}
              placeholder="Indiranagar Beat Lab / Verse Cafe"
              placeholderTextColor={Colors.textMuted}
              value={venueName}
              onChangeText={setVenueName}
            />

            <Text style={styles.label}>Date & Time *</Text>
            <TextInput
              style={styles.input}
              placeholder="22 Dec 2026, 7 PM"
              placeholderTextColor={Colors.textMuted}
              value={eventDate}
              onChangeText={setEventDate}
            />

            <Text style={styles.label}>What Artists Get</Text>
            <TextInput
              style={styles.input}
              placeholder="₹10,000 + Main Stage Opener OR Free Studio Session"
              placeholderTextColor={Colors.textMuted}
              value={rewardText}
              onChangeText={setRewardText}
            />

            <View style={styles.switchRow}>
              <Text style={styles.label}>Paid Opportunity?</Text>
              <Switch
                value={isPaid}
                onValueChange={setIsPaid}
                trackColor={{ false: Colors.graphite, true: Colors.bieber }}
                thumbColor={Colors.white}
              />
            </View>

            <Text style={styles.label}>Description / Rules</Text>
            <TextInput
              style={[styles.input, styles.area]}
              multiline
              placeholder="Who should apply, time limit, beats provided..."
              placeholderTextColor={Colors.textMuted}
              value={description}
              onChangeText={setDescription}
            />
          </ScrollView>

          <Pressable style={styles.btn} onPress={handleSave} disabled={busy}>
            {busy ? (
              <ActivityIndicator color={Colors.black} />
            ) : (
              <Text style={styles.btnText}>Publish Opportunity</Text>
            )}
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(7,6,9,0.82)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: '90%',
    borderTopWidth: 1,
    borderColor: Colors.graphite,
  },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 },
  title: { color: Colors.ghost, fontSize: 18, fontWeight: '900' },
  sub: { color: Colors.mauve, fontSize: 12, marginTop: 2 },
  form: { gap: 8, paddingBottom: 16 },
  label: { color: Colors.mauve, fontSize: 12, fontWeight: '700', marginTop: 4 },
  input: {
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.graphite,
    borderRadius: 12,
    paddingHorizontal: 13,
    paddingVertical: 10,
    color: Colors.ghost,
    fontSize: 14,
  },
  area: { minHeight: 72, textAlignVertical: 'top' },
  twoCol: { flexDirection: 'row', gap: 10 },
  row: { gap: 8, paddingVertical: 2 },
  chip: {
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.graphite,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  chipActive: { backgroundColor: Colors.bieber, borderColor: Colors.bieber },
  chipText: { color: Colors.mauve, fontSize: 12, fontWeight: '700' },
  chipTextActive: { color: Colors.black, fontWeight: '800' },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 },
  btn: {
    backgroundColor: Colors.bieber,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 8,
  },
  btnText: { color: Colors.black, fontSize: 15, fontWeight: '900' },
});
