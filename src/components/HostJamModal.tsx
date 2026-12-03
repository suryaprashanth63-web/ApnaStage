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
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, JAM_TYPES } from '@/theme/colors';
import { JamType } from '@/types/database';

const TYPES = JAM_TYPES.filter((t) => t !== 'All') as JamType[];
const LEVELS = ['All Levels', 'Beginner', 'Intermediate', 'Pro'];

interface HostJamModalProps {
  visible: boolean;
  defaultCity: string;
  initialVenue?: string;
  initialNeighborhood?: string;
  onClose: () => void;
  onSubmit: (values: {
    title: string;
    jamType: JamType;
    neighborhood: string;
    city: string;
    dateTime: string;
    venueName: string;
    skillLevel: string;
    maxSpots: number;
    feeSplit: string;
    lookingFor: string;
    notes: string;
  }) => Promise<void>;
}

export function HostJamModal({
  visible,
  defaultCity,
  initialVenue,
  initialNeighborhood,
  onClose,
  onSubmit,
}: HostJamModalProps) {
  const insets = useSafeAreaInsets();
  const [title, setTitle] = useState('');
  const [jamType, setJamType] = useState<JamType>('Beatbox');
  const [neighborhood, setNeighborhood] = useState(initialNeighborhood ?? '');
  const [city, setCity] = useState(defaultCity || 'Bengaluru');
  const [dateTime, setDateTime] = useState('');
  const [venueName, setVenueName] = useState(initialVenue ?? '');

  React.useEffect(() => {
    if (!visible) return;
    Promise.resolve().then(() => {
      if (initialVenue) setVenueName(initialVenue);
      if (initialNeighborhood) setNeighborhood(initialNeighborhood);
      if (defaultCity) setCity(defaultCity);
    });
  }, [visible, initialVenue, initialNeighborhood, defaultCity]);
  const [skillLevel, setSkillLevel] = useState('All Levels');
  const [maxSpots, setMaxSpots] = useState('6');
  const [feeSplit, setFeeSplit] = useState('Free');
  const [lookingFor, setLookingFor] = useState('');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSave = async () => {
    if (!title.trim() || !neighborhood.trim() || !dateTime.trim() || !venueName.trim()) {
      Alert.alert('Missing details', 'Enter title, neighborhood, time, and spot/venue.');
      return;
    }
    try {
      setBusy(true);
      await onSubmit({
        title: title.trim(),
        jamType,
        neighborhood: neighborhood.trim(),
        city: city.trim() || 'Bengaluru',
        dateTime: dateTime.trim(),
        venueName: venueName.trim(),
        skillLevel,
        maxSpots: Math.max(2, Number(maxSpots) || 6),
        feeSplit: feeSplit.trim() || 'Free',
        lookingFor: lookingFor.trim() || 'Rappers, Singers & Beatboxers',
        notes: notes.trim(),
      });
      setTitle('');
      setNeighborhood('');
      setDateTime('');
      setVenueName('');
      setLookingFor('');
      setNotes('');
    } catch (err: unknown) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Could not host jam.');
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
              <Text style={styles.title}>Host an Open Jam / Cypher</Text>
              <Text style={styles.sub}>Let nearby artists grab open spots & jam</Text>
            </View>
            <Pressable onPress={onClose} hitSlop={10}>
              <Ionicons name="close" size={24} color={Colors.ghost} />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.form}>
            <Text style={styles.label}>Jam Title *</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Koramangala Friday Cypher"
              placeholderTextColor={Colors.textMuted}
              value={title}
              onChangeText={setTitle}
            />

            <Text style={styles.label}>Jam Vibe</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
              {TYPES.map((t) => (
                <Pressable
                  key={t}
                  style={[styles.chip, jamType === t && styles.chipActive]}
                  onPress={() => setJamType(t)}
                >
                  <Text style={[styles.chipText, jamType === t && styles.chipTextActive]}>
                    {t}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>

            <View style={styles.twoCol}>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Neighborhood *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Indiranagar"
                  placeholderTextColor={Colors.textMuted}
                  value={neighborhood}
                  onChangeText={setNeighborhood}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>City *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Bengaluru"
                  placeholderTextColor={Colors.textMuted}
                  value={city}
                  onChangeText={setCity}
                />
              </View>
            </View>

            <Text style={styles.label}>Spot / Venue Name *</Text>
            <TextInput
              style={styles.input}
              placeholder="Echo Jam Pad or Church Street Steps"
              placeholderTextColor={Colors.textMuted}
              value={venueName}
              onChangeText={setVenueName}
            />

            <Text style={styles.label}>Date & Time *</Text>
            <TextInput
              style={styles.input}
              placeholder="Sat, 7:00 PM"
              placeholderTextColor={Colors.textMuted}
              value={dateTime}
              onChangeText={setDateTime}
            />

            <View style={styles.twoCol}>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Total Spots</Text>
                <TextInput
                  style={styles.input}
                  keyboardType="numeric"
                  value={maxSpots}
                  onChangeText={setMaxSpots}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Cost / Split</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Free or ₹200 split"
                  placeholderTextColor={Colors.textMuted}
                  value={feeSplit}
                  onChangeText={setFeeSplit}
                />
              </View>
            </View>

            <Text style={styles.label}>Skill Level</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
              {LEVELS.map((l) => (
                <Pressable
                  key={l}
                  style={[styles.chip, skillLevel === l && styles.chipActive]}
                  onPress={() => setSkillLevel(l)}
                >
                  <Text style={[styles.chipText, skillLevel === l && styles.chipTextActive]}>
                    {l}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>

            <Text style={styles.label}>Looking For</Text>
            <TextInput
              style={styles.input}
              placeholder="2 Rappers, 1 Beatboxer, 1 Guitarist"
              placeholderTextColor={Colors.textMuted}
              value={lookingFor}
              onChangeText={setLookingFor}
            />

            <Text style={styles.label}>Notes</Text>
            <TextInput
              style={[styles.input, styles.area]}
              multiline
              placeholder="Bring your own lyrics / portable speaker ready..."
              placeholderTextColor={Colors.textMuted}
              value={notes}
              onChangeText={setNotes}
            />
          </ScrollView>

          <Pressable style={styles.btn} onPress={handleSave} disabled={busy}>
            {busy ? (
              <ActivityIndicator color={Colors.black} />
            ) : (
              <Text style={styles.btnText}>Publish Open Jam</Text>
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
  btn: {
    backgroundColor: Colors.bieber,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 8,
  },
  btnText: { color: Colors.black, fontSize: 15, fontWeight: '900' },
});
