/**
 * Centralized, typed access to Vite public environment variables.
 * Automatically activates live Supabase mode whenever VITE_SUPABASE_URL and
 * VITE_SUPABASE_ANON_KEY are configured (unless VITE_USE_MOCK_DATA=true).
 *
 * NOTE: Only VITE_* variables are exposed to the browser bundle.
 * Never prefix secrets (e.g. Client Secrets or service_role keys) with VITE_.
 */
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim() || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() || '';
const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim() || '';

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);
export const isGoogleDriveConfigured = Boolean(googleClientId);

const forceMock = import.meta.env.VITE_USE_MOCK_DATA === 'true';

export const env = {
  appName: import.meta.env.VITE_APP_NAME?.trim() || 'LearnQuest',
  supabaseUrl,
  supabaseAnonKey,
  googleClientId,
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL?.trim() || 'http://localhost:8787',
  useMockData: forceMock || !isSupabaseConfigured,
} as const;
