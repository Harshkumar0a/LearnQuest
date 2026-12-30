import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { isSupabaseConfigured } from '@/lib/env';
import { supabase } from '@/lib/supabase';
import { authService } from '@/services';
import { disconnectGoogleDrive } from '@/services/googleDriveService';
import type { UserProfile } from '@/types';

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  error: string | null;
  isMockMode: boolean;
  clearError: () => void;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (fullName: string, email: string, password: string) => Promise<{ requiresEmailVerification: boolean }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function clearStaleUserCaches() {
  try {
    window.sessionStorage.clear();
    const keysToRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i);
      if (
        key &&
        (key.startsWith('learnquest_state_') ||
          key.startsWith('learnquest_media_files_') ||
          key === 'learnquest_scratchpad_draft_v1')
      ) {
        keysToRemove.push(key);
      }
    }
    keysToRemove.forEach((key) => window.localStorage.removeItem(key));
  } catch {
    // Ignore storage access errors
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    if (!isSupabaseConfigured || !supabase) {
      setUser(null);
      setError(
        'Supabase environment variables are missing in this build. Please configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.',
      );
      setLoading(false);
      return;
    }

    authService
      .getCurrentProfile()
      .then((profile) => {
        if (active) setUser(profile);
      })
      .catch((err: unknown) => {
        if (active) {
          setUser(null);
          setError(err instanceof Error ? err.message : 'Failed to verify session.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT' || !session?.user) {
        if (active) {
          setUser(null);
          clearStaleUserCaches();
        }
        return;
      }

      if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') {
        authService
          .getCurrentProfile()
          .then((profile) => {
            if (active) setUser(profile);
          })
          .catch((err: unknown) => {
            if (active) {
              setError(err instanceof Error ? err.message : 'Failed to load user profile.');
            }
          });
      }
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const signIn = async (email: string, password: string) => {
    setError(null);
    clearStaleUserCaches();
    const profile = await authService.signInWithEmail(email, password);
    setUser(profile);
  };

  const signUp = async (fullName: string, email: string, password: string) => {
    setError(null);
    clearStaleUserCaches();
    const result = await authService.signUpWithEmail(fullName, email, password);
    if (result.profile) setUser(result.profile);
    return { requiresEmailVerification: result.requiresEmailVerification };
  };

  const signOut = useCallback(async () => {
    setError(null);
    try {
      await disconnectGoogleDrive();
    } catch {
      // Ignore revoke errors during logout so session always clears
    }
    try {
      await authService.signOut();
    } finally {
      setUser(null);
      clearStaleUserCaches();
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        error,
        isMockMode: false,
        clearError: () => setError(null),
        signIn,
        signUp,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
