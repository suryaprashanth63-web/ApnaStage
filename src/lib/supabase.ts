import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { AppState } from 'react-native';

const envUrl = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim() ?? '';
const envKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? '';

export const isSupabaseConfigured =
  Boolean(envUrl) &&
  Boolean(envKey) &&
  !envUrl.includes('YOUR_PROJECT_ID') &&
  !envKey.includes('YOUR_SUPABASE_ANON_KEY');

const supabaseUrl = isSupabaseConfigured
  ? envUrl
  : 'https://placeholder.supabase.co';
const supabaseAnonKey = isSupabaseConfigured
  ? envKey
  : 'placeholder-anon-key';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

AppState.addEventListener('change', (state) => {
  if (!isSupabaseConfigured) return;
  if (state === 'active') {
    supabase.auth.startAutoRefresh();
  } else {
    supabase.auth.stopAutoRefresh();
  }
});
