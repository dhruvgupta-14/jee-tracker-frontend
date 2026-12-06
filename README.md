# JEE Tracker — Frontend

React (Vite) app for the JEE prep tracker. It can be installed on Android as an app (PWA).

## Run locally

```bash
npm install
cp .env.example .env     # VITE_API_URL=http://localhost:4000
npm run dev              # http://localhost:5173
```

The backend must be running too (see the backend repo).

## Deploy on Vercel (free)

1. Push this folder to its own GitHub repo.
2. Vercel → **Add New → Project** → import the repo. Framework preset: **Vite** (auto-detected).
3. Environment variables:
   - `VITE_API_URL` = your Render URL, e.g. `https://jee-tracker-api.onrender.com`
   - `VITE_TIMEZONE` = `Asia/Kolkata`
4. Deploy. Then put the Vercel URL in the backend's `CORS_ORIGIN` on Render.

`vercel.json` sends every route to `index.html` so links like `/chapter/…` work on refresh.

## Install on Android

Open the site in **Chrome** → tap **Install** (banner in the app or Settings page), or **⋮ → Install app**.
Updates arrive automatically when you redeploy.

## Pages

| Page | What it shows |
|---|---|
| Home | Overall %, streak, today's targets, per-subject progress, pace & projected finish, activity heatmap, backlog, last 7 days, comments |
| Today | 1 lecture slot per subject + practice sessions + day note (any past day via ‹ ›) |
| Syllabus | Chapters by subject (Chemistry grouped Physical / Inorganic / Organic) |
| Chapter | Lecture grid with per-lecture notes, checklist (class notes, sheet, PYQ, short notes), chapter notes, comments |
| History | Month calendar |
| Settings | Daily targets, target date, rest day, completion weights, install, log out |

Change `public/logo.svg` and run `npm run icons` to regenerate the app icons.
