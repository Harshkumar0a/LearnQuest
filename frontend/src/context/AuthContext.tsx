import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { env } from '@/lib/env';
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

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    authService
      .getCurrentProfile()
      .then((profile) => {
        if (active) setUser(profile);
      })
      .catch((err: unknown) => {
        if (active) setError(err instanceof Error ? err.message : 'Failed to load session.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    if (!supabase) {
      return () => {
        active = false;
      };
    }

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session?.user) {
        if (active) setUser(null);
        return;
      }
      authService
        .getCurrentProfile()
        .then((profile) => {
          if (active) setUser(profile);
        })
        .catch(() => {
          // Keep current state safely on transient refresh errors
        });
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const signIn = async (email: string, password: string) => {
    setError(null);
    const profile = await authService.signInWithEmail(email, password);
    setUser(profile);
  };

  const signUp = async (fullName: string, email: string, password: string) => {
    setError(null);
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
      try {
        window.sessionStorage.clear();
        window.localStorage.removeItem('learnquest_scratchpad_draft_v1');
      } catch {
        // Ignore storage errors
      }
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        error,
        isMockMode: env.useMockData,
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
