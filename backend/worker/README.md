# LearnQuest — Cloudflare Worker API Scaffold

This Worker handles backend API endpoints for LearnQuest:

- `GET /health` — lightweight service health check
- `POST /api/media/upload-url` — placeholder for Cloudflare R2 upload authorization
- `GET /api/media/:key` — placeholder for Cloudflare R2 object retrieval
- `POST /api/notes/generate` — placeholder for AI handwritten notes generation (returns `501 Not Implemented` while in mock phase)

## Local Setup (When Ready)

1. `npm install`
2. Copy `.dev.vars.example` to `.dev.vars`
3. Copy `wrangler.toml.example` to `wrangler.toml`
4. Run `npm run dev` (requires Wrangler CLI)

No real Cloudflare account, R2 bucket, or AI provider key is needed right now.
