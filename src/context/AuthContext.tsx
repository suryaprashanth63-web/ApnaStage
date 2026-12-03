import { Session, User } from '@supabase/supabase-js';
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import {
  fetchMyArtistProfile,
  fetchMyJourneyProgress,
  fetchNotifications,
  fetchProfile,
  fetchUnreadInboxCount,
  touchLastActive,
  upsertMyArtistProfile,
  upsertProfile,
} from '@/services/stageService';
import { Artist, JourneyProgress, Profile, UserRole } from '@/types/database';

interface SignUpInput {
  email: string;
  password: string;
  fullName: string;
  role: UserRole;
  city: string;
  category?: string;
}

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  myArtist: Artist | null;
  journey: JourneyProgress;
  loading: boolean;
  unreadCount: number;
  unreadInboxCount: number;
  guestMode: boolean;
  enterGuestMode: () => void;
  exitGuestMode: () => void;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (input: SignUpInput) => Promise<{ needsEmailConfirmation: boolean }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  refreshUnreadCount: () => Promise<void>;
}

const DEFAULT_JOURNEY: JourneyProgress = {
  streetDone: false,
  coSignedDone: false,
  crewStudioDone: false,
  mainStageDone: false,
  completedCount: 0,
  currentLabel: 'Street / Raw Drop',
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [myArtist, setMyArtist] = useState<Artist | null>(null);
  const [journey, setJourney] = useState<JourneyProgress>(DEFAULT_JOURNEY);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [unreadCount, setUnreadCount] = useState(0);
  const [unreadInboxCount, setUnreadInboxCount] = useState(0);
  const [guestMode, setGuestMode] = useState(false);

  const loadUserData = useCallback(async (activeSession: Session | null) => {
    if (!activeSession?.user || !isSupabaseConfigured) {
      setProfile(null);
      setMyArtist(null);
      setJourney(DEFAULT_JOURNEY);
      setUnreadCount(0);
      setUnreadInboxCount(0);
      return;
    }

    const uid = activeSession.user.id;
    try {
      let prof = await fetchProfile(uid);
      if (!prof) {
        const meta = activeSession.user.user_metadata ?? {};
        const rawRole = meta.role;
        const fallbackRole: UserRole =
          rawRole === 'artist' || rawRole === 'mentor' || rawRole === 'organizer'
            ? rawRole
            : 'artist';
        const fallbackName =
          meta.full_name || activeSession.user.email?.split('@')[0] || 'Stage Artist';
        const fallbackCity = meta.city || 'Bengaluru';
        prof = await upsertProfile(uid, {
          email: activeSession.user.email ?? null,
          full_name: fallbackName,
          role: fallbackRole,
          city: fallbackCity,
        });
      }
      setProfile(prof);

      let artist: Artist | null = null;
      if (prof.role === 'artist' || prof.role === 'mentor') {
        artist = await fetchMyArtistProfile(uid);
        if (!artist) {
          const meta = activeSession.user.user_metadata ?? {};
          artist = await upsertMyArtistProfile(uid, {
            stage_name: prof.full_name,
            category: meta.category || 'Rapper / MC',
            genres: [],
            city: prof.city || 'Bengaluru',
            tagline:
              prof.role === 'mentor'
                ? 'Mentor & Established Artist on ApnaStage'
                : 'Rising Independent Artist on ApnaStage',
            bio: 'Building from street cyphers to the main stage.',
            base_price: 5000,
            price_label: 'per live set',
            is_available: true,
          });
        }
        setMyArtist(artist);
      } else {
        setMyArtist(null);
      }

      const [notifs, jp, inboxCnt] = await Promise.all([
        fetchNotifications(uid),
        fetchMyJourneyProgress(uid, artist?.id ?? null),
        fetchUnreadInboxCount(uid),
        touchLastActive(uid),
      ]);
      setUnreadCount(notifs.filter((n) => !n.is_read).length);
      setUnreadInboxCount(inboxCnt);
      setJourney(jp);
    } catch (err) {
      console.warn('Error loading user profile:', err);
    }
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      return;
    }

    let mounted = true;
    supabase.auth
      .getSession()
      .then(async ({ data }) => {
        if (!mounted) return;
        setSession(data.session);
        await loadUserData(data.session);
        if (mounted) setLoading(false);
      })
      .catch(() => {
        if (mounted) setLoading(false);
      });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      if (nextSession) {
        setGuestMode(false);
      }
      loadUserData(nextSession);
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, [loadUserData]);

  useEffect(() => {
    const uid = session?.user?.id;
    if (!uid || !isSupabaseConfigured) return;

    const timer = setInterval(() => {
      touchLastActive(uid);
    }, 60000);

    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        touchLastActive(uid);
      }
    });

    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, [session?.user?.id]);

  const refreshProfile = useCallback(async () => {
    await loadUserData(session);
  }, [loadUserData, session]);

  const refreshUnreadCount = useCallback(async () => {
    if (!session?.user || !isSupabaseConfigured) {
      setUnreadCount(0);
      setUnreadInboxCount(0);
      return;
    }
    try {
      const [notifs, inboxCnt] = await Promise.all([
        fetchNotifications(session.user.id),
        fetchUnreadInboxCount(session.user.id),
      ]);
      setUnreadCount(notifs.filter((n) => !n.is_read).length);
      setUnreadInboxCount(inboxCnt);
    } catch {
      // ignore transient error
    }
  }, [session]);

  const signIn = async (email: string, password: string) => {
    if (!isSupabaseConfigured) {
      throw new Error('Supabase is not configured yet. Add your URL and Anon Key in .env.');
    }
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) throw error;
  };

  const signUp = async (input: SignUpInput) => {
    if (!isSupabaseConfigured) {
      throw new Error('Supabase is not configured yet. Add your URL and Anon Key in .env.');
    }
    const { data, error } = await supabase.auth.signUp({
      email: input.email.trim(),
      password: input.password,
      options: {
        data: {
          full_name: input.fullName.trim(),
          role: input.role,
          city: input.city.trim() || 'Bengaluru',
          category: input.category || 'Rapper / MC',
        },
      },
    });
    if (error) throw error;

    return {
      needsEmailConfirmation: !data.session,
    };
  };

  const signOut = async () => {
    setGuestMode(false);
    if (!isSupabaseConfigured) return;
    await supabase.auth.signOut();
    setProfile(null);
    setMyArtist(null);
    setJourney(DEFAULT_JOURNEY);
    setUnreadCount(0);
    setUnreadInboxCount(0);
  };

  return (
    <AuthContext.Provider
      value={{
        session,
        user: session?.user ?? null,
        profile,
        myArtist,
        journey,
        loading,
        unreadCount,
        unreadInboxCount,
        guestMode,
        enterGuestMode: () => setGuestMode(true),
        exitGuestMode: () => setGuestMode(false),
        signIn,
        signUp,
        signOut,
        refreshProfile,
        refreshUnreadCount,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
