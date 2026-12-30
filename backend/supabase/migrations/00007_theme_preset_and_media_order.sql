-- ============================================================================
-- LearnQuest — Cross-Browser Persistence, Notes Ordering & Theme Studio (00007)
-- Strictly additive & idempotent: preserves all existing user data and RLS.
-- ============================================================================

-- 1. Add theme_preset column to public.user_settings (keeps existing light/dark column)
alter table public.user_settings
  add column if not exists theme_preset text not null default 'default'
  check (
    theme_preset in (
      'default',
      'glassmorphism',
      'claymorphism',
      'neumorphism',
      'brutalism',
      'bento',
      'skeuomorphism',
      'liquid-glass',
      'spatial-ui'
    )
  );

-- 2. Add display_order to public.media_files for ordered Notes/Practice galleries
alter table public.media_files
  add column if not exists display_order integer not null default 0;

create index if not exists idx_media_files_user_topic_order
  on public.media_files(user_id, topic_id, category, display_order);

-- 3. Add topic content columns directly on public.topics for reliable cross-browser sync
-- (preserves existing public.notes and public.learning_resources tables untouched)
alter table public.topics
  add column if not exists notes_text text not null default '';

alter table public.topics
  add column if not exists practice_text text not null default '';

alter table public.topics
  add column if not exists youtube_urls text[] not null default '{}';

-- 4. Helpful indexes for fast authenticated per-user hierarchy lookups
create index if not exists idx_topics_user_subject
  on public.topics(user_id, subject_id);

create index if not exists idx_mcqs_user_topic
  on public.mcqs(user_id, topic_id);

create index if not exists idx_flashcards_user_topic
  on public.flashcards(user_id, topic_id);
