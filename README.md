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

## Deploy checklist (free tiers)

What has actually been run on this code: `npm run build` in both apps, `node dist/index.js` serving
`/api/health`, `npm run migrate:prod`, `npm run seed:prod`, and the whole API walkthrough against
PostgreSQL 16. What has not been run: Neon, Render and Vercel themselves, because no accounts exist
for them yet. Nothing below needs a paid plan.

Do it in this order.

1. **Neon** - create a project, copy the connection string (it ends in `?sslmode=require`).
2. **Load the schema and content**, from your machine, with that string:
   ```bash
   cd backend
   npm install && npm run build
   DATABASE_URL="<neon connection string>" npm run migrate:prod
   DATABASE_URL="<neon connection string>" npm run seed:prod
   ```
   `migrate:prod` is idempotent. `seed:prod` writes 6 levels, 36 lessons and 36 tasks and is safe to
   re-run (it updates by level code and lesson order). Both use the compiled build, so they do not
   need `ts-node` on the server.
3. **Groq** - create an API key at console.groq.com.
4. **Render** - new Web Service from the repo:
   - root directory `backend`
   - build command `npm install && npm run build`
   - start command `npm start`
   - health check path `/api/health`
   - environment:
     | Variable | Value |
     | --- | --- |
     | `DATABASE_URL` | the Neon string |
     | `JWT_SECRET` | a long random string (not the example one) |
     | `JWT_EXPIRES_IN` | `7d` |
     | `AI_PROVIDER` | `groq` |
     | `GROQ_API_KEY` | the Groq key |
     | `AI_MODEL` | `llama-3.3-70b-versatile` |
     | `CORS_ORIGIN` | the Vercel URL, e.g. `https://your-app.vercel.app` |
     | `YOUTUBE_VIDEO_ID` | `nSrjNHK6slw` (or a video that allows transcripts) |
     | `NODE_ENV` | `production` |
5. **Vercel** - import the repo:
   - root directory `frontend`, framework Vite
   - environment `VITE_API_URL` = `https://<your-render-service>.onrender.com/api`
   - build `npm run build`, output `dist`
6. Set the final Vercel URL in Render's `CORS_ORIGIN` and redeploy the backend, then open the site and
   check: register, placement test, dashboard, a lesson with its video, one AI tutor message, one
   roleplay turn, one practice set, one vocabulary add, and the language toggle.
7. Optional: point a daily cron on Render (or any scheduler) at `npm run daily-tasks:prod` if you would
   rather not rely on the in-process 00:00 UTC job.

`GROQ_API_KEY` must stay server-side. The frontend only needs `VITE_API_URL`.

## Notes and limits

- The reference YouTube video (`nSrjNHK6slw`) has transcripts disabled, so lesson timestamps cannot be
  derived from it. Lessons fall back to `video_start_sec = 0` and show "start at minute X" plus a direct
  link. To get real timestamps, point `YOUTUBE_VIDEO_ID` at a video that allows transcripts.
- AI calls have a 30 second timeout, one retry, and a single "plain JSON only" re-ask when parsing fails.
  Every AI feature has a non-AI fallback path so a provider outage degrades rather than breaks the app.
- AI endpoints are rate limited per user (10 calls a minute).
- Speech uses the browser's Web Speech API: availability of Arabic and English voices depends on the
  browser and OS.
