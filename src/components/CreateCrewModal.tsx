import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '@/theme/colors';

interface CreateCrewModalProps {
  visible: boolean;
  defaultCity: string;
  onClose: () => void;
  onSubmit: (values: {
    name: string;
    city: string;
    vibe: string;
    bio: string;
  }) => Promise<void>;
}

export function CreateCrewModal({
  visible,
  defaultCity,
  onClose,
  onSubmit,
}: CreateCrewModalProps) {
  const insets = useSafeAreaInsets();
  const [name, setName] = useState('');
  const [city, setCity] = useState(defaultCity || 'Bengaluru');
  const [vibe, setVibe] = useState('Hip-Hop & Cypher');
  const [bio, setBio] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert('Missing name', 'Give your crew a squad name!');
      return;
    }
    try {
      setBusy(true);
      await onSubmit({
        name: name.trim(),
        city: city.trim() || 'Bengaluru',
        vibe: vibe.trim() || 'Underground Music',
        bio: bio.trim(),
      });
      setName('');
      setBio('');
    } catch (err: unknown) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Failed to create crew.');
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
              <Text style={styles.title}>Start a Music Crew / Squad</Text>
              <Text style={styles.sub}>Team up with artists you jammed with</Text>
            </View>
            <Pressable onPress={onClose} hitSlop={10}>
              <Ionicons name="close" size={24} color={Colors.ghost} />
            </Pressable>
          </View>

          <Text style={styles.label}>Crew Name *</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. Basti Beat Collective"
            placeholderTextColor={Colors.textMuted}
            value={name}
            onChangeText={setName}
          />

          <Text style={styles.label}>City</Text>
          <TextInput
            style={styles.input}
            value={city}
            onChangeText={setCity}
          />

          <Text style={styles.label}>Crew Vibe / Genre</Text>
          <TextInput
            style={styles.input}
            value={vibe}
            onChangeText={setVibe}
          />

          <Text style={styles.label}>What you do together</Text>
          <TextInput
            style={[styles.input, styles.area]}
            multiline
            placeholder="Weekly cyphers, beat flips, and live show collabs..."
            placeholderTextColor={Colors.textMuted}
            value={bio}
            onChangeText={setBio}
          />

          <Pressable style={styles.btn} onPress={handleSave} disabled={busy}>
            {busy ? (
              <ActivityIndicator color={Colors.black} />
            ) : (
              <Text style={styles.btnText}>Create Crew</Text>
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
    gap: 8,
    borderTopWidth: 1,
    borderColor: Colors.graphite,
  },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 },
  title: { color: Colors.ghost, fontSize: 18, fontWeight: '900' },
  sub: { color: Colors.mauve, fontSize: 12, marginTop: 2 },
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
  area: { minHeight: 74, textAlignVertical: 'top' },
  btn: {
    backgroundColor: Colors.bieber,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 10,
  },
  btnText: { color: Colors.black, fontSize: 15, fontWeight: '900' },
});
