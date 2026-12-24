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

Open the site in **Chrome** and choose **Install app** from the browser menu.
Updates arrive automatically when you redeploy.

## Pages

| Page | What it shows |
|---|---|
| Today | Lecture suggestions, study sessions, daily total, optional hours goal and sleep log |
| Schedule | Weekly lecture plan with calendar navigation, watched lectures, live links and catch-up recordings |
| Syllabus | Remaining lectures, estimated finish, chapter progress and Earlier work |
| To-do | Shared checklist, optional subjects, due dates and the mentor message |
| Analytics | Study hours and sessions, sleep chart and History |

Both accounts start on Today. The profile opens the hours goal, weekly rest day, Class 11 target date and logout. Both accounts can edit progress. The mentor can share or clear a message in To-do. Checking a task adds no lecture completions or minutes.

Lecture estimates follow the rolling schedule. Core completion includes all lectures, practice and short notes. JEE Main and Advanced PYQs have independent statuses. Existing combined PYQ records remain unchanged.

In **Syllabus**, open a chapter and use **Edit total** to add or remove lectures at the end. The schedule updates automatically. Saved completions and notes are protected. Mark lectures manually.

In **Today**, choose a start time and tap **Start session**. The running session survives reloads. Choose **Finish**, check the end time, fill in the subject, type and topic, then save. Use **Add session** for completed work. Sessions are editable and cannot overlap or cross midnight. Today links to unfinished entries from earlier dates.

The first timed session on a date replaces older minute estimates in totals for that date. Removing the last session restores them. Dated **History** entries also give access to old practice records, notes and comments.

Study analytics uses timed study sessions exclusively. Average time per day includes all calendar days in the selected range, including days with no sessions. Average session duration divides total minutes by the session count. Earlier time estimates remain available in History.

Choose **Add sleep** on Today or open the wake-up date from History. For **Night**, a start time later than the wake-up time means the previous evening. **Nap** stays on the same date. Both accounts can edit and delete entries. The sleep chart leaves missing days blank. All three sleep averages use the number of days with at least one entry, so a night-only day contributes zero nap minutes. The count above 10 hours uses the sum of all entries on each wake-up date.

Run `node --test test/render.test.js` to render student and mentor routes with fixtures. Run `npm run build` to check the production PWA.

Change `public/logo.svg` and run `npm run icons` to regenerate the app icons.
