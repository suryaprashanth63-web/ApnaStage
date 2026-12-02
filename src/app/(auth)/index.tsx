import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SetupBanner } from '@/components/SetupBanner';
import { useAuth } from '@/context/AuthContext';
import { isSupabaseConfigured } from '@/lib/supabase';
import { ARTIST_CATEGORIES, Colors } from '@/theme/colors';
import { UserRole } from '@/types/database';

const CATEGORIES = ARTIST_CATEGORIES.filter((c) => c !== 'All');

const ROLES: Array<{
  key: UserRole;
  title: string;
  desc: string;
  icon: 'mic-outline' | 'ribbon-outline' | 'calendar-outline';
}> = [
  {
    key: 'artist',
    title: 'Artist / Beatboxer',
    desc: 'Drop clips, jam & rise',
    icon: 'mic-outline',
  },
  {
    key: 'mentor',
    title: 'Mentor / Studio',
    desc: 'Co-sign & host studio',
    icon: 'ribbon-outline',
  },
  {
    key: 'organizer',
    title: 'Organizer',
    desc: 'Host stages & book',
    icon: 'calendar-outline',
  },
];

export default function AuthScreen() {
  const { signIn, signUp, enterGuestMode } = useAuth();
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [role, setRole] = useState<UserRole>('artist');
  const [fullName, setFullName] = useState('');
  const [city, setCity] = useState('Bengaluru');
  const [category, setCategory] = useState<string>('Beatboxer');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async () => {
    if (!email.trim() || !password) {
      Alert.alert('Missing fields', 'Please enter your email and password.');
      return;
    }

    if (mode === 'signup' && !fullName.trim()) {
      Alert.alert(
        'Missing name',
        role === 'organizer'
          ? 'Please enter your name or event collective.'
          : 'Please enter your stage name.'
      );
      return;
    }

    if (password.length < 6) {
      Alert.alert('Weak password', 'Password must be at least 6 characters.');
      return;
    }

    try {
      setBusy(true);
      if (mode === 'signin') {
        await signIn(email, password);
      } else {
        const res = await signUp({
          email,
          password,
          fullName,
          role,
          city,
          category,
        });
        if (res.needsEmailConfirmation) {
          Alert.alert(
            'Verify your email',
            'Account created! Check your email link, or turn OFF "Confirm email" in Supabase Auth Settings for instant login.'
          );
          setMode('signin');
        }
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Authentication failed.';
      Alert.alert('Auth Error', msg);
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.heroCard}>
            <Image
              source={require('../../../assets/logo-mark.png')}
              style={styles.heroLogo}
              resizeMode="contain"
            />
            <View style={styles.heroTextWrap}>
              <Text style={styles.kicker}>APNA TIME AAYEGA</Text>
              <Text style={styles.title}>ApnaStage</Text>
              <Text style={styles.subtitle}>
                Jam & beatbox nearby, drop raw tracks, get co-signed by mentors, and step onto the main stage.
              </Text>
            </View>
          </View>

          <SetupBanner />

          <View style={styles.card}>
            <View style={styles.segment}>
              <Pressable
                style={[styles.segBtn, mode === 'signin' && styles.segBtnActive]}
                onPress={() => setMode('signin')}
              >
                <Text
                  style={[
                    styles.segText,
                    mode === 'signin' && styles.segTextActive,
                  ]}
                >
                  Sign In
                </Text>
              </Pressable>
              <Pressable
                style={[styles.segBtn, mode === 'signup' && styles.segBtnActive]}
                onPress={() => setMode('signup')}
              >
                <Text
                  style={[
                    styles.segText,
                    mode === 'signup' && styles.segTextActive,
                  ]}
                >
                  Create Account
                </Text>
              </Pressable>
            </View>

            {mode === 'signup' && (
              <>
                <Text style={styles.label}>Choose Your Role</Text>
                <View style={styles.roleRow}>
                  {ROLES.map((r) => (
                    <Pressable
                      key={r.key}
                      style={[
                        styles.roleCard,
                        role === r.key && styles.roleCardActive,
                      ]}
                      onPress={() => setRole(r.key)}
                    >
                      <Ionicons
                        name={r.icon}
                        size={18}
                        color={role === r.key ? Colors.bieber : Colors.mauve}
                      />
                      <Text
                        style={[
                          styles.roleTitle,
                          role === r.key && styles.roleTitleActive,
                        ]}
                      >
                        {r.title}
                      </Text>
                      <Text style={styles.roleDesc}>{r.desc}</Text>
                    </Pressable>
                  ))}
                </View>

                <Text style={styles.label}>
                  {role === 'organizer'
                    ? 'Name / Collective'
                    : 'Stage Name / Handle'}
                </Text>
                <TextInput
                  style={styles.input}
                  placeholder={
                    role === 'organizer'
                      ? 'e.g. Gully Fest Collective'
                      : 'e.g. Kabir Vocalz'
                  }
                  placeholderTextColor={Colors.textMuted}
                  value={fullName}
                  onChangeText={setFullName}
                />

                {(role === 'artist' || role === 'mentor') && (
                  <>
                    <Text style={styles.label}>Primary Art Form</Text>
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={styles.catRow}
                    >
                      {CATEGORIES.map((cat) => (
                        <Pressable
                          key={cat}
                          style={[
                            styles.catChip,
                            category === cat && styles.catChipActive,
                          ]}
                          onPress={() => setCategory(cat)}
                        >
                          <Text
                            style={[
                              styles.catText,
                              category === cat && styles.catTextActive,
                            ]}
                          >
                            {cat}
                          </Text>
                        </Pressable>
                      ))}
                    </ScrollView>
                  </>
                )}

                <Text style={styles.label}>City</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Bengaluru"
                  placeholderTextColor={Colors.textMuted}
                  value={city}
                  onChangeText={setCity}
                />
              </>
            )}

            <Text style={styles.label}>Email</Text>
            <TextInput
              style={styles.input}
              placeholder="you@gmail.com"
              placeholderTextColor={Colors.textMuted}
              autoCapitalize="none"
              keyboardType="email-address"
              value={email}
              onChangeText={setEmail}
            />

            <Text style={styles.label}>Password</Text>
            <TextInput
              style={styles.input}
              placeholder="Min. 6 characters"
              placeholderTextColor={Colors.textMuted}
              secureTextEntry
              value={password}
              onChangeText={setPassword}
            />

            <Pressable
              style={[
                styles.primaryBtn,
                (!isSupabaseConfigured || busy) && styles.btnMuted,
              ]}
              onPress={handleSubmit}
              disabled={busy}
            >
              {busy ? (
                <ActivityIndicator color={Colors.black} />
              ) : (
                <Text style={styles.primaryBtnText}>
                  {mode === 'signin' ? 'Enter ApnaStage' : 'Join the Movement'}
                </Text>
              )}
            </Pressable>
          </View>

          <Pressable style={styles.guestBtn} onPress={enterGuestMode}>
            <Ionicons name="compass-outline" size={18} color={Colors.mauve} />
            <Text style={styles.guestText}>Explore Jams, Beatbox & Drops First</Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  container: { padding: 16, paddingBottom: 40 },
  heroCard: {
    backgroundColor: Colors.surface,
    borderRadius: 22,
    overflow: 'hidden',
    paddingTop: 20,
    alignItems: 'center',
    marginBottom: 16,
  },
  heroLogo: { width: 140, height: 140 },
  heroTextWrap: { padding: 16, paddingTop: 10, alignItems: 'center', gap: 4 },
  kicker: { color: Colors.bieber, fontSize: 10, fontWeight: '900', letterSpacing: 1.4 },
  title: { color: Colors.textBright, fontSize: 28, fontWeight: '900' },
  subtitle: {
    color: Colors.textMuted,
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
  },
  segment: {
    flexDirection: 'row',
    backgroundColor: Colors.background,
    borderRadius: 12,
    padding: 4,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
  },
  segBtn: { flex: 1, paddingVertical: 10, borderRadius: 9, alignItems: 'center' },
  segBtnActive: { backgroundColor: Colors.bieber },
  segText: { color: Colors.mauve, fontWeight: '700', fontSize: 14 },
  segTextActive: { color: Colors.black, fontWeight: '900' },
  label: { color: Colors.mauve, fontSize: 12, fontWeight: '700', marginTop: 10, marginBottom: 6 },
  input: {
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.graphite,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    color: Colors.ghost,
    fontSize: 14,
  },
  roleRow: { flexDirection: 'row', gap: 8 },
  roleCard: {
    flex: 1,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.graphite,
    borderRadius: 14,
    padding: 10,
    gap: 4,
  },
  roleCardActive: { borderColor: Colors.bieber, backgroundColor: Colors.primarySoft },
  roleTitle: { color: Colors.ghost, fontSize: 11, fontWeight: '800' },
  roleTitleActive: { color: Colors.white },
  roleDesc: { color: Colors.textMuted, fontSize: 10, lineHeight: 13 },
  catRow: { gap: 8, paddingVertical: 2 },
  catChip: {
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.graphite,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  catChipActive: { backgroundColor: Colors.bieber, borderColor: Colors.bieber },
  catText: { color: Colors.mauve, fontSize: 12, fontWeight: '600' },
  catTextActive: { color: Colors.black, fontWeight: '800' },
  primaryBtn: {
    backgroundColor: Colors.bieber,
    borderRadius: 999,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 18,
  },
  btnMuted: { opacity: 0.78 },
  primaryBtnText: { color: Colors.black, fontSize: 15, fontWeight: '900' },
  guestBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 14,
    paddingVertical: 13,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    backgroundColor: Colors.surface,
  },
  guestText: { color: Colors.ghost, fontWeight: '700', fontSize: 14 },
});
