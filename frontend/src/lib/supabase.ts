import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { env, isSupabaseConfigured } from './env';

/**
 * Official Supabase JS client using public anon key ONLY.
 * Never pass a service_role key to frontend code.
 * Security is enforced by PostgreSQL Row Level Security (RLS).
 */
export const supabase: SupabaseClient | null =
  !env.useMockData && isSupabaseConfigured
    ? createClient(env.supabaseUrl, env.supabaseAnonKey, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
          storageKey: 'learnquest-supabase-auth',
        },
      })
    : null;

export function getSupabaseStatus() {
  return {
    configured: isSupabaseConfigured,
    active: supabase !== null,
    mode: env.useMockData ? 'mock' : isSupabaseConfigured ? 'live' : 'unconfigured',
  } as const;
}
