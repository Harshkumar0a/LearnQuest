// ============================================================================
// LearnQuest — Supabase Edge Function: drive-oauth
// Persistent Google Drive OAuth 2.0 offline-access token management.
//
// Server-only secrets (NEVER expose in frontend or Git):
//   SUPABASE_URL
//   SUPABASE_SERVICE_ROLE_KEY
//   GOOGLE_CLIENT_ID
//   GOOGLE_CLIENT_SECRET
//   DRIVE_TOKEN_ENCRYPTION_KEY   (base64-encoded 32-byte AES-256-GCM key)
//
// Deploy later with:
//   supabase functions deploy drive-oauth
// ============================================================================
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

async function getAesKey(base64Key: string): Promise<CryptoKey> {
  const keyBytes = base64ToBytes(base64Key);
  if (keyBytes.byteLength !== 32) {
    throw new Error('DRIVE_TOKEN_ENCRYPTION_KEY must be a base64-encoded 32-byte key.');
  }
  return crypto.subtle.importKey('raw', keyBytes, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
}

async function encryptToken(plain: string, base64Key: string): Promise<string> {
  const key = await getAesKey(base64Key);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encoded = new TextEncoder().encode(plain);
  const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, encoded));
  return `${bytesToBase64(iv)}.${bytesToBase64(cipher)}`;
}

async function decryptToken(payload: string, base64Key: string): Promise<string> {
  const [ivB64, cipherB64] = payload.split('.');
  if (!ivB64 || !cipherB64) throw new Error('Malformed encrypted token payload.');
  const key = await getAesKey(base64Key);
  const iv = base64ToBytes(ivB64);
  const cipher = base64ToBytes(cipherB64);
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, cipher);
  return new TextDecoder().decode(plain);
}

async function fetchWithBackoff(url: string, init: RequestInit, retries = 3): Promise<Response> {
  let lastErr: unknown;
  for (let attempt = 0; attempt < retries; attempt++) {
    try {
      const res = await fetch(url, init);
      if (res.status < 500 && res.status !== 429) return res;
      await new Promise((r) => setTimeout(r, Math.pow(2, attempt) * 400));
    } catch (err) {
      lastErr = err;
      await new Promise((r) => setTimeout(r, Math.pow(2, attempt) * 400));
    }
  }
  throw lastErr ?? new Error('Temporary Google API failure after retries.');
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders });

  const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  const googleClientId = Deno.env.get('GOOGLE_CLIENT_ID') ?? '';
  const googleClientSecret = Deno.env.get('GOOGLE_CLIENT_SECRET') ?? '';
  const encKey = Deno.env.get('DRIVE_TOKEN_ENCRYPTION_KEY') ?? '';

  if (!supabaseUrl || !serviceRoleKey) {
    return json({ error: 'Server Supabase configuration missing.' }, 500);
  }

  const authHeader = req.headers.get('Authorization');
  if (!authHeader?.startsWith('Bearer ')) {
    return json({ error: 'Unauthorized: missing session token.' }, 401);
  }

  const admin = createClient(supabaseUrl, serviceRoleKey);
  const jwt = authHeader.slice('Bearer '.length).trim();
  const { data: userData, error: userErr } = await admin.auth.getUser(jwt);
  if (userErr || !userData.user) {
    return json({ error: 'Unauthorized: invalid or expired session.' }, 401);
  }
  const userId = userData.user.id;

  const body = (await req.json().catch(() => ({}))) as {
    action?: 'status' | 'exchange' | 'refresh' | 'disconnect';
    code?: string;
    redirect_uri?: string;
  };

  if (body.action === 'status') {
    const { data } = await admin
      .from('google_drive_connections')
      .select('google_account_email, granted_scopes, connection_status, connected_at, last_verified_at')
      .eq('user_id', userId)
      .maybeSingle();

    if (!data) return json({ connection_status: 'disconnected' });
    return json(data);
  }

  if (!googleClientId || !googleClientSecret || !encKey) {
    return json({ error: 'Google OAuth server secrets are not configured.' }, 500);
  }

  if (body.action === 'exchange') {
    if (!body.code || !body.redirect_uri) {
      return json({ error: 'code and redirect_uri are required.' }, 400);
    }

    const tokenRes = await fetchWithBackoff('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code: body.code,
        client_id: googleClientId,
        client_secret: googleClientSecret,
        redirect_uri: body.redirect_uri,
        grant_type: 'authorization_code',
      }),
    });

    const tokens = (await tokenRes.json()) as {
      access_token?: string;
      refresh_token?: string;
      expires_in?: number;
      scope?: string;
      error_description?: string;
    };

    if (!tokenRes.ok || !tokens.access_token) {
      return json({ error: tokens.error_description || 'Google code exchange failed.' }, 400);
    }

    if (!tokens.refresh_token) {
      return json(
        { error: 'Google did not return a refresh token. Re-authorize with consent prompt and offline access.' },
        400,
      );
    }

    let email: string | null = null;
    try {
      const aboutRes = await fetch('https://www.googleapis.com/drive/v3/about?fields=user(emailAddress)', {
        headers: { Authorization: `Bearer ${tokens.access_token}` },
      });
      if (aboutRes.ok) {
        const about = (await aboutRes.json()) as { user?: { emailAddress?: string } };
        email = about.user?.emailAddress ?? null;
      }
    } catch {
      // Non-fatal
    }

    const encrypted = await encryptToken(tokens.refresh_token, encKey);
    const now = new Date().toISOString();

    const { error: upsertErr } = await admin.from('google_drive_connections').upsert(
      {
        user_id: userId,
        google_account_email: email,
        encrypted_refresh_token: encrypted,
        granted_scopes: tokens.scope || 'https://www.googleapis.com/auth/drive.file',
        connection_status: 'connected',
        connected_at: now,
        last_verified_at: now,
      },
      { onConflict: 'user_id' },
    );

    if (upsertErr) return json({ error: 'Failed to store encrypted connection.' }, 500);

    return json({
      connection_status: 'connected',
      google_account_email: email,
      last_verified_at: now,
      access_token: tokens.access_token,
      expires_in: tokens.expires_in ?? 3600,
    });
  }

  if (body.action === 'refresh') {
    const { data: conn } = await admin
      .from('google_drive_connections')
      .select('encrypted_refresh_token, google_account_email')
      .eq('user_id', userId)
      .maybeSingle();

    if (!conn?.encrypted_refresh_token) {
      return json({ connection_status: 'disconnected', error: 'No Google Drive connection found.' }, 404);
    }

    const refreshToken = await decryptToken(conn.encrypted_refresh_token, encKey);
    const tokenRes = await fetchWithBackoff('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        refresh_token: refreshToken,
        client_id: googleClientId,
        client_secret: googleClientSecret,
        grant_type: 'refresh_token',
      }),
    });

    const tokens = (await tokenRes.json()) as {
      access_token?: string;
      expires_in?: number;
      error?: string;
    };

    if (!tokenRes.ok || !tokens.access_token) {
      if (tokens.error === 'invalid_grant') {
        await admin
          .from('google_drive_connections')
          .update({ connection_status: 'reconnect_required' })
          .eq('user_id', userId);
        return json(
          { connection_status: 'reconnect_required', error: 'Google authorization was revoked or expired.' },
          401,
        );
      }
      return json({ error: 'Failed to refresh Google access token.' }, 502);
    }

    const now = new Date().toISOString();
    await admin
      .from('google_drive_connections')
      .update({ connection_status: 'connected', last_verified_at: now })
      .eq('user_id', userId);

    return json({
      connection_status: 'connected',
      google_account_email: conn.google_account_email,
      last_verified_at: now,
      access_token: tokens.access_token,
      expires_in: tokens.expires_in ?? 3600,
    });
  }

  if (body.action === 'disconnect') {
    const { data: conn } = await admin
      .from('google_drive_connections')
      .select('encrypted_refresh_token')
      .eq('user_id', userId)
      .maybeSingle();

    if (conn?.encrypted_refresh_token) {
      try {
        const refreshToken = await decryptToken(conn.encrypted_refresh_token, encKey);
        await fetch(`https://oauth2.googleapis.com/revoke?token=${encodeURIComponent(refreshToken)}`, {
          method: 'POST',
        });
      } catch {
        // Proceed with credential removal even if revoke endpoint is unreachable
      }
    }

    await admin.from('google_drive_connections').delete().eq('user_id', userId);
    return json({ connection_status: 'disconnected' });
  }

  return json({ error: 'Unsupported action.' }, 400);
});
