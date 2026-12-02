import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Colors } from '@/theme/colors';

export type SpotlightAction = 'jams' | 'drops' | 'crews' | 'stages';

interface SpotlightItem {
  key: SpotlightAction;
  tag: string;
  title: string;
  subtitle: string;
  image: string;
  icon: keyof typeof Ionicons.glyphMap;
}

const SPOTLIGHTS: SpotlightItem[] = [
  {
    key: 'jams',
    tag: '01 • PLAYO JAMS',
    title: 'Jam & Beatbox Nearby',
    subtitle: 'Join open cyphers & circles with local artists',
    image:
      'https://images.unsplash.com/photo-1514320291840-2e0a9bf2a9ae?auto=format&fit=crop&w=600&q=80',
    icon: 'people-outline',
  },
  {
    key: 'drops',
    tag: '02 • RAW DROPS',
    title: 'Drop & Get Co-Signed',
    subtitle: 'Post raw bars or beats & get spotted by mentors',
    image:
      'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=600&q=80',
    icon: 'flame-outline',
  },
  {
    key: 'crews',
    tag: '03 • CREW + STUDIO',
    title: 'Build Crew & Record',
    subtitle: 'Turn street jammers into a team & book studio',
    image:
      'https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?auto=format&fit=crop&w=600&q=80',
    icon: 'disc-outline',
  },
  {
    key: 'stages',
    tag: '04 • APNA STAGE',
    title: 'Own the Main Stage',
    subtitle: 'Pitch for open mics, battles & paid shows',
    image:
      'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=600&q=80',
    icon: 'mic-outline',
  },
];

export function SpotlightCarousel({
  onSelect,
}: {
  onSelect: (action: SpotlightAction) => void;
}) {
  return (
    <View style={styles.wrap}>
      <View style={styles.headRow}>
        <Text style={styles.heading}>Your Journey on ApnaStage</Text>
        <Text style={styles.sub}>Swipe</Text>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
      >
        {SPOTLIGHTS.map((item) => (
          <Pressable
            key={item.key}
            style={({ pressed }) => [styles.card, pressed && { opacity: 0.9 }]}
            onPress={() => onSelect(item.key)}
          >
            <Image source={{ uri: item.image }} style={styles.art} />
            <View style={styles.body}>
              <View style={styles.tagRow}>
                <Text style={styles.tag}>{item.tag}</Text>
                <Ionicons name={item.icon} size={13} color={Colors.bieber} />
              </View>
              <Text style={styles.title} numberOfLines={1}>
                {item.title}
              </Text>
              <Text style={styles.subtitle} numberOfLines={2}>
                {item.subtitle}
              </Text>
            </View>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: 18 },
  headRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  heading: { color: Colors.textBright, fontSize: 16, fontWeight: '800' },
  sub: { color: Colors.bieber, fontSize: 12, fontWeight: '700' },
  row: { gap: 12, paddingRight: 8 },
  card: {
    width: 174,
    backgroundColor: Colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    overflow: 'hidden',
  },
  art: {
    width: '100%',
    height: 112,
    backgroundColor: Colors.surfaceElevated,
  },
  body: {
    padding: 10,
    gap: 3,
  },
  tagRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  tag: {
    color: Colors.bieber,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  title: {
    color: Colors.textBright,
    fontSize: 13,
    fontWeight: '800',
    marginTop: 2,
  },
  subtitle: {
    color: Colors.textMuted,
    fontSize: 11,
    lineHeight: 15,
  },
});
