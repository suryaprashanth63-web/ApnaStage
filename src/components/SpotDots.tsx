import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Colors } from '@/theme/colors';

export function SpotDots({
  filled,
  max,
}: {
  filled: number;
  max: number;
}) {
  const totalShown = Math.min(8, Math.max(2, max));
  const filledShown = Math.min(totalShown, Math.max(0, filled));
  const spotsLeft = Math.max(0, max - filled);

  return (
    <View style={styles.wrap}>
      <View style={styles.dotsRow}>
        {Array.from({ length: totalShown }).map((_, i) => {
          const isFilled = i < filledShown;
          return (
            <View
              key={i}
              style={[
                styles.dot,
                isFilled ? styles.dotFilled : styles.dotOpen,
              ]}
            >
              <Ionicons
                name={isFilled ? 'person' : 'add'}
                size={10}
                color={isFilled ? Colors.black : Colors.textSecondary}
              />
            </View>
          );
        })}
        {max > totalShown && (
          <Text style={styles.moreText}>+{max - totalShown}</Text>
        )}
      </View>
      <Text
        style={[
          styles.label,
          spotsLeft === 0 && { color: Colors.danger },
        ]}
      >
        {spotsLeft > 0 ? `${spotsLeft} open` : 'Full'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  dot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotFilled: {
    backgroundColor: Colors.bieber,
  },
  dotOpen: {
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: Colors.mauve,
  },
  moreText: {
    color: Colors.mauve,
    fontSize: 11,
    fontWeight: '700',
  },
  label: {
    color: Colors.success,
    fontSize: 12,
    fontWeight: '800',
  },
});
