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
| Home | Mentor overview, weekly reviews, active doubts and next live class |
| Today | Today's lecture schedule and manual study sessions with a daily total |
| Schedule | Actual lecture history, automatic daily suggestions, fixed live links and missed recordings |
| Syllabus | Core completion, chapter milestones, earlier work editor, exam log and revision |
| Stats | Logged hours and session counts by day, subject and type for a preset or custom range |
| Profile | Daily targets, focus target, rest day, target date, install and logout |

Both users can edit the shared study record. The existing viewer account appears as Mentor and can publish weekly reviews. Open **All tasks** to reschedule, restore or reopen a to-do. Linked tasks reflect the underlying lecture or dated practice slot. Standalone tasks earn no study minutes.

Use **Add session** to enter start, end, subject, type and topic. Sessions are editable and cannot overlap or cross midnight. The first timed session on a date replaces older minute estimates in totals for that date. Removing the last session restores them. Mark lectures manually in **Syllabus**. Dated **History** entries also give access to old practice records, notes and comments.

Analytics uses timed study sessions exclusively. Average time per day includes all calendar days in the selected range, including days with no sessions. Average session duration divides total minutes by the session count. Earlier time estimates remain available in History.

Run `node --test test/render.test.js` to render student and mentor routes with fixtures. Run `npm run build` to check the production PWA.

Change `public/logo.svg` and run `npm run icons` to regenerate the app icons.
