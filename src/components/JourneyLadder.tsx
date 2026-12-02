import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Colors } from '@/theme/colors';
import { JourneyProgress } from '@/types/database';

export function JourneyLadder({ journey }: { journey: JourneyProgress }) {
  const steps = [
    {
      num: '1',
      title: 'Street / Raw Drop',
      sub: 'Post a drop or join an open jam',
      done: journey.streetDone,
      icon: 'mic-outline' as const,
    },
    {
      num: '2',
      title: 'Co-Signed',
      sub: 'Recognized by a Mentor or Scout',
      done: journey.coSignedDone,
      icon: 'ribbon-outline' as const,
    },
    {
      num: '3',
      title: 'Crew & Studio',
      sub: 'Team up & pitch a Studio Session',
      done: journey.crewStudioDone,
      icon: 'people-outline' as const,
    },
    {
      num: '4',
      title: 'Main Stage',
      sub: 'Apna Time Aayega — live show!',
      done: journey.mainStageDone,
      icon: 'flame-outline' as const,
    },
  ];

  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <View>
          <Text style={styles.kicker}>APNA TIME AAYEGA JOURNEY</Text>
          <Text style={styles.heading}>{journey.currentLabel}</Text>
        </View>
        <View style={styles.scoreBadge}>
          <Text style={styles.scoreText}>{journey.completedCount}/4</Text>
        </View>
      </View>

      <View style={styles.progressTrack}>
        <View
          style={[
            styles.progressFill,
            { width: `${Math.max(8, (journey.completedCount / 4) * 100)}%` },
          ]}
        />
      </View>

      <View style={styles.list}>
        {steps.map((s) => (
          <View key={s.num} style={styles.stepRow}>
            <View style={[styles.stepDot, s.done && styles.stepDotDone]}>
              <Ionicons
                name={s.done ? 'checkmark' : s.icon}
                size={14}
                color={s.done ? Colors.black : Colors.mauve}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.stepTitle, s.done && styles.stepTitleDone]}>
                {s.num}. {s.title}
              </Text>
              <Text style={styles.stepSub}>{s.sub}</Text>
            </View>
            {s.done && <Text style={styles.unlocked}>UNLOCKED</Text>}
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  kicker: {
    color: Colors.primary,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1,
  },
  heading: {
    color: Colors.textBright,
    fontSize: 17,
    fontWeight: '900',
    marginTop: 2,
  },
  scoreBadge: {
    backgroundColor: Colors.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  scoreText: {
    color: Colors.primary,
    fontSize: 12,
    fontWeight: '900',
  },
  progressTrack: {
    height: 5,
    backgroundColor: Colors.surfaceElevated,
    borderRadius: 999,
    marginTop: 12,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: Colors.primary,
    borderRadius: 999,
  },
  list: {
    marginTop: 14,
    gap: 10,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  stepDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepDotDone: {
    backgroundColor: Colors.primary,
  },
  stepTitle: {
    color: Colors.textSecondary,
    fontSize: 13,
    fontWeight: '700',
  },
  stepTitleDone: {
    color: Colors.textBright,
    fontWeight: '800',
  },
  stepSub: {
    color: Colors.textMuted,
    fontSize: 11,
  },
  unlocked: {
    color: Colors.volt,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
});
