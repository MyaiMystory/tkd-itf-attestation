import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

/**
 * Supabase backend for accounts, friends and leagues.
 * Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY in .env (see README → "Друзі та ліга").
 * Without them the app works fully offline and the social screens explain how to switch them on.
 */
const URL = process.env.EXPO_PUBLIC_SUPABASE_URL;
const KEY = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

export const supabase: SupabaseClient | null = URL && KEY
  ? createClient(URL, KEY, {
    auth: {
      // web keeps the session in localStorage; during static export there is no window, so skip storage there
      ...(Platform.OS === 'web' ? (typeof window === 'undefined' ? { persistSession: false } : {}) : { storage: AsyncStorage }),
      autoRefreshToken: true,
      persistSession: Platform.OS !== 'web' || typeof window !== 'undefined',
      detectSessionInUrl: false,
    },
  })
  : null;

export const socialEnabled = !!supabase;

// Refresh the session only while the app is in the foreground (recommended for React Native).
if (supabase && Platform.OS !== 'web') {
  AppState.addEventListener('change', (s) => {
    if (s === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}
