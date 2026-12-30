# LearnQuest — Supabase Database & Auth

This folder holds Supabase local configuration and SQL migration placeholders for LearnQuest.

## Current Status

- **Not connected yet.** No project URL, anon key, or service role key is configured.
- The frontend runs cleanly in mock mode (`VITE_USE_MOCK_DATA=true`).

## Planned Tables (See `migrations/00001_initial_schema_placeholder.sql`)

- `profiles` — learner display name, level, XP, streak metadata, preferences
- `subjects` — top-level study subjects owned by a user
- `modules` — ordered modules belonging to a subject
- `topics` — study topics with markdown notes and mastery state
- `questions` — MCQ bank tied to subjects/modules/topics
- `flashcards` — spaced-repetition cards with review intervals
- `notes_assets` — metadata pointers to files stored in Cloudflare R2
- `practice_sessions` — completed quizzes and mock test summaries

## Security Checklist Before Connecting

1. Enable **Row Level Security (RLS)** on every user-owned table.
2. Add explicit `SELECT`, `INSERT`, `UPDATE`, `DELETE` policies scoped to `auth.uid()`.
3. Never expose `SUPABASE_SERVICE_ROLE_KEY` in frontend code.
4. Keep database migrations version-controlled in `migrations/`.
