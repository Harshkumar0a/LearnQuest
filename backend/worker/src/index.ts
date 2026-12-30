import type { Env } from './types';
import { handleHealthCheck } from './routes/health';
import { handleMediaGetPlaceholder, handleMediaUploadPlaceholder } from './routes/media';
import { handleNotesGeneratePlaceholder } from './routes/notes';
import { getCorsHeaders } from './utils/cors';
import { errorResponse } from './utils/response';

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const corsHeaders = getCorsHeaders(request, env.ALLOWED_ORIGINS);

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    const url = new URL(request.url);
    const { pathname } = url;

    if (request.method === 'GET' && pathname === '/health') {
      return handleHealthCheck(env, corsHeaders);
    }

    if (request.method === 'POST' && pathname === '/api/media/upload-url') {
      return handleMediaUploadPlaceholder(env, corsHeaders);
    }

    if (request.method === 'GET' && pathname.startsWith('/api/media/')) {
      const key = decodeURIComponent(pathname.replace('/api/media/', ''));
      return handleMediaGetPlaceholder(key, env, corsHeaders);
    }

    if (request.method === 'POST' && pathname === '/api/notes/generate') {
      return handleNotesGeneratePlaceholder(env, corsHeaders);
    }

    return errorResponse(`Route not found: ${request.method} ${pathname}`, 404, 'NOT_FOUND', corsHeaders);
  },
} satisfies ExportedHandler<Env>;
