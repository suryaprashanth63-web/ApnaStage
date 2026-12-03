import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useAuth } from '@/context/AuthContext';
import {
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '@/services/stageService';
import { Colors } from '@/theme/colors';
import { NotificationItem } from '@/types/database';

export default function AlertsScreen() {
  const router = useRouter();
  const { user, refreshUnreadCount, exitGuestMode } = useAuth();
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadAlerts = useCallback(
    async (isRefresh = false) => {
      if (!user) {
        setItems([]);
        setLoading(false);
        return;
      }
      try {
        if (isRefresh) setRefreshing(true);
        else setLoading(true);
        const rows = await fetchNotifications(user.id);
        setItems(rows);
        await refreshUnreadCount();
      } catch (err) {
        console.warn('Failed to fetch alerts:', err);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [user, refreshUnreadCount]
  );

  useFocusEffect(
    useCallback(() => {
      loadAlerts(false);
    }, [loadAlerts])
  );

  const handlePressItem = async (item: NotificationItem) => {
    if (!item.is_read) {
      await markNotificationRead(item.id);
      setItems((prev) =>
        prev.map((n) => (n.id === item.id ? { ...n, is_read: true } : n))
      );
      await refreshUnreadCount();
    }
    if (item.booking_id) {
      router.push(`/booking/${item.booking_id}`);
    } else if (item.link_route) {
      router.push(item.link_route as never);
    }
  };

  const handleMarkAll = async () => {
    if (!user) return;
    await markAllNotificationsRead(user.id);
    setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
    await refreshUnreadCount();
  };

  if (!user) {
    return (
      <View style={styles.authGate}>
        <Ionicons
          name="notifications-outline"
          size={48}
          color={Colors.primaryLight}
        />
        <Text style={styles.gateTitle}>Sign in for Alerts</Text>
        <Text style={styles.gateSub}>
          Receive instant alerts for booking requests, counter-offers, and confirmations.
        </Text>
        <Pressable style={styles.gateBtn} onPress={exitGuestMode}>
          <Text style={styles.gateBtnText}>Sign In / Create Account</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <View style={styles.topAction}>
        <Pressable
          style={styles.dmShortcutPill}
          onPress={() => router.push('/(tabs)/messages')}
        >
          <Ionicons name="paper-plane-outline" size={14} color={Colors.primary} />
          <Text style={styles.dmShortcutText}>Direct Messages</Text>
        </Pressable>
        {items.some((n) => !n.is_read) && (
          <Pressable onPress={handleMarkAll}>
            <Text style={styles.markAllText}>Mark all as read</Text>
          </Pressable>
        )}
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadAlerts(true)}
              tintColor={Colors.primaryLight}
            />
          }
          renderItem={({ item }) => (
            <Pressable
              style={[styles.card, !item.is_read && styles.unreadCard]}
              onPress={() => handlePressItem(item)}
            >
              <View style={styles.iconCircle}>
                <Ionicons
                  name={
                    item.title.toLowerCase().includes('confirm')
                      ? 'checkmark-circle-outline'
                      : 'flash-outline'
                  }
                  size={20}
                  color={
                    item.is_read ? Colors.textMuted : Colors.primaryLight
                  }
                />
              </View>
              <View style={{ flex: 1 }}>
                <View style={styles.titleRow}>
                  <Text style={styles.title}>{item.title}</Text>
                  {!item.is_read && <View style={styles.dot} />}
                </View>
                <Text style={styles.body}>{item.body}</Text>
                <Text style={styles.time}>
                  {new Date(item.created_at).toLocaleString()}
                </Text>
              </View>
            </Pressable>
          )}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons
                name="notifications-off-outline"
                size={44}
                color={Colors.textMuted}
              />
              <Text style={styles.emptyTitle}>No alerts yet</Text>
              <Text style={styles.emptySub}>
                Booking updates and negotiation replies will appear here.
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  topAction: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dmShortcutPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.primarySoft,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  dmShortcutText: {
    color: Colors.primary,
    fontSize: 12,
    fontWeight: '800',
  },
  markAllText: {
    color: Colors.primaryLight,
    fontSize: 13,
    fontWeight: '700',
  },
  list: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 100,
  },
  card: {
    flexDirection: 'row',
    gap: 12,
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
  },
  unreadCard: {
    backgroundColor: Colors.surfaceElevated,
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  title: {
    color: Colors.text,
    fontSize: 14,
    fontWeight: '800',
    flex: 1,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.primary,
  },
  body: {
    color: Colors.textSecondary,
    fontSize: 13,
    marginTop: 4,
    lineHeight: 18,
  },
  time: {
    color: Colors.textMuted,
    fontSize: 11,
    marginTop: 6,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  empty: {
    alignItems: 'center',
    paddingVertical: 64,
    gap: 8,
  },
  emptyTitle: {
    color: Colors.text,
    fontSize: 17,
    fontWeight: '700',
  },
  emptySub: {
    color: Colors.textMuted,
    fontSize: 13,
    textAlign: 'center',
    maxWidth: 260,
  },
  authGate: {
    flex: 1,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 12,
  },
  gateTitle: {
    color: Colors.text,
    fontSize: 20,
    fontWeight: '800',
  },
  gateSub: {
    color: Colors.textMuted,
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  gateBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 13,
    borderRadius: 12,
    marginTop: 6,
  },
  gateBtnText: {
    color: Colors.black,
    fontWeight: '800',
    fontSize: 14,
  },
});
