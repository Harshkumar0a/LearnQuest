import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { DEFAULT_THEME_PRESET, type ThemePresetId } from '@/lib/themes';
import { supabase } from '@/lib/supabase';
import { useLocalStorage } from '@/hooks/useLocalStorage';

type ThemeMode = 'light' | 'dark';

interface ThemeContextValue {
  theme: ThemeMode;
  preset: ThemePresetId;
  loadingPreset: boolean;
  toggleTheme: () => void;
  setTheme: (theme: ThemeMode) => void;
  applyPreset: (preset: ThemePresetId) => Promise<void>;
  resetPreset: () => Promise<void>;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useLocalStorage<ThemeMode>('learnquest-theme', 'light');
  const [preset, setPresetState] = useLocalStorage<ThemePresetId>(
    'learnquest-theme-preset',
    DEFAULT_THEME_PRESET,
  );
  const [loadingPreset, setLoadingPreset] = useState(false);

  // Sync light/dark class AND theme preset attribute independently
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }

    if (preset === 'default') {
      root.removeAttribute('data-theme-preset');
    } else {
      root.setAttribute('data-theme-preset', preset);
    }
  }, [theme, preset]);

  // Fetch authenticated user's theme preference from Supabase on sign-in / reload
  useEffect(() => {
    if (!supabase) return;
    let active = true;

    const loadFromDb = async (userId: string) => {
      setLoadingPreset(true);
      try {
        const { data, error } = await supabase!
          .from('user_settings')
          .select('theme, theme_preset')
          .eq('user_id', userId)
          .maybeSingle();

        if (!active || error || !data) return;
        if (data.theme === 'light' || data.theme === 'dark') {
          setThemeState(data.theme);
        }
        if (typeof data.theme_preset === 'string' && data.theme_preset.length > 0) {
          setPresetState(data.theme_preset as ThemePresetId);
        }
      } finally {
        if (active) setLoadingPreset(false);
      }
    };

    supabase.auth.getSession().then(({ data }) => {
      if (data.session?.user) {
        void loadFromDb(data.session.user.id);
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        void loadFromDb(session.user.id);
      }
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [setPresetState, setThemeState]);

  const persistToDb = useCallback(async (patch: { theme?: ThemeMode; theme_preset?: ThemePresetId }) => {
    if (!supabase) return;
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) return;
    await supabase.from('user_settings').upsert(
      {
        user_id: userData.user.id,
        ...patch,
      },
      { onConflict: 'user_id' },
    );
  }, []);

  const setTheme = useCallback(
    (next: ThemeMode) => {
      setThemeState(next);
      void persistToDb({ theme: next });
    },
    [persistToDb, setThemeState],
  );

  const toggleTheme = useCallback(() => {
    const next: ThemeMode = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
  }, [setTheme, theme]);

  const applyPreset = useCallback(
    async (next: ThemePresetId) => {
      setPresetState(next);
      await persistToDb({ theme_preset: next });
    },
    [persistToDb, setPresetState],
  );

  const resetPreset = useCallback(async () => {
    setPresetState(DEFAULT_THEME_PRESET);
    setThemeState('light');
    await persistToDb({ theme: 'light', theme_preset: DEFAULT_THEME_PRESET });
  }, [persistToDb, setPresetState, setThemeState]);

  return (
    <ThemeContext.Provider
      value={{
        theme,
        preset,
        loadingPreset,
        toggleTheme,
        setTheme,
        applyPreset,
        resetPreset,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}
