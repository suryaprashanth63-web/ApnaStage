import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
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
import { fetchRawDrops } from '@/services/stageService';
import { COLLAB_TYPES, Colors } from '@/theme/colors';
import { Artist, CollabType, RawDrop } from '@/types/database';

const SPLIT_OPTIONS = [
  '50/50 Credit Split',
  'Free Creative Collab',
  'Studio Cost Split',
  'Featured Artist Credit',
];

interface CollabRequestModalProps {
  visible: boolean;
  recipientArtist: Artist;
  senderUserId: string;
  onClose: () => void;
  onSubmit: (values: {
    collabType: CollabType;
    projectTitle: string;
    senderContribution: string;
    splitTerms: string;
    referenceUrl: string | null;
    pitchNotes: string;
  }) => Promise<void>;
}

export function CollabRequestModal({
  visible,
  recipientArtist,
  senderUserId,
  onClose,
  onSubmit,
}: CollabRequestModalProps) {
  const insets = useSafeAreaInsets();
  const [collabType, setCollabType] = useState<CollabType>('Feature / Verse');
  const [projectTitle, setProjectTitle] = useState('');
  const [contribution, setContribution] = useState('');
  const [splitTerms, setSplitTerms] = useState(SPLIT_OPTIONS[0]);
  const [referenceUrl, setReferenceUrl] = useState('');
  const [pitchNotes, setPitchNotes] = useState('');
  const [myDrops, setMyDrops] = useState<RawDrop[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!visible) return;
    fetchRawDrops()
      .then((all) => {
        const mine = all.filter((d) => d.user_id === senderUserId && d.media_url);
        setMyDrops(mine.slice(0, 5));
      })
      .catch(() => {});
  }, [visible, senderUserId]);

  const handleSend = async () => {
    if (!projectTitle.trim() || !contribution.trim()) {
      Alert.alert(
        'Missing Collab Info',
        'Add a track/project title and what you bring to the collab.'
      );
      return;
    }

    const cleanRef = referenceUrl.trim();
    const normalizedRef = cleanRef
      ? /^https?:\/\//i.test(cleanRef)
        ? cleanRef
        : `https://${cleanRef}`
      : null;

    try {
      setBusy(true);
      await onSubmit({
        collabType,
        projectTitle: projectTitle.trim(),
        senderContribution: contribution.trim(),
        splitTerms,
        referenceUrl: normalizedRef,
        pitchNotes: pitchNotes.trim(),
      });
      setProjectTitle('');
      setContribution('');
      setReferenceUrl('');
      setPitchNotes('');
    } catch (err: unknown) {
      Alert.alert(
        'Collab Error',
        err instanceof Error ? err.message : 'Could not send collab request.'
      );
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
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.title}>Collab with {recipientArtist.stage_name}</Text>
              <Text style={styles.sub}>
                Pitch a track, beat swap, cypher reel, or studio session
              </Text>
            </View>
            <Pressable onPress={onClose} hitSlop={10}>
              <Ionicons name="close" size={24} color={Colors.ghost} />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
            <Text style={styles.label}>Collab Format</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipRow}
            >
              {COLLAB_TYPES.map((t) => (
                <Pressable
                  key={t}
                  style={[styles.chip, collabType === t && styles.chipActive]}
                  onPress={() => setCollabType(t)}
                >
                  <Text style={[styles.chipText, collabType === t && styles.chipTextActive]}>
                    {t}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>

            <Text style={styles.label}>Project / Track Title *</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Late Night Boom-Bap Feature"
              placeholderTextColor={Colors.textMuted}
              value={projectTitle}
              onChangeText={setProjectTitle}
            />

            <Text style={styles.label}>What You Bring to the Collab *</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. 92 BPM beat stems + hook, or 16-bar verse"
              placeholderTextColor={Colors.textMuted}
              value={contribution}
              onChangeText={setContribution}
            />

            <Text style={styles.label}>Credit & Split Terms</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipRow}
            >
              {SPLIT_OPTIONS.map((opt) => (
                <Pressable
                  key={opt}
                  style={[styles.chip, splitTerms === opt && styles.chipActive]}
                  onPress={() => setSplitTerms(opt)}
                >
                  <Text
                    style={[styles.chipText, splitTerms === opt && styles.chipTextActive]}
                  >
                    {opt}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>

            {myDrops.length > 0 && (
              <>
                <Text style={styles.label}>Attach One of Your Raw Drops (Optional)</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.chipRow}
                >
                  {myDrops.map((d) => {
                    const selected = referenceUrl === d.media_url;
                    return (
                      <Pressable
                        key={d.id}
                        style={[styles.chip, selected && styles.chipActive]}
                        onPress={() =>
                          setReferenceUrl(selected ? '' : d.media_url ?? '')
                        }
                      >
                        <Text
                          style={[styles.chipText, selected && styles.chipTextActive]}
                          numberOfLines={1}
                        >
                          {d.title}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </>
            )}

            <Text style={styles.label}>Demo / Beat Link (Optional)</Text>
            <TextInput
              style={styles.input}
              placeholder="https://... (audio file, SoundCloud, or Drive stem link)"
              placeholderTextColor={Colors.textMuted}
              autoCapitalize="none"
              keyboardType="url"
              value={referenceUrl}
              onChangeText={setReferenceUrl}
            />

            <Text style={styles.label}>Collab Vision / Message</Text>
            <TextInput
              style={[styles.input, styles.area]}
              multiline
              placeholder="Tell them why your sounds fit together and when you're free to record..."
              placeholderTextColor={Colors.textMuted}
              value={pitchNotes}
              onChangeText={setPitchNotes}
            />
          </ScrollView>

          <Pressable
            style={[styles.submitBtn, busy && { opacity: 0.6 }]}
            onPress={handleSend}
            disabled={busy}
          >
            {busy ? (
              <ActivityIndicator color={Colors.black} />
            ) : (
              <>
                <Ionicons name="git-merge-outline" size={18} color={Colors.black} />
                <Text style={styles.submitText}>Send Collab Invite</Text>
              </>
            )}
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(7,6,9,0.84)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 18,
    maxHeight: '88%',
    borderTopWidth: 1,
    borderColor: Colors.graphite,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
    gap: 10,
  },
  title: { color: Colors.ghost, fontSize: 18, fontWeight: '900' },
  sub: { color: Colors.mauve, fontSize: 12, marginTop: 2 },
  form: { paddingBottom: 14 },
  label: { color: Colors.mauve, fontSize: 12, fontWeight: '700', marginTop: 12, marginBottom: 6 },
  chipRow: { gap: 8 },
  chip: {
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.graphite,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  chipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  chipText: { color: Colors.mauve, fontSize: 12, fontWeight: '700' },
  chipTextActive: { color: Colors.black, fontWeight: '900' },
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
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.primary,
    borderRadius: 14,
    paddingVertical: 14,
    marginTop: 8,
  },
  submitText: { color: Colors.black, fontSize: 15, fontWeight: '900' },
});
