import { Ionicons } from '@expo/vector-icons';
import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
} from 'expo-audio';
import * as DocumentPicker from 'expo-document-picker';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { uploadAudioToStorage } from '@/services/stageService';
import { Colors, getErrorMessage } from '@/theme/colors';

interface AudioRecorderBoxProps {
  userId: string;
  folder?: string;
  onUploaded: (publicUrl: string, suggestedTitle: string) => Promise<void> | void;
}

export function AudioRecorderBox({
  userId,
  folder = 'tracks',
  onUploaded,
}: AudioRecorderBoxProps) {
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const recorderState = useAudioRecorderState(recorder);
  const [uploading, setUploading] = useState(false);

  const toggleRecording = async () => {
    if (uploading) return;

    if (recorderState.isRecording) {
      try {
        setUploading(true);
        await recorder.stop();
        await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
        const uri = recorder.uri;
        if (!uri) {
          Alert.alert('Recording error', 'No audio file was captured.');
          return;
        }
        const url = await uploadAudioToStorage(userId, uri, 'audio/mp4', folder);
        const label = `Mic Take (${new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        })})`;
        await onUploaded(url, label);
        Alert.alert('Audio Sent!', 'Your recorded audio was uploaded.');
      } catch (err: unknown) {
        Alert.alert(
          'Upload Failed',
          getErrorMessage(err, 'Could not upload recording.')
        );
      } finally {
        setUploading(false);
      }
      return;
    }

    try {
      const perm = await requestRecordingPermissionsAsync();
      if (!perm.granted) {
        Alert.alert(
          'Microphone Permission',
          'Allow microphone access to record your freestyle, beatbox, or vocals.'
        );
        return;
      }
      await setAudioModeAsync({
        allowsRecording: true,
        playsInSilentMode: true,
      });
      await recorder.prepareToRecordAsync();
      recorder.record();
    } catch (err: unknown) {
      Alert.alert(
        'Mic Error',
        getErrorMessage(err, 'Could not start microphone.')
      );
    }
  };

  const pickAudioFile = async () => {
    if (uploading || recorderState.isRecording) return;
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['audio/*', '*/*'],
        copyToCacheDirectory: true,
      }).catch(() =>
        DocumentPicker.getDocumentAsync({
          type: 'audio/*',
          copyToCacheDirectory: false,
        })
      );
      if (result.canceled || !result.assets?.[0]) return;

      const file = result.assets[0];
      setUploading(true);
      const url = await uploadAudioToStorage(
        userId,
        file.uri,
        file.mimeType || 'audio/mpeg',
        folder,
        file.name
      );
      const cleanName = (file.name || 'Uploaded Track').replace(/\.[^/.]+$/, '');
      await onUploaded(url, cleanName);
      Alert.alert('Song Sent!', `"${cleanName}" was uploaded cleanly.`);
    } catch (err: unknown) {
      Alert.alert(
        'Upload Failed',
        getErrorMessage(err, 'Could not upload audio file.')
      );
    } finally {
      setUploading(false);
    }
  };

  const secs = Math.floor((recorderState.durationMillis ?? 0) / 1000);
  const timerLabel = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;

  return (
    <View style={styles.wrap}>
      <Pressable
        style={[
          styles.btn,
          recorderState.isRecording && styles.btnRecording,
        ]}
        onPress={toggleRecording}
        disabled={uploading}
      >
        {uploading ? (
          <ActivityIndicator size="small" color={Colors.black} />
        ) : (
          <Ionicons
            name={recorderState.isRecording ? 'stop-circle' : 'mic'}
            size={18}
            color={recorderState.isRecording ? Colors.white : Colors.black}
          />
        )}
        <Text
          style={[
            styles.btnText,
            recorderState.isRecording && { color: Colors.white },
          ]}
        >
          {recorderState.isRecording
            ? `Stop & Save (${timerLabel})`
            : 'Record Audio'}
        </Text>
      </Pressable>

      <Pressable
        style={styles.fileBtn}
        onPress={pickAudioFile}
        disabled={uploading || recorderState.isRecording}
      >
        <Ionicons name="musical-notes-outline" size={17} color={Colors.textBright} />
        <Text style={styles.fileBtnText}>Pick Song File</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 10,
  },
  btn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Colors.primary,
    borderRadius: 12,
    paddingVertical: 11,
    paddingHorizontal: 10,
  },
  btnRecording: {
    backgroundColor: Colors.danger,
  },
  btnText: {
    color: Colors.black,
    fontSize: 12,
    fontWeight: '900',
  },
  fileBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Colors.surfaceElevated,
    borderRadius: 12,
    paddingVertical: 11,
    paddingHorizontal: 10,
  },
  fileBtnText: {
    color: Colors.textBright,
    fontSize: 12,
    fontWeight: '800',
  },
});
