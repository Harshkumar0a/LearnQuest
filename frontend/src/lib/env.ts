/**
 * Centralized, typed access to Vite public environment variables.
 * Security rule: authentication is FAIL-CLOSED. Missing Supabase env vars
 * never fall back to a demo/mock user or bypass ProtectedRoute.
 */
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim() || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() || '';
const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim() || '';

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);
export const isGoogleDriveConfigured = Boolean(googleClientId);

export const env = {
  appName: import.meta.env.VITE_APP_NAME?.trim() || 'LearnQuest',
  supabaseUrl,
  supabaseAnonKey,
  googleClientId,
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL?.trim() || '',
  // Kept strictly false so no build can silently bypass real Supabase Auth.
  useMockData: false,
} as const;
