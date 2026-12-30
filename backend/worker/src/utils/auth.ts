import type { Env } from '../types';

export interface VerifiedUser {
  id: string;
  email?: string;
}

/**
 * Verifies the incoming Supabase JWT against Supabase Auth.
 * Never trusts a user_id sent directly from the browser body or query string.
 */
export async function verifySupabaseJwt(request: Request, env: Env): Promise<VerifiedUser | null> {
  const authHeader = request.headers.get('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token || !env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
    return null;
  }

  try {
    const res = await fetch(`${env.SUPABASE_URL.replace(/\/$/, '')}/auth/v1/user`, {
      headers: {
        Authorization: `Bearer ${token}`,
        apikey: env.SUPABASE_SERVICE_ROLE_KEY,
      },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { id?: string; email?: string };
    if (!data.id) return null;
    return { id: data.id, email: data.email };
  } catch {
    return null;
  }
}
