import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CITIES, Colors } from '@/theme/colors';

interface CityFilterModalProps {
  visible: boolean;
  selectedCity: string;
  onSelect: (city: string) => void;
  onClose: () => void;
  extraCities?: string[];
}

export function CityFilterModal({
  visible,
  selectedCity,
  onSelect,
  onClose,
  extraCities = [],
}: CityFilterModalProps) {
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');

  const allOptions = useMemo(() => {
    const merged = Array.from(
      new Set([
        ...CITIES,
        ...extraCities.map((c) => c.trim()).filter(Boolean),
      ])
    );
    const q = query.trim().toLowerCase();
    if (!q) return merged;
    return merged.filter((c) => c.toLowerCase().includes(q));
  }, [query, extraCities]);

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <Pressable style={styles.overlay} onPress={onClose}>
        <Pressable
          style={[
            styles.sheet,
            { paddingBottom: Math.max(insets.bottom, 26) + 12 },
          ]}
          onPress={(e) => e.stopPropagation()}
        >
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>Filter by City / Location</Text>
              <Text style={styles.sub}>Pick a city or show artists across all locations</Text>
            </View>
            <Pressable onPress={onClose} hitSlop={10}>
              <Ionicons name="close" size={24} color={Colors.ghost} />
            </Pressable>
          </View>

          <View style={styles.searchBox}>
            <Ionicons name="search" size={16} color={Colors.textMuted} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search city or state..."
              placeholderTextColor={Colors.textMuted}
              value={query}
              onChangeText={setQuery}
            />
            {query.length > 0 && (
              <Pressable onPress={() => setQuery('')} hitSlop={8}>
                <Ionicons name="close-circle" size={16} color={Colors.textMuted} />
              </Pressable>
            )}
          </View>

          <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
            {allOptions.map((city) => {
              const active = selectedCity.toLowerCase() === city.toLowerCase();
              return (
                <Pressable
                  key={city}
                  style={[styles.optionRow, active && styles.optionRowActive]}
                  onPress={() => {
                    onSelect(city);
                    setQuery('');
                    onClose();
                  }}
                >
                  <View style={styles.optionLeft}>
                    <Ionicons
                      name={city === 'All Cities' ? 'globe-outline' : 'location-outline'}
                      size={17}
                      color={active ? Colors.primary : Colors.textSecondary}
                    />
                    <Text style={[styles.optionText, active && styles.optionTextActive]}>
                      {city}
                    </Text>
                  </View>
                  {active && (
                    <Ionicons name="checkmark-circle" size={19} color={Colors.primary} />
                  )}
                </Pressable>
              );
            })}
            {allOptions.length === 0 && (
              <Pressable
                style={styles.optionRow}
                onPress={() => {
                  onSelect(query.trim());
                  setQuery('');
                  onClose();
                }}
              >
                <View style={styles.optionLeft}>
                  <Ionicons name="location-outline" size={17} color={Colors.primary} />
                  <Text style={styles.optionText}>{`Filter by "${query.trim()}"`}</Text>
                </View>
              </Pressable>
            )}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(9,9,11,0.82)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 18,
    gap: 12,
    maxHeight: '72%',
    borderTopWidth: 1,
    borderColor: Colors.border,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
  },
  title: { color: Colors.textBright, fontSize: 17, fontWeight: '900' },
  sub: { color: Colors.textMuted, fontSize: 12, marginTop: 2 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.background,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  searchInput: { flex: 1, color: Colors.textBright, fontSize: 14, padding: 0 },
  list: { maxHeight: 340 },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 12,
    marginBottom: 6,
    backgroundColor: Colors.surfaceElevated,
  },
  optionRowActive: {
    borderWidth: 1,
    borderColor: Colors.primary,
    backgroundColor: Colors.primarySoft,
  },
  optionLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  optionText: { color: Colors.textBright, fontSize: 14, fontWeight: '700' },
  optionTextActive: { color: Colors.primary, fontWeight: '900' },
});
