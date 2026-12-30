import type { Env } from '../types';
import { jsonResponse } from '../utils/response';

export function handleHealthCheck(env: Env, corsHeaders: HeadersInit): Response {
  return jsonResponse(
    {
      status: 'ok',
      service: 'learnquest-worker',
      environment: env.ENVIRONMENT ?? 'development',
      integrations: {
        supabaseConfigured: Boolean(env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY),
        r2Bound: Boolean(env.LEARNQUEST_MEDIA),
        aiProviderConfigured: Boolean(env.AI_PROVIDER_API_KEY),
      },
      timestamp: new Date().toISOString(),
    },
    200,
    corsHeaders,
  );
}
