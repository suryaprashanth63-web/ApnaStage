import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Colors, formatINR } from '@/theme/colors';
import { getArtistElementImage } from '@/theme/media';
import { Artist } from '@/types/database';

interface ArtistCardProps {
  artist: Artist;
  onPress: () => void;
}

export function ArtistCard({ artist, onPress }: ArtistCardProps) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
    >
      <Image
        source={{
          uri: getArtistElementImage(
            artist.category,
            artist.avatar_url || artist.cover_url,
            artist.id
          ),
        }}
        style={styles.thumb}
      />

      <View style={styles.mid}>
        <View style={styles.nameRow}>
          <Text style={styles.name} numberOfLines={1}>
            {artist.stage_name}
          </Text>
          <Ionicons name="checkmark-circle" size={14} color={Colors.primary} />
        </View>

        <Text style={styles.meta} numberOfLines={1}>
          {artist.category}  •  {artist.city}  •  {formatINR(artist.base_price)}
        </Text>

        {!!artist.tagline && (
          <Text style={styles.tagline} numberOfLines={1}>
            {artist.tagline}
          </Text>
        )}
      </View>

      <View style={styles.ratingBadge}>
        <Ionicons name="star" size={11} color={Colors.primary} />
        <Text style={styles.ratingText}>
          {Number(artist.rating || 4.8).toFixed(1)}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Colors.surface,
    borderRadius: 12,
    padding: 10,
    marginBottom: 8,
  },
  rowPressed: { opacity: 0.85 },
  thumb: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: Colors.surfaceElevated,
  },
  mid: { flex: 1, minWidth: 0, gap: 3 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  name: {
    flexShrink: 1,
    minWidth: 0,
    color: Colors.textBright,
    fontSize: 15,
    fontWeight: '800',
  },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: Colors.surfaceElevated,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  ratingText: { color: Colors.textBright, fontSize: 11, fontWeight: '800' },
  meta: { color: Colors.textSecondary, fontSize: 12, fontWeight: '600' },
  tagline: { color: Colors.textMuted, fontSize: 11 },
});
