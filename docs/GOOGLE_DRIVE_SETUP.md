# LearnQuest — Google Drive Private Storage Setup Checklist

LearnQuest uses **each user's own private Google Drive** to store Notes Images and Practice Images.
Structured data (users, subjects, modules, topics, MCQs, flashcards, test attempts, XP, and media metadata) lives in **Supabase PostgreSQL**.

No Cloudflare Workers, Cloudflare R2, Cloudinary, ImageKit, AI image generation, or credit-card storage services are required.

---

## 1. Google Cloud Project

1. Open the [Google Cloud Console](https://console.cloud.google.com/).
2. Create or select your **LearnQuest** project.
3. No billing account or credit card is needed for the Google Drive API under standard OAuth usage.

## 2. Enable Google Drive API

1. Go to **APIs & Services → Library**.
2. Search for **Google Drive API**.
3. Click **Enable**.

## 3. Configure OAuth Consent Screen

1. Go to **APIs & Services → OAuth consent screen**.
2. Choose **External** user type (so each LearnQuest user can connect their own Google account).
3. Fill in:
   - App name: `LearnQuest`
   - User support email & Developer contact email
4. Under **Scopes**, add ONLY the least-privilege scope:
   - `https://www.googleapis.com/auth/drive.file`
   - This lets LearnQuest create and manage **only** files/folders it created inside `LearnQuest/`. It cannot see unrelated personal files in the user's Drive.
5. **Testing mode restriction**:
   - While Publishing Status is **Testing**, add every Google account you want to test with under **Test users**.
   - Unverified apps in Testing mode show a warning screen and limit access to listed test users (up to 100).
   - For public launch with arbitrary Google users, submit the app for Google OAuth verification through the Console.

## 4. Create OAuth 2.0 Web Client ID

1. Go to **APIs & Services → Credentials → Create Credentials → OAuth client ID**.
2. Application type: **Web application**.
3. Under **Authorized JavaScript origins**, add:
   - Local development: `http://localhost:5173`
   - Production (GitHub Pages): your exact HTTPS origin **without** a trailing slash, e.g. `https://<your-username>.github.io`
4. **Authorized redirect URIs**:
   - **Not required** for the browser-only Google Identity Services Token Client (`initTokenClient`) flow used by LearnQuest. Leave blank unless you add a separate server-side code flow later.
5. Copy the **Client ID** (ends with `.apps.googleusercontent.com`).
6. **Do NOT put the Client Secret in frontend code or any `VITE_*` variable.** The GIS Token Client does not use a Client Secret.

## 5. Environment Variables

Root `.env.local` (already gitignored):

```env
VITE_SUPABASE_URL=your-supabase-project-url
VITE_SUPABASE_ANON_KEY=your-supabase-anon-public-key
VITE_GOOGLE_CLIENT_ID=your-google-oauth-web-client-id.apps.googleusercontent.com
```

> Remove `GOOGLE_CLIENT_SECRET` from frontend `.env.local` if you are not running a backend server that needs it. Never commit `.env.local` to Git.

## 6. Supabase Database Migration

Run this new additive migration in **Supabase Dashboard → SQL Editor**:

- `backend/supabase/migrations/00005_media_files_google_drive.sql`

This creates `public.media_files` with strict Row Level Security (`auth.uid() = user_id`) storing only metadata and `drive_file_id` — zero binary data and zero public links.

## 7. Security & Privacy Behavior

- **Private by default**: LearnQuest never calls `permissions.create` and never sets `anyone` permissions.
- **No `localStorage` tokens**: Access tokens stay strictly in memory and expire automatically (~1 hour) or when the tab refreshes. Users simply click **Reconnect Google Drive**.
- **Temporary Blob URLs**: `PrivateDriveImage` fetches images with `Authorization: Bearer <token>`, creates a temporary Blob URL, and revokes it automatically when unmounted.
- **Folder layout**:
  `LearnQuest / <Subject> / <Module> / <Topic> / Notes Images`
  `LearnQuest / <Subject> / <Module> / <Topic> / Practice Images`
