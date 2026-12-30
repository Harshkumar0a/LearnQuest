# LearnQuest

A tactile, gamified Learning Management System (LMS) built with **React**, **TypeScript**, **Vite**, **Tailwind CSS**, **React Router**, **Framer Motion**, and **Lucide Icons**, prepared for **Supabase**, **Cloudflare Workers**, and **Cloudflare R2** integration.

Visual reference: the supplied Google Stitch design system located in [`stitch_learnquest_gamified_lms_platform/`](./stitch_learnquest_gamified_lms_platform/learnquest_design_system.md).

---

## Project Status

This repository is currently set up in **development mock mode**:

- No real API keys or cloud credentials are required to run locally.
- All authentication, subjects, modules, MCQs, flashcards, and notes run through typed **mock services** backed by local mock data.
- No AI images are generated during development.
- Nothing is deployed publicly.

---

## Folder Structure

```text
LearnQuest/
├── .env.example                    # Root environment variable template (placeholders only)
├── .gitignore                      # Excludes secrets, .env, .dev.vars, credentials, build output
├── package.json                    # Convenience workspace scripts
├── README.md
├── stitch_learnquest_gamified_lms_platform/   # Supplied Google Stitch visual reference
├── frontend/
│   ├── .env.example                # Vite frontend env template (VITE_* only)
│   ├── index.html
│   ├── package.json
│   ├── postcss.config.js
│   ├── tailwind.config.ts          # Tokens mapped from learnquest_design_system.md
│   ├── tsconfig.json
│   ├── tsconfig.app.json
│   ├── tsconfig.node.json
│   ├── vite.config.ts
│   ├── public/
│   │   └── favicon.svg
│   └── src/
│       ├── components/
│       │   ├── common/             # BrandLogo, StatPill
│       │   ├── layout/             # AppShell, FocusShell, AuthShell
│       │   └── ui/                 # Button, Card, Badge, Input, ProgressBar, etc.
│       ├── context/                # ThemeContext, AuthContext (mock-first)
│       ├── data/                   # Realistic mock dataset aligned with Stitch
│       ├── hooks/                  # useDocumentTitle, useLocalStorage
│       ├── lib/                    # cn, typed env, Supabase & Worker client placeholders
│       ├── pages/                  # Route pages (Dashboard, Login, & scaffolded routes)
│       ├── routes/                 # AppRouter (responsive routing)
│       ├── services/               # Typed mock service layer ready for real APIs
│       ├── types/                  # Shared domain models
│       ├── App.tsx
│       ├── index.css
│       ├── main.tsx
│       └── vite-env.d.ts
└── backend/
    ├── supabase/
    │   ├── README.md
    │   ├── config.toml
    │   └── migrations/
    │       └── 00001_initial_schema_placeholder.sql
    └── worker/
        ├── .dev.vars.example       # Local Worker env template (placeholders only)
        ├── package.json
        ├── README.md
        ├── tsconfig.json
        ├── wrangler.toml.example   # Wrangler config template (no real IDs)
        └── src/
            ├── index.ts            # Worker entrypoint
            ├── types.ts            # Env bindings interface
            ├── routes/
            │   ├── health.ts
            │   ├── media.ts        # Cloudflare R2 placeholder routes
            │   └── notes.ts        # AI handwritten notes job placeholder
            └── utils/
                ├── cors.ts
                └── response.ts
```

---

## Running Locally

### Prerequisites

- **Node.js** `>= 20.x`
- **npm** `>= 10.x`

### 1. Install Frontend Dependencies

```bash
cd frontend
npm install
```

### 2. Optional: Copy Environment Template

Mock mode is enabled by default even without a `.env.local` file. When you are ready to customize local variables:

```bash
# Windows PowerShell
Copy-Item frontend\.env.example frontend\.env.local

# macOS / Linux
cp frontend/.env.example frontend/.env.local
```

### 3. Start the Frontend Dev Server

From the repository root:

```bash
npm run dev
```

Or from `frontend/`:

```bash
npm run dev
```

Open `http://localhost:5173` in your browser.

### 4. Typecheck & Production Build

```bash
npm run typecheck
npm run build
```

### 5. Optional: Backend Cloudflare Worker (Placeholder)

To install and typecheck the Worker scaffold locally:

```bash
cd backend/worker
npm install
npm run typecheck
```

Copy `backend/worker/.dev.vars.example` to `backend/worker/.dev.vars` and `wrangler.toml.example` to `wrangler.toml` only when you are ready to run Wrangler locally with real bindings.

---

## Integrations Requiring Real Credentials Later

When moving past mock mode, configure these externally (never commit them to Git):

| Integration | Variables | Where Stored |
| --- | --- | --- |
| **Supabase (Frontend)** | `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | `frontend/.env.local` |
| **Supabase (Worker Admin)** | `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | `backend/worker/.dev.vars` / Wrangler secrets |
| **Cloudflare R2 Storage** | `R2_ACCOUNT_ID`, `R2_BUCKET_NAME`, `R2_PUBLIC_BASE_URL` + Wrangler R2 binding | `backend/worker/wrangler.toml` & `.dev.vars` |
| **AI Handwritten Notes Provider** | `AI_PROVIDER_API_KEY` | `backend/worker/.dev.vars` / Wrangler secrets |
| **Worker CORS** | `ALLOWED_ORIGINS` | `backend/worker/.dev.vars` |

---

## Security Practices

- Never commit `.env`, `.env.local`, `.dev.vars`, `wrangler.toml` (with real IDs), or credential files.
- Only `VITE_*` variables are exposed to the frontend bundle — never place `service_role` keys or private API keys in `frontend/`.
- Keep `VITE_USE_MOCK_DATA=true` until Supabase Auth, RLS policies, and Worker verification are configured.
