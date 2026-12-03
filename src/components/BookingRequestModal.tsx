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
import { Colors, formatINR } from '@/theme/colors';
import { Artist } from '@/types/database';

interface BookingRequestModalProps {
  visible: boolean;
  artist: Artist;
  onClose: () => void;
  onSubmit: (values: {
    eventTitle: string;
    eventDate: string;
    venue: string;
    offerAmount: number;
    notes: string;
  }) => Promise<void>;
}

export function BookingRequestModal({
  visible,
  artist,
  onClose,
  onSubmit,
}: BookingRequestModalProps) {
  const insets = useSafeAreaInsets();
  const [eventTitle, setEventTitle] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [venue, setVenue] = useState('');
  const [offerText, setOfferText] = useState(String(artist.base_price));
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSend = async () => {
    const cleanOffer = Number(offerText.replace(/[^0-9]/g, ''));
    if (!eventTitle.trim() || !eventDate.trim() || !venue.trim()) {
      Alert.alert('Missing details', 'Please fill in event name, date, and venue.');
      return;
    }
    if (!cleanOffer || cleanOffer <= 0) {
      Alert.alert('Invalid offer', 'Please enter a valid offer budget in ₹.');
      return;
    }

    try {
      setSubmitting(true);
      await onSubmit({
        eventTitle: eventTitle.trim(),
        eventDate: eventDate.trim(),
        venue: venue.trim(),
        offerAmount: cleanOffer,
        notes: notes.trim(),
      });
      setEventTitle('');
      setEventDate('');
      setVenue('');
      setNotes('');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to send booking request.';
      Alert.alert('Booking Error', msg);
    } finally {
      setSubmitting(false);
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
              <Text style={styles.title}>Book {artist.stage_name}</Text>
              <Text style={styles.subtitle}>
                Listed rate: {formatINR(artist.base_price)} {artist.price_label}
              </Text>
            </View>
            <Pressable onPress={onClose} hitSlop={10}>
              <Ionicons name="close" size={24} color={Colors.text} />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.form}>
            <Text style={styles.label}>Event Name *</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. TechFest Annual Night"
              placeholderTextColor={Colors.textMuted}
              value={eventTitle}
              onChangeText={setEventTitle}
            />

            <Text style={styles.label}>Event Date & Time *</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. 20 Dec 2026, 7:00 PM"
              placeholderTextColor={Colors.textMuted}
              value={eventDate}
              onChangeText={setEventDate}
            />

            <Text style={styles.label}>City / Venue *</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Indiranagar Club, Bengaluru"
              placeholderTextColor={Colors.textMuted}
              value={venue}
              onChangeText={setVenue}
            />

            <Text style={styles.label}>Your Offer Budget (₹) *</Text>
            <TextInput
              style={styles.input}
              placeholder={String(artist.base_price)}
              placeholderTextColor={Colors.textMuted}
              keyboardType="numeric"
              value={offerText}
              onChangeText={setOfferText}
            />

            <Text style={styles.label}>Notes / Set Requirements</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Crowd size, sound system availability, set duration..."
              placeholderTextColor={Colors.textMuted}
              multiline
              numberOfLines={3}
              value={notes}
              onChangeText={setNotes}
            />
          </ScrollView>

          <Pressable
            style={[styles.submitBtn, submitting && styles.disabledBtn]}
            onPress={handleSend}
            disabled={submitting}
          >
            {submitting ? (
              <ActivityIndicator color={Colors.black} />
            ) : (
              <>
                <Ionicons name="paper-plane" size={18} color={Colors.black} />
                <Text style={styles.submitText}>Send Booking Request</Text>
              </>
            )}
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.72)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: '88%',
    borderTopWidth: 1,
    borderColor: Colors.border,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  title: {
    color: Colors.text,
    fontSize: 19,
    fontWeight: '800',
  },
  subtitle: {
    color: Colors.primaryLight,
    fontSize: 13,
    marginTop: 2,
  },
  form: {
    gap: 10,
    paddingBottom: 16,
  },
  label: {
    color: Colors.textSecondary,
    fontSize: 13,
    fontWeight: '600',
    marginTop: 4,
  },
  input: {
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    color: Colors.text,
    fontSize: 15,
  },
  textArea: {
    minHeight: 82,
    textAlignVertical: 'top',
  },
  submitBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 14,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 8,
  },
  disabledBtn: {
    opacity: 0.65,
  },
  submitText: {
    color: Colors.black,
    fontSize: 15,
    fontWeight: '800',
  },
});
