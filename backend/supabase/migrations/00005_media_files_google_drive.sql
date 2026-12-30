-- ============================================================================
-- LearnQuest — Private Google Drive Media Storage (Migration 00005)
-- Stores ONLY file metadata and Google Drive file/folder IDs.
-- Binary image data is NEVER stored in PostgreSQL.
-- Legacy tables are NOT dropped here to preserve migration safety.
-- ============================================================================

create table if not exists public.media_files (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_id uuid references public.subjects(id) on delete set null,
  module_id uuid references public.modules(id) on delete set null,
  topic_id uuid references public.topics(id) on delete set null,
  provider text not null default 'google_drive' check (provider = 'google_drive'),
  drive_file_id text not null check (char_length(trim(drive_file_id)) > 0),
  drive_folder_id text,
  original_filename text not null,
  mime_type text not null,
  original_size bigint not null check (original_size >= 0),
  compressed_size bigint not null check (compressed_size >= 0),
  width integer check (width is null or width > 0),
  height integer check (height is null or height > 0),
  category text not null default 'note_image' check (category in ('note_image', 'practice_image', 'other')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id, drive_file_id)
);

create index if not exists idx_media_files_user_hierarchy
  on public.media_files(user_id, subject_id, module_id, topic_id);

create index if not exists idx_media_files_user_category
  on public.media_files(user_id, category, created_at desc);

-- Enable Row Level Security (strict per-user isolation)
alter table public.media_files enable row level security;

drop policy if exists "media_files_select_own" on public.media_files;
drop policy if exists "media_files_insert_own" on public.media_files;
drop policy if exists "media_files_update_own" on public.media_files;
drop policy if exists "media_files_delete_own" on public.media_files;

create policy "media_files_select_own"
  on public.media_files for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "media_files_insert_own"
  on public.media_files for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "media_files_update_own"
  on public.media_files for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "media_files_delete_own"
  on public.media_files for delete
  to authenticated
  using ((select auth.uid()) = user_id);

drop trigger if exists trg_media_files_updated on public.media_files;
create trigger trg_media_files_updated
  before update on public.media_files
  for each row execute function public.set_updated_at();
