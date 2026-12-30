// ============================================================================
// LearnQuest — Supabase Edge Function: process-job
// Server-side privileged job processor with JWT verification, role check,
// idempotency, exponential backoff, and dead-letter queue (DLQ).
//
// Deploy later with: supabase functions deploy process-job
// Required server-side secrets (NEVER in frontend):
//   SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
// ============================================================================
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return new Response(JSON.stringify({ error: 'Missing Authorization header' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
    if (!supabaseUrl || !serviceRoleKey) {
      return new Response(JSON.stringify({ error: 'Server environment not configured' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const admin = createClient(supabaseUrl, serviceRoleKey);
    const token = authHeader.slice('Bearer '.length).trim();
    const { data: userData, error: userErr } = await admin.auth.getUser(token);
    if (userErr || !userData.user) {
      return new Response(JSON.stringify({ error: 'Invalid or expired session token' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const body = (await req.json()) as { job_id?: string };
    if (!body.job_id) {
      return new Response(JSON.stringify({ error: 'job_id is required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Fetch job and verify ownership or admin/owner role
    const { data: job, error: jobErr } = await admin
      .from('async_jobs')
      .select('*')
      .eq('job_id', body.job_id)
      .single();

    if (jobErr || !job) {
      return new Response(JSON.stringify({ error: 'Job not found' }), {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (job.user_id !== userData.user.id) {
      const { data: profile } = await admin
        .from('profiles')
        .select('role')
        .eq('id', userData.user.id)
        .single();
      if (!profile || !['owner', 'admin'].includes(profile.role)) {
        return new Response(JSON.stringify({ error: 'Forbidden' }), {
          status: 403,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
    }

    // Idempotency: completed/dead_letter jobs are not re-executed
    if (job.status === 'completed' || job.status === 'dead_letter') {
      return new Response(JSON.stringify({ job_id: job.job_id, status: job.status, skipped: true }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const nextAttempts = Number(job.attempts ?? 0) + 1;
    await admin
      .from('async_jobs')
      .update({ status: 'processing', attempts: nextAttempts })
      .eq('job_id', job.job_id);

    try {
      // Extend job_type handlers here safely without executing untrusted SQL or code
      await admin
        .from('async_jobs')
        .update({ status: 'completed', last_error: null })
        .eq('job_id', job.job_id);

      return new Response(JSON.stringify({ job_id: job.job_id, status: 'completed' }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Job execution failed';
      const maxAttempts = Number(job.max_attempts ?? 3);
      const exhausted = nextAttempts >= maxAttempts;
      const backoffSeconds = Math.min(3600, Math.pow(2, nextAttempts) * 30);
      const nextRetryAt = new Date(Date.now() + backoffSeconds * 1000).toISOString();

      await admin
        .from('async_jobs')
        .update({
          status: exhausted ? 'dead_letter' : 'failed',
          next_retry_at: nextRetryAt,
          last_error: message.slice(0, 500),
        })
        .eq('job_id', job.job_id);

      return new Response(
        JSON.stringify({ job_id: job.job_id, status: exhausted ? 'dead_letter' : 'failed' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }
  } catch {
    return new Response(JSON.stringify({ error: 'Unexpected server error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
