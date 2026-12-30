/**
 * Minimal ambient shims for the legacy Cloudflare Worker scaffold
 * so TypeScript reports zero missing-type errors without installing
 * unused `@cloudflare/workers-types` (LearnQuest now uses Supabase + Google Drive).
 */
interface R2Bucket {
  get(key: string): Promise<unknown>;
  put(key: string, value: unknown): Promise<unknown>;
  delete(key: string): Promise<void>;
}

interface ExportedHandler<Env = unknown> {
  fetch(request: Request, env: Env): Response | Promise<Response>;
}
