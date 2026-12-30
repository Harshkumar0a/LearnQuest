-- ============================================================================
-- LearnQuest — RBAC (Owner / Admin / Student) & Async Job Queue (Migration 00006)
-- Additive migration: preserves all existing user data.
-- ============================================================================

-- 1. Add trusted role column to public.profiles (default: student)
alter table public.profiles
  add column if not exists role text not null default 'student'
  check (role in ('owner', 'admin', 'student'));

-- Prevent students/users from self-promoting their role via client updates
create or replace function public.prevent_role_self_escalation()
returns trigger
language plpgsql
as $$
begin
  if new.role is distinct from old.role and current_setting('request.jwt.claim.role', true) is distinct from 'service_role' then
    raise exception 'Role modification is restricted to server-side administrators.';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_prevent_role_escalation on public.profiles;
create trigger trg_prevent_role_escalation
  before update on public.profiles
  for each row execute function public.prevent_role_self_escalation();

-- Trusted role helper for RLS policies and Edge Functions
create or replace function public.has_role(p_roles text[])
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role = any(p_roles)
  );
$$;

-- 2. Async Job Queue Table (idempotent, exponential backoff, DLQ)
create table if not exists public.async_jobs (
  job_id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  idempotency_key text not null unique,
  job_type text not null check (char_length(trim(job_type)) > 0),
  payload_reference jsonb not null default '{}'::jsonb,
  status text not null default 'pending' check (status in ('pending', 'processing', 'completed', 'failed', 'dead_letter')),
  attempts integer not null default 0 check (attempts >= 0),
  max_attempts integer not null default 3 check (max_attempts between 1 and 10),
  next_retry_at timestamptz not null default now(),
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_async_jobs_dispatch
  on public.async_jobs(status, next_retry_at)
  where status in ('pending', 'failed');

create index if not exists idx_async_jobs_user
  on public.async_jobs(user_id, created_at desc);

alter table public.async_jobs enable row level security;

drop policy if exists "async_jobs_select_own_or_admin" on public.async_jobs;
create policy "async_jobs_select_own_or_admin"
  on public.async_jobs for select
  to authenticated
  using ((select auth.uid()) = user_id or public.has_role(array['owner', 'admin']));

drop policy if exists "async_jobs_insert_own" on public.async_jobs;
create policy "async_jobs_insert_own"
  on public.async_jobs for insert
  to authenticated
  with check ((select auth.uid()) = user_id and status = 'pending' and attempts = 0);

-- Job execution/status transitions are performed strictly by service_role (Edge Functions).

drop trigger if exists trg_async_jobs_updated on public.async_jobs;
create trigger trg_async_jobs_updated
  before update on public.async_jobs
  for each row execute function public.set_updated_at();
