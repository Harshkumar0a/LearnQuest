import { mockUserProfile } from '@/data/mockData';
import { supabase } from '@/lib/supabase';
import type { UserProfile } from '@/types';

const delay = (ms = 120) => new Promise((resolve) => setTimeout(resolve, ms));

function deriveInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'LQ';
  return parts
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

async function fetchProfileFromDb(userId: string, email: string): Promise<UserProfile> {
  if (!supabase) return mockUserProfile;

  const { data, error } = await supabase
    .from('profiles')
    .select('id, email, full_name, title, avatar_initials, level, xp, streak_days, daily_goal_minutes')
    .eq('id', userId)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  const fullName = data?.full_name || email.split('@')[0] || 'Learner';
  const level = data?.level ?? 1;
  const xp = data?.xp ?? 0;

  return {
    id: userId,
    fullName,
    firstName: fullName.split(/\s+/)[0] || 'Learner',
    email: data?.email || email,
    title: data?.title || 'Learner',
    initials: data?.avatar_initials || deriveInitials(fullName),
    level,
    xp,
    nextLevelXp: level * 300,
    streakDays: data?.streak_days ?? 0,
    dailyGoalMinutes: data?.daily_goal_minutes ?? 60,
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
      await delay(50);
      return mockUserProfile;
    }

    const { data, error } = await supabase.auth.getSession();
    if (error) throw new Error(error.message);
    const session = data.session;
    if (!session?.user) return null;

    return fetchProfileFromDb(session.user.id, session.user.email ?? '');
  },

  async signInWithEmail(email: string, password: string): Promise<UserProfile> {
    if (!supabase) {
      await delay(160);
      return { ...mockUserProfile, email: email.trim() || mockUserProfile.email };
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) throw new Error(error.message);
    if (!data.user) throw new Error('Authentication succeeded without a user record.');

    return fetchProfileFromDb(data.user.id, data.user.email ?? email.trim());
  },

  async signUpWithEmail(fullName: string, email: string, password: string): Promise<SignUpResult> {
    if (!supabase) {
      await delay(160);
      const cleanName = fullName.trim() || mockUserProfile.fullName;
      return {
        profile: {
          ...mockUserProfile,
          fullName: cleanName,
          firstName: cleanName.split(/\s+/)[0] || 'Learner',
          email: email.trim() || mockUserProfile.email,
          initials: deriveInitials(cleanName),
        },
        requiresEmailVerification: false,
      };
    }

    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          full_name: fullName.trim(),
        },
      },
    });
    if (error) throw new Error(error.message);

    // If email confirmation is enabled in Supabase Auth, session will be null until verified.
    if (!data.session || !data.user) {
      return { profile: null, requiresEmailVerification: true };
    }

    const profile = await fetchProfileFromDb(data.user.id, data.user.email ?? email.trim());
    return { profile, requiresEmailVerification: false };
  },

  async requestPasswordReset(email: string): Promise<{ sent: boolean; message: string }> {
    if (!supabase) {
      await delay(140);
      return {
        sent: true,
        message: 'Mock mode: password reset link simulated. No email was sent.',
      };
    }

    const redirectTo = `${window.location.origin}${window.location.pathname}#/login`;
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo });
    if (error) throw new Error(error.message);

    return {
      sent: true,
      message: 'Password recovery email sent. Check your inbox to reset your password.',
    };
  },

  async signOut(): Promise<void> {
    if (!supabase) {
      await delay(60);
      return;
    }
    const { error } = await supabase.auth.signOut();
    if (error) throw new Error(error.message);
  },
};
