import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { isSupabaseConfigured } from '@/lib/supabase';
import { Colors } from '@/theme/colors';

export function SetupBanner() {
  const [open, setOpen] = useState(false);

  if (isSupabaseConfigured) return null;

  return (
    <>
      <Pressable style={styles.banner} onPress={() => setOpen(true)}>
        <Ionicons name="cloud-offline-outline" size={20} color={Colors.accent} />
        <View style={styles.bannerTextWrap}>
          <Text style={styles.bannerTitle}>Preview Mode (Supabase Not Linked Yet)</Text>
          <Text style={styles.bannerSub}>
            Tap for 3-minute free Supabase setup steps
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
      </Pressable>

      <Modal visible={open} animationType="slide" transparent>
        <View style={styles.overlay}>
          <View style={styles.sheet}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Connect Free Supabase</Text>
              <Pressable onPress={() => setOpen(false)} hitSlop={10}>
                <Ionicons name="close" size={24} color={Colors.text} />
              </Pressable>
            </View>
            <ScrollView contentContainerStyle={styles.sheetBody}>
              <Text style={styles.stepTitle}>1. Create a free project</Text>
              <Text style={styles.stepDesc}>
                Go to supabase.com, sign in with Gmail or GitHub, and click New Project (free tier, no card needed).
              </Text>

              <Text style={styles.stepTitle}>2. Run the SQL scripts</Text>
              <Text style={styles.stepDesc}>
                Open SQL Editor → New query, paste supabase/schema.sql and supabase/schema_v2.sql from this project, and click Run.
              </Text>

              <Text style={styles.stepTitle}>3. Disable email confirmation</Text>
              <Text style={styles.stepDesc}>
                Go to Authentication → Providers → Email and turn OFF Confirm email for instant mobile testing.
              </Text>

              <Text style={styles.stepTitle}>4. Add keys to .env</Text>
              <Text style={styles.stepDesc}>
                Copy your Project URL and anon public key into e:\App\.env as EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY, then restart Expo with npx expo start -c.
              </Text>
            </ScrollView>
            <Pressable style={styles.closeBtn} onPress={() => setOpen(false)}>
              <Text style={styles.closeBtnText}>Got it</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.accentSoft,
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.35)',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 11,
    marginBottom: 14,
  },
  bannerTextWrap: {
    flex: 1,
  },
  bannerTitle: {
    color: Colors.accent,
    fontSize: 13,
    fontWeight: '700',
  },
  bannerSub: {
    color: Colors.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.72)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: '80%',
    borderTopWidth: 1,
    borderColor: Colors.border,
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  sheetTitle: {
    color: Colors.text,
    fontSize: 18,
    fontWeight: '800',
  },
  sheetBody: {
    gap: 12,
    paddingBottom: 16,
  },
  stepTitle: {
    color: Colors.primaryLight,
    fontSize: 14,
    fontWeight: '700',
  },
  stepDesc: {
    color: Colors.textSecondary,
    fontSize: 13,
    lineHeight: 19,
  },
  closeBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  closeBtnText: {
    color: Colors.black,
    fontWeight: '800',
    fontSize: 15,
  },
});
