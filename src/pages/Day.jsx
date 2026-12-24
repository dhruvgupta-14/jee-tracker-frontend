import { Link, Navigate, useParams } from 'react-router';
import { CalendarDays, CircleCheck, Radio } from 'lucide-react';
import { useComments, useDay, useSchedule } from '../lib/queries.js';
import { PRACTICE_TYPES } from '../lib/constants.js';
import { duration, fmtDate, isDateStr, todayStr } from '../lib/dates.js';
import { Card, ErrorBox, Loading, SubjectLabel } from '../components/ui.jsx';
import StudySessions from '../components/StudySessions.jsx';
import SleepLog from '../components/SleepLog.jsx';

function LectureList({ date, today, schedule }) {
  const { data: plan, error, refetch } = schedule;
  const rows = plan?.rows.filter(r => r.date === date);
  return <Card title={today ? 'Today’s schedule' : 'Lectures'}
    action={<Link className="text-sm text-accent" to={'/schedule?date=' + date}>View schedule</Link>}>
    {error && <ErrorBox error={error} onRetry={refetch}/>}
    {!plan && !error && <Loading/>}
    {rows?.length === 0 && <p className="text-sm text-ink-2">
      {today ? 'No lectures scheduled today.' : 'No lectures logged.'}
    </p>}
    <ul className="divide-y divide-line">
      {rows?.map(r => <li key={r.id} className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-0">
        <Link to={'/chapter/' + r.chapterId + '?lecture=' + r.no}
          className="flex min-w-0 flex-1 flex-col gap-1 text-sm hover:text-accent sm:flex-row sm:items-center">
          <SubjectLabel id={r.subject} className="w-28 shrink-0 text-xs text-ink-2 sm:text-sm"/>
          <span className="min-w-0 wrap-anywhere font-medium">{r.name} · L{r.no}</span>
        </Link>
        {r.done ? <CircleCheck size={18} className="shrink-0 text-good-text" aria-label="Watched"/> :
          r.live && <a className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-chemistry/10 px-3 py-2 text-sm text-chemistry"
            href={r.live.url} target="_blank" rel="noreferrer" title={r.live.title}>
            {r.original === date ? <><Radio size={15}/> Live</> : 'Recording'} ↗
          </a>}
      </li>)}
    </ul>
  </Card>;
}

export default function Day() {
  const { date: requested } = useParams();
  const schedule = useSchedule({ watch: !requested });
  const today = schedule.data?.today ?? todayStr();
  const date = isDateStr(requested) ? requested : today;
  const day = useDay(date > today ? today : date);
  if (date > today) return <Navigate to="/today" replace/>;
  return <div className="space-y-4">
    <header className="flex items-center justify-between gap-3">
      <h1>{requested ? 'Study log' : 'Today'}</h1>
      <Link to="/analytics/history" className="inline-flex items-center gap-2 py-2 text-sm text-ink-2 hover:text-accent">
        <CalendarDays size={16}/>{fmtDate(date, {weekday:'short', day:'numeric', month:'short', year:'numeric'})}
      </Link>
    </header>
    <LectureList schedule={schedule} date={date} today={date === today}/>
    {day.error && <ErrorBox error={day.error} onRetry={day.refetch}/>}
    {day.isLoading && <Loading/>}
    {day.data && <StudySessions key={date} day={day.data} today={date === today}/>}
    {day.data && <SleepLog key={'sleep-'+date} date={date} entries={day.data.sleep}/>}
    {requested && day.data && <HistoryDetails key={'history-'+date} day={day.data}/>}
  </div>;
}

// Keep old records available on their original dates without a second time-entry form.
function HistoryDetails({ day }) {
  const comments = useComments('day',day.date);
  const practice = day.practice.filter(p => p.recorded);
  if (!day.dayNote && !practice.length && !comments.data?.length) return null;
  return <details className="space-y-2 text-sm text-ink-2">
    <summary className="py-2">Earlier records</summary>
    {day.dayNote && <p className="whitespace-pre-wrap">{day.dayNote}</p>}
    {practice.map(p => <p key={p.slot} className="wrap-anywhere">
      {[p.chapterName, PRACTICE_TYPES.find(t=>t.id === p.type)?.label || 'Practice',
        p.minutes ? duration(p.minutes) : '', p.note].filter(Boolean).join(' · ')}
    </p>)}
    {comments.data?.map(c => <p key={c.id} className="whitespace-pre-wrap">{c.authorName} · {c.text}</p>)}
  </details>;
}
