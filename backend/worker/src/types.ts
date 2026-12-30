/**
 * Cloudflare Worker environment bindings.
 * All secrets and resource bindings are supplied via `.dev.vars` locally
 * or Wrangler secrets in deployed environments — never hardcoded here.
 */
export interface Env {
  ENVIRONMENT?: string;
  ALLOWED_ORIGINS?: string;

  // Supabase (server-side only; never expose service role key to frontend)
  SUPABASE_URL?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;

  // Cloudflare R2 bucket binding & metadata
  LEARNQUEST_MEDIA?: R2Bucket;
  R2_ACCOUNT_ID?: string;
  R2_BUCKET_NAME?: string;
  R2_PUBLIC_BASE_URL?: string;

  // External AI provider placeholder (not wired up during development)
  AI_PROVIDER_API_KEY?: string;
}
