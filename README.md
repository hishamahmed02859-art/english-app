# إنجليزي من الصفر / English from Zero

An English-learning web app that teaches Arabic speakers from A1 to C2 with AI built into every
step: a bilingual tutor, field-based conversation practice (everyday work talk and full job
interviews), multi-mode practice for the same lesson, spaced-repetition vocabulary, daily tasks,
streaks and XP. The interface is Arabic-first with full RTL and switches to English with one click.

Stack: React 18 + Vite + TypeScript + Tailwind (frontend), Node + Express + TypeScript + PostgreSQL
(backend), Groq `llama-3.3-70b-versatile` for AI, browser Web Speech API for speech. Free tier only,
no paid speech services.

## What is in the box

- 36 hand-written lessons (6 per CEFR level, A1 to C2) with a speaking/writing task each. The
  curriculum is written from scratch against CEFR descriptors and standard learner grammar and
  vocabulary lists, so no course material is copied.
- Placement test: 20 AI-generated questions, no answer key sent to the browser, result sets the
  level and the strengths/weaknesses summary.
- Computed locks: a level opens when it is the learner's level or below, or when the level before it
  is finished; lessons inside a level are sequential.
- AI tutor that answers bilingually (English usage plus Arabic explanation) in the same message.
- Field practice for 8 fields (medicine, engineering, HR, accounting, business, customer service,
  travel, academic) in two modes: everyday work conversation and a job-interview simulation with
  corrections and feedback after the session.
- Practice for the same lesson in four ways: sentence ordering, gap fill, listening, visual matching.
  Every mode has a built-in offline generator, so practice works even if the AI call fails.
- Vocabulary bank with SM-2 spaced repetition, daily tasks, XP (50/lesson, 20/task, 10/practice),
  streak counting, and a progress chart across levels.
- Lesson video: the long reference video is embedded and each lesson points at the minute to start
  from, with an "open on YouTube" link.

## Layout

```
backend/    Express API, TypeScript, strict mode
  src/config      env (zod), pg pool, schema + additive schema
  src/data        curriculum (a1..c2), placement bank, CEFR descriptors, glossary
  src/services    aiService, prompts, curriculum, progress, dailyTasks, practice, roleplay, youtube
  src/routes      auth, placement, levels, lessons, tasks, ai, roleplay, practice, vocabulary, daily-tasks
  src/scripts     migrate, seed, generateDailyTasks
frontend/   Vite + React + Tailwind app, ar/en locales, RTL
```

## Run it locally

```bash
# 1. database (any PostgreSQL 14+; Neon works the same way)
createdb english_app

# 2. backend
cd backend
cp .env.example .env          # then fill DATABASE_URL, JWT_SECRET, GROQ_API_KEY
npm install
npm run migrate               # idempotent; creates tables, indexes, seed rows for levels
npm run seed                  # writes the 36 lessons and their tasks
npm run dev                   # http://localhost:5055

# 3. frontend
cd ../frontend
cp .env.example .env.local    # VITE_API_URL=http://localhost:5055/api
npm install
npm run dev                   # http://localhost:5173
```

`npm run build` in both folders produces a production build. `npm run daily-tasks` generates the
day's tasks on demand; the API also schedules the same job at 00:00 UTC.

### Environment variables (backend)

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string (Neon gives you one with `?sslmode=require`) |
| `JWT_SECRET`, `JWT_EXPIRES_IN` | session tokens |
| `GROQ_API_KEY`, `AI_MODEL` | AI provider key and model (`llama-3.3-70b-versatile`) |
| `AI_PROVIDER`, `OPENAI_API_KEY`, `OPENAI_BASE_URL` | optional: point at any OpenAI-compatible endpoint instead of Groq |
| `CORS_ORIGIN` | comma-separated list of allowed frontend origins |
| `YOUTUBE_VIDEO_ID` | the reference video embedded in lessons |
| `PORT` | API port (5055 by default) |

Frontend needs one variable: `VITE_API_URL`, the public API base ending in `/api`.

## Deploy (free tiers, build-time database)

The vault values (Neon connection string, Groq key) are write-only, so nothing can be copied into a
local `.env`. Migration and seeding therefore run inside the Render build, against the database in
Render's environment. Everything below is free tier and needs no card.

**Accounts:** GitHub (source), Render (backend), Vercel (frontend), Neon (database), Groq (AI key).

### 1. Neon
Project `english-app`, region AWS Europe Central 1 (Frankfurt), Postgres 18, database `neondb`,
branch `production`. Leave the schema empty: the Render build creates it.

### 2. Render (backend)
- New Web Service from the GitHub repo, **region Frankfurt** so the server sits next to the database.
- Root directory `backend`.
- Build command: `npm install && npm run build && npm run migrate:prod && npm run seed:prod`
- Start command: `npm start`
- Health check path: `/api/health`
- Environment:

  | Variable | Value |
  | --- | --- |
  | `DATABASE_URL` | Neon pooled connection string (`?sslmode=require`) - supplied by vault fill, never stored in the repo |
  | `JWT_SECRET` | a long random string |
  | `JWT_EXPIRES_IN` | `7d` |
  | `AI_PROVIDER` | `groq` |
  | `GROQ_API_KEY` | supplied by vault fill |
  | `AI_MODEL` | `openai/gpt-oss-120b` |
  | `AI_MODEL_FALLBACK` | `qwen/qwen3.8-27b` |
  | `CORS_ORIGIN` | the Vercel URL |
  | `YOUTUBE_VIDEO_ID` | `nSrjNHK6slw` |
  | `NODE_ENV` | `production` |

Migration and seed run on every build, and both are idempotent: `migrate:prod` only creates what is
missing, `seed:prod` upserts levels and lessons by level code and lesson order, and deletes only the
shipped lessons that fall beyond the end of the curriculum. Lessons the owner added in the admin area
are marked as his and are never touched. So a redeploy is safe and does not reset learner progress.

### 3. Vercel (frontend)
- Import the same repo, root directory `frontend`, framework Vite.
- Environment: `VITE_API_URL` = `https://<render-service>.onrender.com/api`
- Build `npm run build`, output `dist`.
- After the first deploy, put the Vercel URL into Render's `CORS_ORIGIN` and redeploy the backend.

### 4. After it is live
- Neon's free compute suspends when idle, and Render's free service sleeps after a quiet spell, so the
  first load after a pause can take 30-60 seconds. That is expected, not a bug.
- Smoke test as a fresh learner on the public URL: register, placement, one lesson, one task graded
  by the real model, one tutor turn, one roleplay turn, one vocabulary review.

### Notes on the free AI tier
Groq's free plan is one shared budget for the whole account: about 30 requests a minute, 1,000 a day,
8,000 tokens a minute and 200,000 tokens a day. Every prompt is kept short, each feature caps its own
output tokens, background work (daily tasks, curriculum generation) waits for a quiet minute, and when
the budget is gone the app answers in plain words in both languages instead of failing. The model list
is behind `AI_MODEL`/`AI_MODEL_FALLBACK`, and if the provider says a model does not exist on the plan
the other one takes over automatically.

### Long curriculum
`npm run generate-curriculum` builds the level-by-level track from `docs/curriculum-outline.md` and
`src/data/curriculum/plan.json` (141 lessons: A1 27, A2 26, B1 24, B2 24, C1 20, C2 20). It saves
progress after every lesson, so it can be stopped and resumed, and a level only switches over when its
whole plan is written. Add `-- A1 A2` to limit it to some levels, `--dry-run` to see the order without
calling the AI.

## Notes and limits

- The reference YouTube video (`nSrjNHK6slw`) has transcripts disabled, so lesson timestamps cannot be
  derived from it. Lessons fall back to `video_start_sec = 0` and show "start at minute X" plus a direct
  link. To get real timestamps, point `YOUTUBE_VIDEO_ID` at a video that allows transcripts.
- AI calls have a 30 second timeout, one retry, and a single "plain JSON only" re-ask when parsing fails.
  Every AI feature has a non-AI fallback path so a provider outage degrades rather than breaks the app.
- AI endpoints are rate limited per user (10 calls a minute).
- Speech uses the browser's Web Speech API: availability of Arabic and English voices depends on the
  browser and OS.
