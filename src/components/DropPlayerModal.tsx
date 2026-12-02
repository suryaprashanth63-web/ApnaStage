import { Ionicons } from '@expo/vector-icons';
import * as Linking from 'expo-linking';
import React from 'react';
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { usePlayer } from '@/context/PlayerContext';
import { Colors } from '@/theme/colors';
import { getDropCover } from '@/theme/media';

interface DropPlayerModalProps {
  visible: boolean;
  onClose: () => void;
  onOpenArtist: (artistId: string) => void;
}

export function DropPlayerModal({
  visible,
  onClose,
  onOpenArtist,
}: DropPlayerModalProps) {
  const { currentDrop, isPlaying, progress, togglePlay, dismissPlayer } =
    usePlayer();

  if (!currentDrop) return null;

  const hasExternalLink =
    Boolean(currentDrop.media_url) &&
    !currentDrop.media_url?.includes('unsplash.com') &&
    !currentDrop.media_url?.includes('stageconnect-media') &&
    !/\.(png|jpg|jpeg|webp)$/i.test(currentDrop.media_url ?? '');

  const currentSec = Math.round(progress * 90);
  const mins = Math.floor(currentSec / 60);
  const secs = String(currentSec % 60).padStart(2, '0');

  return (
    <Modal visible={visible} animationType="slide" transparent={false}>
      <View style={styles.screen}>
        <View style={styles.topBar}>
          <Pressable onPress={onClose} hitSlop={12}>
            <Ionicons name="chevron-down" size={26} color={Colors.textBright} />
          </Pressable>
          <View style={styles.topMid}>
            <Text style={styles.topKicker}>NOW PLAYING RAW DROP</Text>
            <Text style={styles.topLabel} numberOfLines={1}>
              {currentDrop.drop_type.toUpperCase()} • {currentDrop.city}
            </Text>
          </View>
          <Pressable onPress={dismissPlayer} hitSlop={12}>
            <Ionicons name="close" size={22} color={Colors.textMuted} />
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.body}>
          <Image
            source={{
              uri: getDropCover(
                currentDrop.drop_type,
                currentDrop.media_url,
                currentDrop.id
              ),
            }}
            style={styles.artwork}
          />

          <View style={styles.titleBlock}>
            <Text style={styles.title}>{currentDrop.title}</Text>
            <Pressable
              onPress={() => {
                if (currentDrop.artist_id) {
                  onOpenArtist(currentDrop.artist_id);
                }
              }}
            >
              <Text style={styles.artist}>
                {currentDrop.artist_name} • {currentDrop.neighborhood}
                {currentDrop.artist_id ? '  →' : ''}
              </Text>
            </Pressable>
          </View>

          <View style={styles.scrubberWrap}>
            <View style={styles.track}>
              <View style={[styles.fill, { width: `${progress * 100}%` }]} />
            </View>
            <View style={styles.timeRow}>
              <Text style={styles.timeText}>{`${mins}:${secs}`}</Text>
              <Text style={styles.timeText}>01:30</Text>
            </View>
          </View>

          <View style={styles.controlsRow}>
            <View style={styles.sideCtrl}>
              <Ionicons name="flame" size={22} color={Colors.primary} />
              <Text style={styles.sideLabel}>{currentDrop.hypes_count} Hypes</Text>
            </View>

            <Pressable style={styles.playBtn} onPress={togglePlay}>
              <Ionicons
                name={isPlaying ? 'pause' : 'play'}
                size={30}
                color={Colors.black}
              />
            </Pressable>

            <Pressable
              style={styles.sideCtrl}
              onPress={() => {
                if (hasExternalLink && currentDrop.media_url) {
                  const targetUrl = /^https?:\/\//i.test(currentDrop.media_url)
                    ? currentDrop.media_url
                    : `https://${currentDrop.media_url}`;
                  Linking.openURL(targetUrl).catch(() => {});
                } else if (currentDrop.artist_id) {
                  onOpenArtist(currentDrop.artist_id);
                }
              }}
            >
              <Ionicons
                name={hasExternalLink ? 'open-outline' : 'person-outline'}
                size={22}
                color={Colors.textBright}
              />
              <Text style={styles.sideLabel}>
                {hasExternalLink ? 'Open Link' : 'Artist'}
              </Text>
            </Pressable>
          </View>

          <View style={styles.storyCard}>
            <Text style={styles.storyLabel}>BARS / STORY</Text>
            <Text style={styles.storyText}>{currentDrop.description}</Text>
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.background,
    paddingTop: 22,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  topMid: { alignItems: 'center', flex: 1, paddingHorizontal: 10 },
  topKicker: {
    color: Colors.textMuted,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  topLabel: {
    color: Colors.textBright,
    fontSize: 12,
    fontWeight: '800',
    marginTop: 2,
  },
  body: {
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingBottom: 44,
  },
  artwork: {
    width: 280,
    height: 280,
    borderRadius: 16,
    backgroundColor: Colors.surfaceElevated,
    marginTop: 18,
    marginBottom: 24,
  },
  titleBlock: {
    width: '100%',
    gap: 6,
  },
  title: {
    color: Colors.textBright,
    fontSize: 22,
    fontWeight: '900',
  },
  artist: {
    color: Colors.primary,
    fontSize: 14,
    fontWeight: '700',
  },
  scrubberWrap: {
    width: '100%',
    marginTop: 22,
    gap: 8,
  },
  track: {
    height: 4,
    borderRadius: 999,
    backgroundColor: Colors.surfaceTile,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    backgroundColor: Colors.textBright,
    borderRadius: 999,
  },
  timeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  timeText: {
    color: Colors.textMuted,
    fontSize: 11,
    fontWeight: '600',
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    paddingHorizontal: 18,
    marginTop: 22,
  },
  playBtn: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: Colors.textBright,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sideCtrl: {
    alignItems: 'center',
    gap: 4,
    minWidth: 56,
  },
  sideLabel: {
    color: Colors.textSecondary,
    fontSize: 11,
    fontWeight: '700',
  },
  storyCard: {
    width: '100%',
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 18,
    marginTop: 26,
    gap: 8,
  },
  storyLabel: {
    color: Colors.primary,
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1,
  },
  storyText: {
    color: Colors.textBright,
    fontSize: 15,
    lineHeight: 23,
  },
});
