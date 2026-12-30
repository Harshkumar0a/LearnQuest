import type { Env } from '../types';
import { jsonResponse } from '../utils/response';

/**
 * Placeholder for Cloudflare R2 media upload/download endpoints.
 * Real auth verification and presigned URLs will be added after R2 binding setup.
 */
export function handleMediaUploadPlaceholder(env: Env, corsHeaders: HeadersInit): Response {
  if (!env.LEARNQUEST_MEDIA) {
    return jsonResponse(
      {
        status: 'placeholder',
        message:
          'Cloudflare R2 bucket binding (LEARNQUEST_MEDIA) is not configured yet. Configure wrangler.toml and .dev.vars before enabling uploads.',
        configured: false,
      },
      501,
      corsHeaders,
    );
  }

  return jsonResponse(
    {
      status: 'pending_implementation',
      message: 'R2 binding detected. Upload validation and signed key issuance will be implemented next.',
      configured: true,
    },
    501,
    corsHeaders,
  );
}

export function handleMediaGetPlaceholder(
  key: string,
  env: Env,
  corsHeaders: HeadersInit,
): Response {
  return jsonResponse(
    {
      status: 'placeholder',
      key,
      r2Bound: Boolean(env.LEARNQUEST_MEDIA),
      message: 'R2 object retrieval is stubbed during initial development.',
    },
    501,
    corsHeaders,
  );
}
