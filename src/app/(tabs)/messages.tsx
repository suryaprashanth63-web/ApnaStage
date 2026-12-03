import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SetupBanner } from '@/components/SetupBanner';
import { useAuth } from '@/context/AuthContext';
import { fetchArtists, fetchChatThreads } from '@/services/stageService';
import { Colors, formatActiveStatus } from '@/theme/colors';
import { getArtistElementImage } from '@/theme/media';
import { Artist, ChatThreadSummary } from '@/types/database';

export default function MessagesInboxScreen() {
  const router = useRouter();
  const { user, exitGuestMode, refreshUnreadCount } = useAuth();

  const [threads, setThreads] = useState<ChatThreadSummary[]>([]);
  const [artists, setArtists] = useState<Artist[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadInbox = useCallback(
    async (isRefresh = false) => {
      if (!user) {
        setLoading(false);
        return;
      }
      try {
        if (isRefresh) setRefreshing(true);
        else setLoading(true);
        const [th, art] = await Promise.all([
          fetchChatThreads(user.id),
          fetchArtists(),
        ]);
        setThreads(th);
        setArtists(art.filter((a) => a.user_id && a.user_id !== user.id));
        await refreshUnreadCount();
      } catch (err) {
        console.warn('Error loading DM inbox:', err);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [user, refreshUnreadCount]
  );

  useFocusEffect(
    useCallback(() => {
      loadInbox(false);
    }, [loadInbox])
  );

  const filteredThreads = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return threads;
    return threads.filter(
      (t) =>
        t.otherName.toLowerCase().includes(q) ||
        t.lastMessage.toLowerCase().includes(q)
    );
  }, [threads, search]);

  const filteredArtists = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return artists;
    return artists.filter(
      (a) =>
        a.stage_name.toLowerCase().includes(q) ||
        a.city.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q)
    );
  }, [artists, search]);

  if (!user) {
    return (
      <View style={styles.authGate}>
        <SetupBanner />
        <Ionicons name="paper-plane-outline" size={50} color={Colors.primary} />
        <Text style={styles.gateTitle}>Sign in for Direct Messages</Text>
        <Text style={styles.gateSub}>
          Chat 1-on-1 with artists, send audio clips, share tracks & photos, and lock in collabs.
        </Text>
        <Pressable style={styles.gateBtn} onPress={exitGuestMode}>
          <Text style={styles.gateBtnText}>Sign In / Create Account</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <View style={styles.searchWrap}>
        <Ionicons name="search" size={16} color={Colors.textMuted} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search messages or artists..."
          placeholderTextColor={Colors.textMuted}
          value={search}
          onChangeText={setSearch}
        />
        {search.length > 0 && (
          <Pressable onPress={() => setSearch('')} hitSlop={8}>
            <Ionicons name="close-circle" size={17} color={Colors.textMuted} />
          </Pressable>
        )}
      </View>

      {filteredArtists.length > 0 && (
        <View style={styles.activeStrip}>
          <Text style={styles.stripHeading}>ARTISTS ON APNASTAGE</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.storyRow}
          >
            {filteredArtists.map((artist) => {
              const status = formatActiveStatus(
                artist.last_active_at,
                artist.updated_at
              );
              return (
                <Pressable
                  key={artist.id}
                  style={styles.storyItem}
                  onPress={() => {
                    if (artist.user_id) router.push(`/chat/${artist.user_id}`);
                  }}
                >
                  <View style={styles.storyAvatarWrap}>
                    <Image
                      source={{
                        uri: getArtistElementImage(
                          artist.category,
                          artist.avatar_url || artist.cover_url,
                          artist.id
                        ),
                      }}
                      style={styles.storyAvatar}
                    />
                    {status.isOnline && <View style={styles.onlineDot} />}
                  </View>
                  <Text style={styles.storyName} numberOfLines={1}>
                    {artist.stage_name}
                  </Text>
                  <Text style={styles.storyStatus} numberOfLines={1}>
                    {status.isOnline ? 'Active' : status.label.replace('Active ', '')}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      )}

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      ) : (
        <FlatList
          data={filteredThreads}
          keyExtractor={(item) => item.otherUserId}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadInbox(true)}
              tintColor={Colors.primary}
            />
          }
          renderItem={({ item }) => {
            const active = formatActiveStatus(item.otherLastActiveAt);
            return (
              <Pressable
                style={styles.threadCard}
                onPress={() => router.push(`/chat/${item.otherUserId}`)}
              >
                <View style={styles.avatarWrap}>
                  <Image
                    source={{
                      uri: getArtistElementImage(
                        item.otherCategory,
                        item.otherAvatarUrl,
                        item.otherArtistId ?? item.otherUserId
                      ),
                    }}
                    style={styles.avatar}
                  />
                  {active.isOnline && <View style={styles.onlineDotSm} />}
                </View>

                <View style={styles.mid}>
                  <View style={styles.topRow}>
                    <Text style={styles.name} numberOfLines={1}>
                      {item.otherName}
                    </Text>
                    <Text style={styles.time}>
                      {active.isOnline
                        ? 'Active now'
                        : new Date(item.lastTimestamp).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                    </Text>
                  </View>
                  <Text
                    style={[
                      styles.preview,
                      item.unreadCount > 0 && styles.previewUnread,
                    ]}
                    numberOfLines={1}
                  >
                    {item.lastMessage}
                  </Text>
                </View>

                {item.unreadCount > 0 ? (
                  <View style={styles.unreadBadge}>
                    <Text style={styles.unreadText}>{item.unreadCount}</Text>
                  </View>
                ) : (
                  <Ionicons
                    name="camera-outline"
                    size={19}
                    color={Colors.textMuted}
                  />
                )}
              </Pressable>
            );
          }}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons
                name="paper-plane-outline"
                size={46}
                color={Colors.textMuted}
              />
              <Text style={styles.emptyTitle}>No direct messages yet</Text>
              <Text style={styles.emptySub}>
                Tap any artist above or visit a profile to send a DM, photo, audio note, or track share.
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  searchWrap: {
    marginHorizontal: 14,
    marginTop: 10,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.surfaceElevated,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  searchInput: { flex: 1, color: Colors.textBright, fontSize: 14, padding: 0 },
  activeStrip: {
    paddingTop: 4,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderSubtle,
  },
  stripHeading: {
    color: Colors.textMuted,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.7,
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  storyRow: { paddingHorizontal: 16, gap: 14 },
  storyItem: { width: 68, alignItems: 'center', gap: 3 },
  storyAvatarWrap: { position: 'relative' },
  storyAvatar: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  onlineDot: {
    position: 'absolute',
    right: 1,
    bottom: 1,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: Colors.success,
    borderWidth: 2,
    borderColor: Colors.background,
  },
  storyName: { color: Colors.textBright, fontSize: 11, fontWeight: '800' },
  storyStatus: { color: Colors.textMuted, fontSize: 10 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  list: { padding: 14, paddingBottom: 110 },
  threadCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 12,
    marginBottom: 8,
  },
  avatarWrap: { position: 'relative' },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: Colors.surfaceElevated,
  },
  onlineDotSm: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 13,
    height: 13,
    borderRadius: 6.5,
    backgroundColor: Colors.success,
    borderWidth: 2,
    borderColor: Colors.surface,
  },
  mid: { flex: 1, minWidth: 0, gap: 3 },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  name: { color: Colors.textBright, fontSize: 15, fontWeight: '800', flex: 1 },
  time: { color: Colors.textMuted, fontSize: 11 },
  preview: { color: Colors.textSecondary, fontSize: 13 },
  previewUnread: { color: Colors.textBright, fontWeight: '800' },
  unreadBadge: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  unreadText: { color: Colors.black, fontSize: 11, fontWeight: '900' },
  empty: { alignItems: 'center', paddingVertical: 64, gap: 8 },
  emptyTitle: { color: Colors.textBright, fontSize: 17, fontWeight: '800' },
  emptySub: {
    color: Colors.textMuted,
    fontSize: 13,
    textAlign: 'center',
    maxWidth: 260,
    lineHeight: 19,
  },
  authGate: {
    flex: 1,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 12,
  },
  gateTitle: { color: Colors.ghost, fontSize: 20, fontWeight: '800' },
  gateSub: { color: Colors.textMuted, fontSize: 14, textAlign: 'center', lineHeight: 20 },
  gateBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 13,
    borderRadius: 12,
    marginTop: 6,
  },
  gateBtnText: { color: Colors.black, fontWeight: '900', fontSize: 14 },
});
