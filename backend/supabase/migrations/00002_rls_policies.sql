-- ============================================================================
-- LearnQuest — Row Level Security Policies (Migration 00002)
-- Every user's content, files, progress, tests, and rewards are strictly private.
-- ============================================================================

-- Enable RLS on all 23 tables
alter table public.profiles enable row level security;
alter table public.subjects enable row level security;
alter table public.modules enable row level security;
alter table public.topics enable row level security;
alter table public.notes enable row level security;
alter table public.uploaded_files enable row level security;
alter table public.learning_resources enable row level security;
alter table public.mcqs enable row level security;
alter table public.mcq_options enable row level security;
alter table public.flashcards enable row level security;
alter table public.flashcard_reviews enable row level security;
alter table public.tests enable row level security;
alter table public.test_question_snapshots enable row level security;
alter table public.test_attempts enable row level security;
alter table public.test_answers enable row level security;
alter table public.topic_progress enable row level security;
alter table public.module_progress enable row level security;
alter table public.xp_transactions enable row level security;
alter table public.achievements enable row level security;
alter table public.user_settings enable row level security;
alter table public.ai_image_generations enable row level security;
alter table public.ai_user_daily_usage enable row level security;
alter table public.ai_global_daily_usage enable row level security;

-- profiles (pk = id)
create policy "profiles_select_own" on public.profiles for select to authenticated using ((select auth.uid()) = id);
create policy "profiles_insert_own" on public.profiles for insert to authenticated with check ((select auth.uid()) = id);
create policy "profiles_update_own" on public.profiles for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

-- user_settings (pk = user_id)
create policy "settings_all_own" on public.user_settings for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Standard user_id ownership policies
create policy "subjects_all_own" on public.subjects for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "modules_all_own" on public.modules for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "topics_all_own" on public.topics for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "notes_all_own" on public.notes for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "uploaded_files_all_own" on public.uploaded_files for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "resources_all_own" on public.learning_resources for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "mcqs_all_own" on public.mcqs for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "mcq_options_all_own" on public.mcq_options for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "flashcards_all_own" on public.flashcards for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "flashcard_reviews_all_own" on public.flashcard_reviews for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "tests_all_own" on public.tests for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "snapshots_all_own" on public.test_question_snapshots for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "attempts_all_own" on public.test_attempts for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "answers_all_own" on public.test_answers for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "topic_progress_all_own" on public.topic_progress for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "module_progress_all_own" on public.module_progress for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "achievements_select_own" on public.achievements for select to authenticated using ((select auth.uid()) = user_id);
create policy "xp_transactions_select_own" on public.xp_transactions for select to authenticated using ((select auth.uid()) = user_id);

-- AI quota tables: users may READ their own history/usage, ONLY service_role (Worker) mutates them
create policy "ai_gen_select_own" on public.ai_image_generations for select to authenticated using ((select auth.uid()) = user_id);
create policy "ai_gen_delete_own" on public.ai_image_generations for delete to authenticated using ((select auth.uid()) = user_id);
create policy "ai_user_usage_select_own" on public.ai_user_daily_usage for select to authenticated using ((select auth.uid()) = user_id);
-- ai_global_daily_usage intentionally has NO authenticated policies (service_role only).
