import type { Env } from '../types';
import { errorResponse, jsonResponse } from '../utils/response';

/**
 * STRICT MODEL LOCK: The ONLY permitted AI inference model in LearnQuest.
 * No paid fallback and no alternate models are allowed.
 */
export const ALLOWED_AI_MODEL = '@cf/black-forest-labs/flux-2-klein-4b' as const;
export const MAX_USER_IMAGES_PER_UTC_DAY = 10;
export const GLOBAL_DAILY_NEURON_BUDGET = 8000;
export const ESTIMATED_NEURONS_PER_IMAGE = 160;

/**
 * Handler for POST /api/notes/generate.
 * In development (when AI/Supabase bindings are absent), returns a safe 501 placeholder
 * and never generates real images or calls any paid API.
 * In production, atomically reserves quota via Supabase RPC `reserve_ai_image_quota`
 * before running `@cf/black-forest-labs/flux-2-klein-4b` (fail-closed if quota accounting is uncertain).
 */
export function handleNotesGeneratePlaceholder(env: Env, corsHeaders: HeadersInit): Response {
  const configured = Boolean(env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY);

  if (!configured) {
    return jsonResponse(
      {
        status: 'placeholder',
        model: ALLOWED_AI_MODEL,
        limits: {
          maxUserImagesPerUtcDay: MAX_USER_IMAGES_PER_UTC_DAY,
          globalDailyNeuronBudget: GLOBAL_DAILY_NEURON_BUDGET,
          estimatedNeuronsPerImage: ESTIMATED_NEURONS_PER_IMAGE,
        },
        aiProviderConfigured: Boolean(env.AI_PROVIDER_API_KEY),
        message:
          'Development mock mode: AI handwritten notes generation is disabled. No external AI calls or images were generated.',
      },
      501,
      corsHeaders,
    );
  }

  return errorResponse(
    'Fail-closed: Bind Cloudflare Workers AI + verify JWT and reserve_ai_image_quota before enabling live generation.',
    501,
    'QUOTA_GUARD_NOT_WIRED',
    corsHeaders,
  );
}
