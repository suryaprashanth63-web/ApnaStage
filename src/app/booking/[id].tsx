import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBadge } from '@/components/StatusBadge';
import { useAuth } from '@/context/AuthContext';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import {
  fetchBookingById,
  fetchBookingMessages,
  sendNegotiationMessage,
  updateBookingStatus,
} from '@/services/stageService';
import { Colors, formatINR } from '@/theme/colors';
import { Booking, BookingMessage, BookingStatus } from '@/types/database';

export default function BookingNegotiationScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { user, profile } = useAuth();

  const [booking, setBooking] = useState<Booking | null>(null);
  const [messages, setMessages] = useState<BookingMessage[]>([]);
  const [messageText, setMessageText] = useState('');
  const [counterOffer, setCounterOffer] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  const loadData = useCallback(async () => {
    if (!id) return;
    try {
      const [b, msgs] = await Promise.all([
        fetchBookingById(id),
        fetchBookingMessages(id),
      ]);
      setBooking(b);
      setMessages(msgs);
    } catch (err) {
      console.warn('Error loading booking:', err);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    Promise.resolve().then(() => loadData());
  }, [loadData]);

  useEffect(() => {
    if (!id || !isSupabaseConfigured) return;

    const channel = supabase
      .channel(`booking-${id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'booking_messages',
          filter: `booking_id=eq.${id}`,
        },
        () => {
          loadData();
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'bookings',
          filter: `id=eq.${id}`,
        },
        () => {
          loadData();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [id, loadData]);

  const handleSend = async () => {
    if (!booking || !user || !profile) return;
    const cleanOffer = counterOffer.trim()
      ? Number(counterOffer.replace(/[^0-9]/g, ''))
      : null;

    if (!messageText.trim() && !cleanOffer) return;

    const finalMsg =
      messageText.trim() ||
      `Proposed a counter-offer of ${formatINR(cleanOffer ?? 0)}.`;

    try {
      setSending(true);
      await sendNegotiationMessage({
        booking,
        senderId: user.id,
        senderName: profile.full_name,
        senderRole:
          user.id === booking.organizer_id ? 'organizer' : 'artist',
        message: finalMsg,
        offerAmount: cleanOffer,
      });
      setMessageText('');
      setCounterOffer('');
      await loadData();
    } catch (err: unknown) {
      Alert.alert(
        'Send Error',
        err instanceof Error ? err.message : 'Could not send reply.'
      );
    } finally {
      setSending(false);
    }
  };

  const handleStatusChange = async (nextStatus: BookingStatus) => {
    if (!booking || !user || !profile) return;
    try {
      setSending(true);
      await updateBookingStatus({
        booking,
        status: nextStatus,
        actorId: user.id,
        actorName: profile.full_name,
      });
      await loadData();
    } catch (err: unknown) {
      Alert.alert(
        'Update Error',
        err instanceof Error ? err.message : 'Status update failed.'
      );
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  if (!booking) {
    return (
      <View style={styles.center}>
        <Text style={styles.notFound}>Booking not found.</Text>
      </View>
    );
  }

  const isArtistParticipant = Boolean(
    user && booking.artist_user_id === user.id
  );
  const isOrganizerParticipant = Boolean(
    user && booking.organizer_id === user.id
  );
  const isFinalized =
    booking.status === 'confirmed' ||
    booking.status === 'declined' ||
    booking.status === 'cancelled';

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={90}
    >
      <View style={styles.summaryCard}>
        <View style={styles.summaryTop}>
          <View style={{ flex: 1 }}>
            <Text style={styles.eventTitle}>{booking.event_title}</Text>
            <Text style={styles.participants}>
              {booking.artist?.stage_name ?? 'Artist'} •{' '}
              {booking.organizer?.full_name ?? 'Organizer'}
            </Text>
          </View>
          <StatusBadge status={booking.status} />
        </View>

        <View style={styles.detailsRow}>
          <Text style={styles.detailItem}>📅 {booking.event_date}</Text>
          <Text style={styles.detailItem}>📍 {booking.venue}</Text>
        </View>

        <View style={styles.offerRow}>
          <View>
            <Text style={styles.offerLabel}>Initial Offer</Text>
            <Text style={styles.initialOffer}>
              {formatINR(booking.initial_offer)}
            </Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={styles.offerLabel}>Current Offer</Text>
            <Text style={styles.currentOffer}>
              {formatINR(booking.current_offer)}
            </Text>
          </View>
        </View>

        {!isFinalized && (
          <View style={styles.decisionRow}>
            {isArtistParticipant && (
              <>
                <Pressable
                  style={[styles.decisionBtn, styles.confirmBtn]}
                  onPress={() => handleStatusChange('confirmed')}
                  disabled={sending}
                >
                  <Ionicons name="checkmark-circle" size={16} color={Colors.white} />
                  <Text style={styles.decisionText}>Confirm Booking</Text>
                </Pressable>
                <Pressable
                  style={[styles.decisionBtn, styles.declineBtn]}
                  onPress={() => handleStatusChange('declined')}
                  disabled={sending}
                >
                  <Ionicons name="close-circle" size={16} color={Colors.danger} />
                  <Text style={[styles.decisionText, { color: Colors.danger }]}>
                    Decline
                  </Text>
                </Pressable>
              </>
            )}

            {isOrganizerParticipant && !isArtistParticipant && (
              <>
                <Pressable
                  style={[styles.decisionBtn, styles.confirmBtn]}
                  onPress={() => handleStatusChange('confirmed')}
                  disabled={sending}
                >
                  <Ionicons name="checkmark-circle" size={16} color={Colors.white} />
                  <Text style={styles.decisionText}>Lock Final Offer</Text>
                </Pressable>
                <Pressable
                  style={[styles.decisionBtn, styles.declineBtn]}
                  onPress={() => handleStatusChange('cancelled')}
                  disabled={sending}
                >
                  <Text style={[styles.decisionText, { color: Colors.danger }]}>
                    Cancel
                  </Text>
                </Pressable>
              </>
            )}
          </View>
        )}
      </View>

      <FlatList
        data={messages}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.chatList}
        renderItem={({ item }) => {
          const isMine = user?.id === item.sender_id;
          return (
            <View
              style={[
                styles.msgBubble,
                isMine ? styles.myBubble : styles.theirBubble,
              ]}
            >
              <Text style={styles.msgSender}>
                {item.sender_name} ({item.sender_role})
              </Text>
              {item.offer_amount !== null && (
                <View style={styles.offerTag}>
                  <Text style={styles.offerTagText}>
                    Offer: {formatINR(item.offer_amount)}
                  </Text>
                </View>
              )}
              <Text style={styles.msgText}>{item.message}</Text>
              <Text style={styles.msgTime}>
                {new Date(item.created_at).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </Text>
            </View>
          );
        }}
        ListEmptyComponent={
          <Text style={styles.emptyChat}>
            No negotiation messages yet. Send a message or counter-offer below.
          </Text>
        }
      />

      {!isFinalized && (
        <View
          style={[
            styles.composer,
            { paddingBottom: Math.max(insets.bottom, 18) + 8 },
          ]}
        >
          <TextInput
            style={styles.offerInput}
            placeholder="Counter-offer ₹ (optional)"
            placeholderTextColor={Colors.textMuted}
            keyboardType="numeric"
            value={counterOffer}
            onChangeText={setCounterOffer}
          />
          <View style={styles.msgInputRow}>
            <TextInput
              style={styles.msgInput}
              placeholder="Write a message or terms..."
              placeholderTextColor={Colors.textMuted}
              value={messageText}
              onChangeText={setMessageText}
            />
            <Pressable
              style={styles.sendBtn}
              onPress={handleSend}
              disabled={sending}
            >
              {sending ? (
                <ActivityIndicator size="small" color={Colors.black} />
              ) : (
                <Ionicons name="send" size={18} color={Colors.black} />
              )}
            </Pressable>
          </View>
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  center: {
    flex: 1,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notFound: {
    color: Colors.textMuted,
    fontSize: 15,
  },
  summaryCard: {
    margin: 14,
    backgroundColor: Colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 14,
    gap: 10,
  },
  summaryTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  eventTitle: {
    color: Colors.text,
    fontSize: 17,
    fontWeight: '800',
  },
  participants: {
    color: Colors.primaryLight,
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  detailsRow: {
    gap: 3,
  },
  detailItem: {
    color: Colors.textSecondary,
    fontSize: 12,
  },
  offerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  offerLabel: {
    color: Colors.textMuted,
    fontSize: 11,
  },
  initialOffer: {
    color: Colors.textSecondary,
    fontSize: 15,
    fontWeight: '700',
  },
  currentOffer: {
    color: Colors.accent,
    fontSize: 18,
    fontWeight: '900',
  },
  decisionRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
  decisionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
  },
  confirmBtn: {
    backgroundColor: Colors.success,
  },
  declineBtn: {
    backgroundColor: Colors.dangerSoft,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.35)',
  },
  decisionText: {
    color: Colors.white,
    fontSize: 13,
    fontWeight: '800',
  },
  chatList: {
    paddingHorizontal: 14,
    paddingBottom: 16,
  },
  msgBubble: {
    maxWidth: '84%',
    borderRadius: 14,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
  },
  myBubble: {
    alignSelf: 'flex-end',
    backgroundColor: Colors.primarySoft,
    borderColor: Colors.primaryDark,
  },
  theirBubble: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
  },
  msgSender: {
    color: Colors.primaryLight,
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 4,
  },
  offerTag: {
    backgroundColor: Colors.accentSoft,
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginBottom: 5,
  },
  offerTagText: {
    color: Colors.accent,
    fontSize: 12,
    fontWeight: '800',
  },
  msgText: {
    color: Colors.text,
    fontSize: 14,
    lineHeight: 19,
  },
  msgTime: {
    color: Colors.textMuted,
    fontSize: 10,
    marginTop: 5,
    alignSelf: 'flex-end',
  },
  emptyChat: {
    color: Colors.textMuted,
    textAlign: 'center',
    marginTop: 28,
    fontSize: 13,
  },
  composer: {
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    padding: 12,
    gap: 8,
  },
  offerInput: {
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    color: Colors.accent,
    fontWeight: '700',
    fontSize: 13,
  },
  msgInputRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  msgInput: {
    flex: 1,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    color: Colors.text,
    fontSize: 14,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
