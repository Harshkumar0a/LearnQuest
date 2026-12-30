import { supabase } from '@/lib/supabase';
import type { UserProfile } from '@/types';

function deriveInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'LQ';
  return parts
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

function requireSupabase() {
  if (!supabase) {
    throw new Error(
      'Authentication service is not configured for this environment. Please set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.',
    );
  }
  return supabase;
}

/**
 * Strictly fetches the profile matching the authenticated Supabase `auth.users.id` UUID.
 * Never falls back to any demo user, username, array index, or email-only lookup.
 */
async function fetchProfileFromDb(userId: string, email: string, metadataName?: string): Promise<UserProfile> {
  const client = requireSupabase();

  const { data, error } = await client
    .from('profiles')
    .select('id, email, full_name, title, avatar_initials, level, xp, streak_days, daily_goal_minutes')
    .eq('id', userId)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  // If the auth trigger hasn't created the profile row yet, create it strictly for auth.uid().
  let row = data;
  if (!row) {
    const cleanName = metadataName?.trim() || email.split('@')[0] || 'Learner';
    const { data: inserted, error: insertError } = await client
      .from('profiles')
      .upsert(
        {
          id: userId,
          email,
          full_name: cleanName,
          avatar_initials: deriveInitials(cleanName),
        },
        { onConflict: 'id' },
      )
      .select('id, email, full_name, title, avatar_initials, level, xp, streak_days, daily_goal_minutes')
      .single();

    if (insertError) {
      throw new Error(insertError.message);
    }
    row = inserted;
  }

  if (row.id !== userId) {
    throw new Error('Authenticated profile identity mismatch.');
  }

  const fullName = row.full_name?.trim() || metadataName?.trim() || email.split('@')[0] || 'Learner';
  const level = Math.max(1, Number(row.level ?? 1));
  const xp = Math.max(0, Number(row.xp ?? 0));

  return {
    id: userId,
    fullName,
    firstName: fullName.split(/\s+/)[0] || 'Learner',
    email: row.email || email,
    title: row.title || 'Student',
    initials: row.avatar_initials || deriveInitials(fullName),
    level,
    xp,
    nextLevelXp: level * 300,
    streakDays: Math.max(0, Number(row.streak_days ?? 0)),
    dailyGoalMinutes: Math.max(5, Number(row.daily_goal_minutes ?? 60)),
    dailyCompletedMinutes: 0,
    weeklyActivity: [false, false, false, false, false, false, false],
  };
}

export interface SignUpResult {
  profile: UserProfile | null;
  requiresEmailVerification: boolean;
}

export const authService = {
  async getCurrentProfile(): Promise<UserProfile | null> {
    if (!supabase) {
      return null;
    }

    const { data, error } = await supabase.auth.getSession();
    if (error) throw new Error(error.message);
    const session = data.session;
    if (!session?.user) return null;

    const metadataName =
      typeof session.user.user_metadata?.full_name === 'string'
        ? session.user.user_metadata.full_name
        : undefined;

    return fetchProfileFromDb(session.user.id, session.user.email ?? '', metadataName);
  },

  async signInWithEmail(email: string, password: string): Promise<UserProfile> {
    const client = requireSupabase();

    const { data, error } = await client.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) throw new Error(error.message);
    if (!data.user || !data.session) {
      throw new Error('Authentication did not return a valid session.');
    }

    const metadataName =
      typeof data.user.user_metadata?.full_name === 'string'
        ? data.user.user_metadata.full_name
        : undefined;

    return fetchProfileFromDb(data.user.id, data.user.email ?? email.trim(), metadataName);
  },

  async signUpWithEmail(fullName: string, email: string, password: string): Promise<SignUpResult> {
    const client = requireSupabase();
    const redirectTo = `${window.location.origin}${window.location.pathname}#/login`;

    const { data, error } = await client.auth.signUp({
      email: email.trim(),
      password,
      options: {
        emailRedirectTo: redirectTo,
        data: {
          full_name: fullName.trim(),
        },
      },
    });
    if (error) throw new Error(error.message);
    if (!data.user) throw new Error('Signup did not create a user account.');

    // If email confirmation is enabled in Supabase Auth, session will be null until verified.
    if (!data.session) {
      return { profile: null, requiresEmailVerification: true };
    }

    const profile = await fetchProfileFromDb(
      data.user.id,
      data.user.email ?? email.trim(),
      fullName.trim(),
    );
    return { profile, requiresEmailVerification: false };
  },

  async requestPasswordReset(email: string): Promise<{ sent: boolean; message: string }> {
    const client = requireSupabase();
    const redirectTo = `${window.location.origin}${window.location.pathname}#/login`;
    const { error } = await client.auth.resetPasswordForEmail(email.trim(), { redirectTo });
    if (error) throw new Error(error.message);

    return {
      sent: true,
      message: 'Password recovery email sent. Check your inbox to reset your password.',
    };
  },

  async signOut(): Promise<void> {
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) throw new Error(error.message);
  },
};
