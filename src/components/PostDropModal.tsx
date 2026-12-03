import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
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
import { AudioRecorderBox } from '@/components/AudioRecorderBox';
import { uploadImageToStorage } from '@/services/stageService';
import { Colors } from '@/theme/colors';
import { DropType } from '@/types/database';

const DROP_TYPES: DropType[] = [
  'freestyle',
  'beatbox',
  'vocal',
  'beat',
  'poetry',
];

interface PostDropModalProps {
  visible: boolean;
  userId: string;
  defaultCity: string;
  onClose: () => void;
  onSubmit: (values: {
    title: string;
    dropType: DropType;
    neighborhood: string;
    city: string;
    description: string;
    mediaUrl: string | null;
  }) => Promise<void>;
}

export function PostDropModal({
  visible,
  userId,
  defaultCity,
  onClose,
  onSubmit,
}: PostDropModalProps) {
  const insets = useSafeAreaInsets();
  const [title, setTitle] = useState('');
  const [dropType, setDropType] = useState<DropType>('freestyle');
  const [neighborhood, setNeighborhood] = useState('');
  const [city, setCity] = useState(defaultCity || 'Bengaluru');
  const [description, setDescription] = useState('');
  const [mediaUrl, setMediaUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState(false);

  const pickPhoto = async () => {
    try {
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [16, 9],
        quality: 0.75,
        base64: true,
      });
      const asset = res.assets?.[0];
      if (res.canceled || !asset?.base64) return;
      setUploading(true);
      const url = await uploadImageToStorage(
        userId,
        asset.base64,
        asset.mimeType ?? 'image/jpeg',
        'drops'
      );
      setMediaUrl(url);
    } catch (err: unknown) {
      Alert.alert('Upload error', err instanceof Error ? err.message : 'Failed');
    } finally {
      setUploading(false);
    }
  };

  const handlePost = async () => {
    if (!title.trim() || !description.trim()) {
      Alert.alert('Missing info', 'Add a title and story/lyrics for your raw drop.');
      return;
    }
    try {
      setBusy(true);
      const rawMedia = mediaUrl.trim();
      const normalizedMedia = rawMedia
        ? /^https?:\/\//i.test(rawMedia)
          ? rawMedia
          : `https://${rawMedia}`
        : null;
      await onSubmit({
        title: title.trim(),
        dropType,
        neighborhood: neighborhood.trim() || 'Street Corner',
        city: city.trim() || 'Bengaluru',
        description: description.trim(),
        mediaUrl: normalizedMedia,
      });
      setTitle('');
      setNeighborhood('');
      setDescription('');
      setMediaUrl('');
    } catch (err: unknown) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Failed to post drop.');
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
              <Text style={styles.title}>Drop Raw Talent</Text>
              <Text style={styles.sub}>Share your freestyle, beat, or story to get Co-Signed</Text>
            </View>
            <Pressable onPress={onClose} hitSlop={10}>
              <Ionicons name="close" size={24} color={Colors.ghost} />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.form}>
            <Text style={styles.label}>Drop Type</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
              {DROP_TYPES.map((t) => (
                <Pressable
                  key={t}
                  style={[styles.chip, dropType === t && styles.chipActive]}
                  onPress={() => setDropType(t)}
                >
                  <Text style={[styles.chipText, dropType === t && styles.chipTextActive]}>
                    {t.toUpperCase()}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>

            <Text style={styles.label}>Title *</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. 16 Bars from the Night Bus"
              placeholderTextColor={Colors.textMuted}
              value={title}
              onChangeText={setTitle}
            />

            <View style={styles.twoCol}>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Neighborhood</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Dharavi / Shivajinagar"
                  placeholderTextColor={Colors.textMuted}
                  value={neighborhood}
                  onChangeText={setNeighborhood}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>City</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Mumbai"
                  placeholderTextColor={Colors.textMuted}
                  value={city}
                  onChangeText={setCity}
                />
              </View>
            </View>

            <Text style={styles.label}>Lyrics / Story / Notes *</Text>
            <TextInput
              style={[styles.input, styles.area]}
              multiline
              placeholder="What inspired this track or freestyle?"
              placeholderTextColor={Colors.textMuted}
              value={description}
              onChangeText={setDescription}
            />

            <Text style={styles.label}>Record Audio, Pick Song, Photo or Link</Text>
            <AudioRecorderBox
              userId={userId}
              folder="drop_audio"
              onUploaded={(publicUrl, suggestedTitle) => {
                setMediaUrl(publicUrl);
                if (!title.trim()) setTitle(suggestedTitle);
              }}
            />
            <Pressable style={styles.uploadBtn} onPress={pickPhoto} disabled={uploading}>
              <Ionicons name="image-outline" size={18} color={Colors.mauve} />
              <Text style={styles.uploadText}>
                {uploading ? 'Uploading photo...' : 'Pick Cover Photo from Gallery'}
              </Text>
            </Pressable>
            {mediaUrl.startsWith('http') &&
              /\.(png|jpg|jpeg|webp)$/i.test(mediaUrl) && (
                <Image source={{ uri: mediaUrl }} style={styles.previewImg} />
              )}
            {mediaUrl.startsWith('http') &&
              !/\.(png|jpg|jpeg|webp)$/i.test(mediaUrl) && (
                <Text style={styles.attachedNote} numberOfLines={1}>
                  Audio / Media Attached ✓
                </Text>
              )}
            <TextInput
              style={styles.input}
              placeholder="Or paste YouTube / SoundCloud / Reel URL"
              placeholderTextColor={Colors.textMuted}
              autoCapitalize="none"
              value={mediaUrl}
              onChangeText={setMediaUrl}
            />
          </ScrollView>

          <Pressable style={styles.btn} onPress={handlePost} disabled={busy || uploading}>
            {busy ? (
              <ActivityIndicator color={Colors.black} />
            ) : (
              <Text style={styles.btnText}>Drop to Feed</Text>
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
  area: { minHeight: 82, textAlignVertical: 'top' },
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
  chipText: { color: Colors.mauve, fontSize: 11, fontWeight: '800' },
  chipTextActive: { color: Colors.black, fontWeight: '900' },
  uploadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.graphite,
    borderRadius: 12,
    paddingVertical: 11,
  },
  uploadText: { color: Colors.ghost, fontSize: 13, fontWeight: '700' },
  previewImg: { width: '100%', height: 120, borderRadius: 10 },
  attachedNote: { color: Colors.primary, fontSize: 12, fontWeight: '800', marginTop: 2 },
  btn: {
    backgroundColor: Colors.primary,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 8,
  },
  btnText: { color: Colors.black, fontSize: 15, fontWeight: '900' },
});
