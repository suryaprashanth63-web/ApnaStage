import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as Updates from 'expo-updates';
import React, { useEffect } from 'react';
import { ActivityIndicator, AppState, Image, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { PlayerProvider } from '@/context/PlayerContext';
import { Colors } from '@/theme/colors';

function RootNavigator() {
  const { session, guestMode, loading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    const inAuthGroup = segments[0] === '(auth)';
    const isAllowed = Boolean(session) || guestMode;

    if (!isAllowed && !inAuthGroup) {
      router.replace('/(auth)');
    } else if (isAllowed && inAuthGroup) {
      router.replace('/(tabs)');
    }
  }, [session, guestMode, loading, segments, router]);

  if (loading) {
    return (
      <View style={styles.loader}>
        <Image
          source={require('../../assets/logo-mark.png')}
          style={styles.logo}
          resizeMode="contain"
        />
        <Text style={styles.brand}>ApnaStage</Text>
        <Text style={styles.tagline}>Street Cypher to Main Stage</Text>
        <ActivityIndicator size="large" color={Colors.primary} style={{ marginTop: 18 }} />
      </View>
    );
  }

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: Colors.background },
        headerTintColor: Colors.ghost,
        headerShadowVisible: false,
        contentStyle: { backgroundColor: Colors.background },
      }}
    >
      <Stack.Screen name="(auth)" options={{ headerShown: false }} />
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen
        name="artist/[id]"
        options={{ title: 'Artist & Journey', headerBackTitle: 'Back' }}
      />
      <Stack.Screen
        name="jam/[id]"
        options={{ title: 'Jam Session', headerBackTitle: 'Back' }}
      />
      <Stack.Screen
        name="booking/[id]"
        options={{ title: 'Booking & Negotiation', headerBackTitle: 'Back' }}
      />
      <Stack.Screen
        name="chat/[userId]"
        options={{ title: 'Direct Message', headerBackTitle: 'Back' }}
      />
    </Stack>
  );
}

export default function RootLayout() {
  useEffect(() => {
    let checking = false;
    const syncOtaUpdate = async () => {
      if (__DEV__ || !Updates.isEnabled || checking) return;
      try {
        checking = true;
        const result = await Updates.checkForUpdateAsync();
        if (result.isAvailable) {
          await Updates.fetchUpdateAsync();
          await Updates.reloadAsync();
        }
      } catch {
        // Ignore network/offline check errors
      } finally {
        checking = false;
      }
    };

    syncOtaUpdate();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        syncOtaUpdate();
      }
    });
    return () => sub.remove();
  }, []);

  return (
    <SafeAreaProvider>
      <AuthProvider>
        <PlayerProvider>
          <StatusBar style="light" />
          <RootNavigator />
        </PlayerProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loader: {
    flex: 1,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: {
    width: 124,
    height: 124,
    marginBottom: 14,
  },
  brand: {
    color: Colors.ghost,
    fontSize: 32,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  tagline: {
    color: Colors.mauve,
    fontSize: 13,
    marginTop: 4,
  },
});
