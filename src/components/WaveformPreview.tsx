import { Ionicons } from '@expo/vector-icons';
import * as Linking from 'expo-linking';
import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Colors } from '@/theme/colors';

const BASE_BARS = [35, 68, 52, 88, 42, 95, 60, 78, 48, 86, 62, 44, 90, 56, 72, 40];

export function WaveformPreview({
  label,
  externalUrl,
}: {
  label: string;
  externalUrl?: string | null;
}) {
  const [playing, setPlaying] = useState(false);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => {
      setTick((t) => (t + 1) % BASE_BARS.length);
    }, 180);
    return () => clearInterval(id);
  }, [playing]);

  const hasExternalLink =
    Boolean(externalUrl) &&
    !externalUrl?.includes('unsplash.com') &&
    !externalUrl?.includes('stageconnect-media') &&
    !/\.(png|jpg|jpeg|webp)$/i.test(externalUrl ?? '');

  return (
    <View style={styles.box}>
      <Pressable
        style={[styles.playBtn, playing && styles.playBtnActive]}
        onPress={() => setPlaying((p) => !p)}
      >
        <Ionicons
          name={playing ? 'pause' : 'play'}
          size={16}
          color={Colors.black}
        />
      </Pressable>

      <View style={styles.mid}>
        <Text style={styles.title} numberOfLines={1}>
          {playing ? 'Previewing beat/flow...' : label}
        </Text>
        <View style={styles.barsRow}>
          {BASE_BARS.map((h, i) => {
            const activeIdx = playing ? (i + tick) % BASE_BARS.length : i;
            const heightPct = playing ? BASE_BARS[activeIdx] : h;
            const lit = playing && i <= (tick % BASE_BARS.length);
            return (
              <View
                key={i}
                style={[
                  styles.bar,
                  {
                    height: Math.max(6, Math.round((heightPct / 100) * 22)),
                    backgroundColor: lit ? Colors.bieber : Colors.graphite,
                  },
                ]}
              />
            );
          })}
        </View>
      </View>

      {hasExternalLink && externalUrl && (
        <Pressable
          style={styles.extBtn}
          onPress={() => Linking.openURL(externalUrl)}
          hitSlop={8}
        >
          <Ionicons name="open-outline" size={16} color={Colors.mauve} />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.graphite,
    borderRadius: 14,
    paddingHorizontal: 11,
    paddingVertical: 9,
    marginTop: 10,
  },
  playBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Colors.bieber,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playBtnActive: {
    backgroundColor: Colors.primaryDark,
  },
  mid: { flex: 1, gap: 5 },
  title: { color: Colors.mauve, fontSize: 11, fontWeight: '700' },
  barsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    height: 22,
  },
  bar: {
    flex: 1,
    borderRadius: 99,
  },
  extBtn: {
    padding: 6,
    borderRadius: 8,
    backgroundColor: Colors.surfaceElevated,
  },
});
