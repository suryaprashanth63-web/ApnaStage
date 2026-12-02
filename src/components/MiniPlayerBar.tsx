import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { DropPlayerModal } from '@/components/DropPlayerModal';
import { usePlayer } from '@/context/PlayerContext';
import { Colors } from '@/theme/colors';
import { getDropCover } from '@/theme/media';

export function MiniPlayerBar({ bottomOffset }: { bottomOffset: number }) {
  const router = useRouter();
  const {
    currentDrop,
    isPlaying,
    isBuffering,
    progress,
    expanded,
    togglePlay,
    openExpanded,
    closeExpanded,
  } = usePlayer();

  if (!currentDrop) return null;

  return (
    <>
      <View style={[styles.wrap, { bottom: bottomOffset + 8 }]}>
        <Pressable style={styles.bar} onPress={openExpanded}>
          <Image
            source={{
              uri: getDropCover(
                currentDrop.drop_type,
                currentDrop.media_url,
                currentDrop.id
              ),
            }}
            style={styles.art}
          />
          <View style={styles.meta}>
            <Text style={styles.title} numberOfLines={1}>
              {currentDrop.title}
            </Text>
            <Text style={styles.artist} numberOfLines={1}>
              {isBuffering
                ? `Loading audio • ${currentDrop.artist_name}`
                : `${currentDrop.artist_name} • ${currentDrop.drop_type.toUpperCase()}`}
            </Text>
          </View>
          <Pressable
            style={styles.playBtn}
            onPress={(e) => {
              e.stopPropagation();
              togglePlay();
            }}
            hitSlop={10}
          >
            <Ionicons
              name={isPlaying ? 'pause' : 'play'}
              size={20}
              color={Colors.textBright}
            />
          </Pressable>
        </Pressable>

        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressFill,
              { width: `${Math.min(100, progress * 100)}%` },
            ]}
          />
        </View>
      </View>

      <DropPlayerModal
        visible={expanded}
        onClose={closeExpanded}
        onOpenArtist={(artistId) => {
          closeExpanded();
          router.push(`/artist/${artistId}`);
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 10,
    right: 10,
    backgroundColor: Colors.surfaceElevated,
    borderRadius: 12,
    overflow: 'hidden',
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.45,
    shadowRadius: 10,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  art: {
    width: 42,
    height: 42,
    borderRadius: 8,
    backgroundColor: Colors.surfaceTile,
  },
  meta: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  title: {
    color: Colors.textBright,
    fontSize: 13,
    fontWeight: '800',
  },
  artist: {
    color: Colors.primary,
    fontSize: 11,
    fontWeight: '700',
  },
  playBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressTrack: {
    height: 2.5,
    backgroundColor: 'rgba(255,255,255,0.1)',
    width: '100%',
  },
  progressFill: {
    height: '100%',
    backgroundColor: Colors.primary,
  },
});
