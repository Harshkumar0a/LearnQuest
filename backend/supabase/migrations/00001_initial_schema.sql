-- ============================================================================
-- LearnQuest — Complete Initial Schema (Migration 00001)
-- Covers all 23 core tables with foreign keys, constraints, indexes & timestamps.
-- Safe to run on a fresh Supabase PostgreSQL 15+ database.
-- ============================================================================

create extension if not exists pgcrypto;

-- Helper: updated_at trigger function
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 1. profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null default 'Learner',
  title text not null default 'Student',
  avatar_initials text not null default 'LQ',
  level integer not null default 1 check (level >= 1),
  xp integer not null default 0 check (xp >= 0),
  streak_days integer not null default 0 check (streak_days >= 0),
  last_study_date date,
  daily_goal_minutes integer not null default 60 check (daily_goal_minutes between 5 and 720),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. subjects
create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(trim(title)) > 0),
  description text not null default '',
  category text not null default 'General',
  accent_color text not null default '#005C55',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_subjects_user_order on public.subjects(user_id, sort_order);

-- 3. modules
create table if not exists public.modules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_id uuid not null references public.subjects(id) on delete cascade,
  title text not null check (char_length(trim(title)) > 0),
  description text not null default '',
  sort_order integer not null default 0,
  estimated_minutes integer not null default 45 check (estimated_minutes >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_modules_user_subject on public.modules(user_id, subject_id, sort_order);

-- 4. topics
create table if not exists public.topics (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_id uuid not null references public.subjects(id) on delete cascade,
  module_id uuid not null references public.modules(id) on delete cascade,
  title text not null check (char_length(trim(title)) > 0),
  summary text not null default '',
  subtopics text[] not null default '{}',
  sort_order integer not null default 0,
  read_time_minutes integer not null default 15 check (read_time_minutes >= 1),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_topics_user_module on public.topics(user_id, module_id, sort_order);

-- 5. notes
create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  topic_id uuid not null references public.topics(id) on delete cascade,
  title text not null default 'Study Notes',
  content_markdown text not null default '',
  practice_markdown text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_notes_user_topic on public.notes(user_id, topic_id);

-- 6. uploaded_files (metadata pointing to private Cloudflare R2 objects)
create table if not exists public.uploaded_files (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  r2_object_key text not null unique,
  original_filename text not null,
  mime_type text not null,
  size_bytes bigint not null check (size_bytes > 0),
  purpose text not null check (purpose in ('note_image', 'practice_image', 'mcq_image', 'ai_note_image', 'resource')),
  created_at timestamptz not null default now()
);
create index if not exists idx_uploaded_files_user on public.uploaded_files(user_id, purpose);

-- 7. learning_resources (note images, practice images, YouTube URLs, etc.)
create table if not exists public.learning_resources (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  topic_id uuid not null references public.topics(id) on delete cascade,
  resource_type text not null check (resource_type in ('note_image', 'practice_image', 'youtube_video', 'document', 'ai_note_image')),
  title text not null default '',
  url_or_key text not null,
  uploaded_file_id uuid references public.uploaded_files(id) on delete set null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_resources_user_topic on public.learning_resources(user_id, topic_id, resource_type);

-- 8. mcqs
create table if not exists public.mcqs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_id uuid not null references public.subjects(id) on delete cascade,
  module_id uuid references public.modules(id) on delete set null,
  topic_id uuid references public.topics(id) on delete set null,
  question_text text not null check (char_length(trim(question_text)) > 0),
  question_hash text not null,
  correct_label text not null check (correct_label in ('A', 'B', 'C', 'D')),
  explanation text not null default '',
  difficulty text not null default 'medium' check (difficulty in ('easy', 'medium', 'hard')),
  image_file_id uuid references public.uploaded_files(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id, question_hash)
);
create index if not exists idx_mcqs_user_scope on public.mcqs(user_id, subject_id, module_id, topic_id);

-- 9. mcq_options
create table if not exists public.mcq_options (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  mcq_id uuid not null references public.mcqs(id) on delete cascade,
  label text not null check (label in ('A', 'B', 'C', 'D')),
  option_text text not null check (char_length(trim(option_text)) > 0),
  unique(mcq_id, label)
);
create index if not exists idx_mcq_options_mcq on public.mcq_options(mcq_id);

-- 10. flashcards
create table if not exists public.flashcards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_id uuid references public.subjects(id) on delete cascade,
  module_id uuid references public.modules(id) on delete set null,
  topic_id uuid references public.topics(id) on delete set null,
  front_text text not null check (char_length(trim(front_text)) > 0),
  back_text text not null check (char_length(trim(back_text)) > 0),
  ease_factor numeric(4,2) not null default 2.50,
  interval_days integer not null default 0 check (interval_days >= 0),
  repetitions integer not null default 0 check (repetitions >= 0),
  due_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_flashcards_user_due on public.flashcards(user_id, due_at);

-- 11. flashcard_reviews
create table if not exists public.flashcard_reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  flashcard_id uuid not null references public.flashcards(id) on delete cascade,
  user_typed_answer text not null default '',
  rating text not null check (rating in ('again', 'hard', 'good', 'easy')),
  scheduled_days integer not null default 0 check (scheduled_days >= 0),
  reviewed_at timestamptz not null default now()
);
create index if not exists idx_flashcard_reviews_user_card on public.flashcard_reviews(user_id, flashcard_id, reviewed_at desc);

-- 12. tests
create table if not exists public.tests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  scope_type text not null check (scope_type in ('topic', 'module', 'syllabus', 'custom', 'retest')),
  subject_id uuid references public.subjects(id) on delete set null,
  module_id uuid references public.modules(id) on delete set null,
  topic_id uuid references public.topics(id) on delete set null,
  test_view_type text not null default 'single' check (test_view_type in ('single', 'all')),
  question_count integer not null check (question_count >= 1),
  duration_minutes integer not null check (duration_minutes >= 1),
  positive_marks numeric(5,2) not null default 4.00 check (positive_marks > 0),
  negative_marks numeric(5,2) not null default 1.00 check (negative_marks >= 0),
  shuffle_questions boolean not null default true,
  shuffle_options boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists idx_tests_user on public.tests(user_id, created_at desc);

-- 13. test_question_snapshots (immutable historical snapshot)
create table if not exists public.test_question_snapshots (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  test_id uuid not null references public.tests(id) on delete cascade,
  mcq_id uuid references public.mcqs(id) on delete set null,
  subject_id uuid references public.subjects(id) on delete set null,
  module_id uuid references public.modules(id) on delete set null,
  topic_id uuid references public.topics(id) on delete set null,
  question_order integer not null,
  question_text text not null,
  options_json jsonb not null,
  correct_label text not null check (correct_label in ('A', 'B', 'C', 'D')),
  explanation text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists idx_snapshots_test_order on public.test_question_snapshots(test_id, question_order);

-- 14. test_attempts
create table if not exists public.test_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  test_id uuid not null references public.tests(id) on delete cascade,
  status text not null default 'in_progress' check (status in ('in_progress', 'submitted', 'abandoned')),
  remaining_seconds integer not null check (remaining_seconds >= 0),
  time_spent_seconds integer not null default 0 check (time_spent_seconds >= 0),
  total_marks numeric(8,2) not null default 0,
  score numeric(8,2) not null default 0,
  correct_count integer not null default 0,
  wrong_count integer not null default 0,
  skipped_count integer not null default 0,
  negative_marks_deducted numeric(8,2) not null default 0,
  accuracy_percent numeric(5,2) not null default 0,
  confidence_estimate_percent numeric(5,2),
  started_at timestamptz not null default now(),
  submitted_at timestamptz,
  updated_at timestamptz not null default now()
);
create index if not exists idx_attempts_user_status on public.test_attempts(user_id, status, started_at desc);

-- 15. test_answers
create table if not exists public.test_answers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  attempt_id uuid not null references public.test_attempts(id) on delete cascade,
  snapshot_id uuid not null references public.test_question_snapshots(id) on delete cascade,
  selected_label text check (selected_label in ('A', 'B', 'C', 'D')),
  marked_for_review boolean not null default false,
  is_correct boolean,
  updated_at timestamptz not null default now(),
  unique(attempt_id, snapshot_id)
);
create index if not exists idx_test_answers_attempt on public.test_answers(attempt_id);

-- 16. topic_progress
create table if not exists public.topic_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  topic_id uuid not null references public.topics(id) on delete cascade,
  completed boolean not null default false,
  mastery_percent numeric(5,2) not null default 0 check (mastery_percent between 0 and 100),
  study_seconds integer not null default 0 check (study_seconds >= 0),
  last_studied_at timestamptz not null default now(),
  unique(user_id, topic_id)
);

-- 17. module_progress
create table if not exists public.module_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  module_id uuid not null references public.modules(id) on delete cascade,
  completed_topics integer not null default 0,
  total_topics integer not null default 0,
  progress_percent numeric(5,2) not null default 0 check (progress_percent between 0 and 100),
  updated_at timestamptz not null default now(),
  unique(user_id, module_id)
);

-- 18. xp_transactions (idempotent reward ledger)
create table if not exists public.xp_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  idempotency_key text not null unique,
  source_type text not null check (source_type in ('topic_complete', 'test_submit', 'flashcard_review', 'daily_goal', 'streak_bonus', 'achievement')),
  amount integer not null check (amount > 0),
  description text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists idx_xp_tx_user_created on public.xp_transactions(user_id, created_at desc);

-- 19. achievements
create table if not exists public.achievements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  badge_key text not null,
  title text not null,
  description text not null default '',
  unlocked_at timestamptz not null default now(),
  unique(user_id, badge_key)
);

-- 20. user_settings
create table if not exists public.user_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  theme text not null default 'light' check (theme in ('light', 'dark')),
  sound_enabled boolean not null default true,
  sound_volume numeric(3,2) not null default 0.60 check (sound_volume between 0 and 1),
  sound_buttons boolean not null default true,
  sound_answers boolean not null default true,
  sound_cards boolean not null default true,
  sound_rewards boolean not null default true,
  animations_enabled boolean not null default true,
  reduced_motion boolean not null default false,
  updated_at timestamptz not null default now()
);

-- 21. ai_image_generations (FLUX-2-klein-4b only)
create table if not exists public.ai_image_generations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  topic_id uuid references public.topics(id) on delete set null,
  model_name text not null check (model_name = '@cf/black-forest-labs/flux-2-klein-4b'),
  prompt text not null,
  style_preset text not null default 'blue-ink-lined',
  status text not null check (status in ('reserved', 'succeeded', 'failed', 'blocked')),
  estimated_neurons integer not null default 0 check (estimated_neurons >= 0),
  r2_object_key text,
  error_message text,
  utc_day date not null default (now() at time zone 'utc')::date,
  created_at timestamptz not null default now()
);
create index if not exists idx_ai_gen_user_day on public.ai_image_generations(user_id, utc_day);

-- 22. ai_user_daily_usage (max 10 successful images per UTC day)
create table if not exists public.ai_user_daily_usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  utc_day date not null,
  reserved_count integer not null default 0 check (reserved_count >= 0),
  succeeded_count integer not null default 0 check (succeeded_count >= 0 and succeeded_count <= 10),
  updated_at timestamptz not null default now(),
  primary key (user_id, utc_day)
);

-- 23. ai_global_daily_usage (strict 8,000 neurons daily budget ceiling)
create table if not exists public.ai_global_daily_usage (
  utc_day date primary key,
  budget_neurons integer not null default 8000 check (budget_neurons > 0),
  reserved_neurons integer not null default 0 check (reserved_neurons >= 0),
  consumed_neurons integer not null default 0 check (consumed_neurons >= 0),
  halted boolean not null default false,
  updated_at timestamptz not null default now()
);

-- Attach updated_at triggers where applicable
create trigger trg_profiles_updated before update on public.profiles for each row execute function public.set_updated_at();
create trigger trg_subjects_updated before update on public.subjects for each row execute function public.set_updated_at();
create trigger trg_modules_updated before update on public.modules for each row execute function public.set_updated_at();
create trigger trg_topics_updated before update on public.topics for each row execute function public.set_updated_at();
create trigger trg_notes_updated before update on public.notes for each row execute function public.set_updated_at();
create trigger trg_resources_updated before update on public.learning_resources for each row execute function public.set_updated_at();
create trigger trg_mcqs_updated before update on public.mcqs for each row execute function public.set_updated_at();
create trigger trg_flashcards_updated before update on public.flashcards for each row execute function public.set_updated_at();
create trigger trg_attempts_updated before update on public.test_attempts for each row execute function public.set_updated_at();
create trigger trg_answers_updated before update on public.test_answers for each row execute function public.set_updated_at();
create trigger trg_module_progress_updated before update on public.module_progress for each row execute function public.set_updated_at();
create trigger trg_user_settings_updated before update on public.user_settings for each row execute function public.set_updated_at();
