-- ============================================================================
-- LearnQuest — Persistent Google Drive OAuth Connections (Migration 00008)
-- Stores AES-256-GCM encrypted refresh tokens strictly server-side.
-- Clients NEVER have direct SELECT/INSERT/UPDATE/DELETE access to tokens.
-- ============================================================================

create table if not exists public.google_drive_connections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  google_account_email text,
  encrypted_refresh_token text not null,
  granted_scopes text not null default 'https://www.googleapis.com/auth/drive.file',
  connection_status text not null default 'connected'
    check (connection_status in ('connected', 'reconnect_required', 'disconnected')),
  connected_at timestamptz not null default now(),
  last_verified_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_gdrive_conn_user
  on public.google_drive_connections(user_id);

-- Strict RLS: NO policies for anon or authenticated roles on the base table.
-- Only Supabase Edge Functions running with service_role may read/write tokens.
alter table public.google_drive_connections enable row level security;

drop trigger if exists trg_gdrive_conn_updated on public.google_drive_connections;
create trigger trg_gdrive_conn_updated
  before update on public.google_drive_connections
  for each row execute function public.set_updated_at();

-- Safe read-only status view (excludes encrypted_refresh_token completely)
create or replace view public.google_drive_connection_status
with (security_invoker = false) as
select
  id,
  user_id,
  google_account_email,
  granted_scopes,
  connection_status,
  connected_at,
  last_verified_at,
  updated_at
from public.google_drive_connections
where user_id = (select auth.uid());

grant select on public.google_drive_connection_status to authenticated;
