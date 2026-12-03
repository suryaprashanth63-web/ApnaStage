import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FollowPersonItem } from '@/services/stageService';
import { Colors } from '@/theme/colors';
import { getArtistElementImage } from '@/theme/media';

interface FollowListModalProps {
  visible: boolean;
  title: string;
  people: FollowPersonItem[];
  loading: boolean;
  onClose: () => void;
  onPressProfile: (person: FollowPersonItem) => void;
  onPressMessage: (person: FollowPersonItem) => void;
}

export function FollowListModal({
  visible,
  title,
  people,
  loading,
  onClose,
  onPressProfile,
  onPressMessage,
}: FollowListModalProps) {
  const insets = useSafeAreaInsets();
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
            <Text style={styles.title}>{title}</Text>
            <Pressable onPress={onClose} hitSlop={10}>
              <Ionicons name="close" size={24} color={Colors.ghost} />
            </Pressable>
          </View>

          {loading ? (
            <View style={styles.emptyWrap}>
              <ActivityIndicator color={Colors.primary} />
            </View>
          ) : people.length === 0 ? (
            <View style={styles.emptyWrap}>
              <Ionicons name="people-outline" size={38} color={Colors.textMuted} />
              <Text style={styles.emptyText}>No one here yet.</Text>
            </View>
          ) : (
            <ScrollView style={styles.list}>
              {people.map((person) => (
                <View key={person.userId} style={styles.row}>
                  <Pressable
                    style={styles.rowMain}
                    onPress={() => {
                      onClose();
                      onPressProfile(person);
                    }}
                  >
                    <Image
                      source={{
                        uri: getArtistElementImage(
                          person.category,
                          person.avatarUrl,
                          person.artistId ?? person.userId
                        ),
                      }}
                      style={styles.avatar}
                    />
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text style={styles.name} numberOfLines={1}>
                        {person.name}
                      </Text>
                      <Text style={styles.meta} numberOfLines={1}>
                        {person.category} • {person.city}
                      </Text>
                    </View>
                  </Pressable>
                  <Pressable
                    style={styles.msgBtn}
                    onPress={() => {
                      onClose();
                      onPressMessage(person);
                    }}
                  >
                    <Ionicons
                      name="chatbubble-ellipses-outline"
                      size={16}
                      color={Colors.primary}
                    />
                  </Pressable>
                </View>
              ))}
            </ScrollView>
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(9,9,11,0.82)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 18,
    maxHeight: '72%',
    borderTopWidth: 1,
    borderColor: Colors.border,
    gap: 10,
  },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { color: Colors.textBright, fontSize: 17, fontWeight: '900' },
  emptyWrap: { alignItems: 'center', justifyContent: 'center', paddingVertical: 36, gap: 8 },
  emptyText: { color: Colors.textMuted, fontSize: 13 },
  list: { maxHeight: 340 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.surfaceElevated,
    borderRadius: 12,
    padding: 10,
    marginBottom: 8,
  },
  rowMain: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatar: { width: 42, height: 42, borderRadius: 21, backgroundColor: Colors.surface },
  name: { color: Colors.textBright, fontSize: 14, fontWeight: '800' },
  meta: { color: Colors.textMuted, fontSize: 11, marginTop: 1 },
  msgBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
