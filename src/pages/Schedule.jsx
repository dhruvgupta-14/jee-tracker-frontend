import { SUBJECTS } from '../lib/constants.js';
import { Link, useSearchParams } from 'react-router';
import { CalendarDays, ChevronLeft, ChevronRight, Radio } from 'lucide-react';
import { useApiMutation, useSchedule, useChapters } from '../lib/queries.js';
import { api } from '../lib/api.js';
import { isDateStr, todayStr, fmtDate, addDays, mondayIndex } from '../lib/dates.js';
import { Badge, Card, ErrorBox, Button, Loading, Segmented, SubjectLabel } from '../components/ui.jsx';

function Reconcile({ row }) {
  const { data } = useChapters();
  const ch = data?.find(c => c.id === row.chapterId);
  const save = useApiMutation(() => api('/chapters/' + ch.id + '/baseline', {
    method: 'PUT', body: { updatedAt: ch.updatedAt, numbers: [...new Set([...ch.doneNos, 1])], stages: {} },
  }));
  if (!ch || ch.doneNos.includes(1)) return null;
  return <Card title="Ionic Equilibrium · Lesson 1" subtitle="Previously watched. Confirm once to include it without adding daily activity.">
    <Button size="sm" loading={save.isPending} onClick={() => save.mutate()}>Confirm watched</Button>
    {save.error && <ErrorBox error={save.error}/>}
  </Card>;
}

function ScheduleCalendar({ date, select, days, rows, today }) {
  return <Card title={fmtDate(date, { month: 'long', year: 'numeric' })} subtitle="Select a date to see its lectures.">
    <div className="grid grid-cols-7 gap-1 text-center sm:gap-2">
      {['M','T','W','T','F','S','S'].map((day,i) => <span key={i} className="pb-1 text-xs text-ink-2">{day}</span>)}
      {Array.from({length: mondayIndex(days[0])}, (_, i) => <span key={i}/>)}
      {days.map(d => {
        const lectures = rows.filter(r => r.date === d);
        const subjects = new Set(lectures.map(r => r.subject));
        const live = rows.some(r => r.live && r.original === d);
        return <button key={d} type="button" aria-label={fmtDate(d) + ', ' + lectures.length + ' lectures' + (live ? ', live class' : '')}
          aria-pressed={date === d} onClick={() => select(d)}
          className={'flex min-h-11 flex-col items-center justify-center gap-1.5 rounded-lg border text-xs font-medium sm:min-h-14 sm:text-sm ' +
            (date === d ? 'border-accent bg-accent/15 text-accent' : d === today ? 'border-axis bg-surface-2' : 'border-transparent bg-page hover:bg-surface-2')}>
          {Number(d.slice(-2))}
          <span className="flex h-1.5 items-center gap-0.5">
            {[...subjects].map(subject => <span key={subject} className="size-1.5 rounded-full"
              style={{background: 'var(--color-' + subject + ')'}}/>)}
            {live && <span className="size-1.5 rotate-45 bg-ink"/>}
          </span>
        </button>;
      })}
    </div>
    <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-ink-2">
      <SubjectLabel id="physics" short/><SubjectLabel id="chemistry" short/><SubjectLabel id="maths" short/>
      <span className="flex items-center gap-1.5"><span className="size-1.5 rotate-45 bg-ink"/> Live</span>
    </div>
  </Card>;
}

export default function Schedule() {
  const { data: plan, error, refetch } = useSchedule({ watch: true });
  const today = plan?.today ?? todayStr();
  const [params, setParams] = useSearchParams();
  const requested = params.get('date');
  const date = isDateStr(requested) ? requested : today;
  const views = ['Day', 'Week', 'Month'];
  const view = views.includes(params.get('view')) ? params.get('view') : requested ? 'Day' : 'Week';
  function navigate(nextDate, nextView) {
    if (!isDateStr(nextDate)) return;
    setParams({ date: nextDate, view: nextView }, { replace: true });
  }
  const setDate = d => navigate(d, view);
  const setView = v => navigate(date, v);
  if (error && !plan) return <ErrorBox error={error} onRetry={refetch}/>;
  if (!plan) return <Loading/>;
  const rows = plan.rows;
  const pending = rows.find(r => r.needsConfirmation);
  const start = view === 'Month' ? date.slice(0, 7) + '-01' : view === 'Week' ? addDays(date, -mondayIndex(date)) : date;
  const count = view === 'Month' ? new Date(Date.UTC(+date.slice(0,4), +date.slice(5,7), 0)).getUTCDate() : view === 'Week' ? 7 : 1;
  const days = Array.from({ length: count }, (_, i) => addDays(start, i));
  const offset = dir => setDate(addDays(start, dir > 0 ? count : -1));
  return <div className="space-y-4">
    <div className="flex items-center justify-between">
      <h1>Ideal schedule</h1>
      <button className="text-sm underline" onClick={() => navigate(today, 'Day')}>Today</button>
    </div>
    <p className="text-sm text-ink-2">Your lecture history updates this plan automatically.</p>
    {error && <ErrorBox error={error} onRetry={refetch}/>}
    {pending && <Reconcile row={pending}/>}
    <div className="flex flex-col gap-3 rounded-2xl border border-line bg-surface/50 p-2 md:flex-row md:items-center md:justify-between">
    <div className="w-full md:max-w-sm"><Segmented options={views.map(id => ({ id, label: id }))} value={view} onChange={setView}/></div>
    <div className="flex items-center justify-between">
      <button className="icon-button" aria-label="Previous" onClick={() => offset(-1)}><ChevronLeft/></button>
      <input className="field max-w-48 text-sm" type="date" aria-label="Jump to date" value={date} onChange={e => e.target.value && setDate(e.target.value)}/>
      <button className="icon-button" aria-label="Next" onClick={() => offset(1)}><ChevronRight/></button>
    </div>
    </div>
    <div className={view === 'Month' ? 'grid items-start gap-4 min-[900px]:grid-cols-2' :
      view === 'Week' ? 'grid items-start gap-4 md:grid-cols-2 min-[1450px]:grid-cols-3' : 'mx-auto max-w-3xl'}>
    {view === 'Month' && <ScheduleCalendar date={date} days={days} rows={rows} select={setDate} today={today}/>}
    {(view === 'Month' ? [date] : days).map(d => {
      const items = rows.filter(r => r.date === d);
      const rest = new Date(d + 'T00:00:00Z').getUTCDay() === plan.restDay;
      const live = rows.find(r => r.live && r.original === d && r.date !== d);
      const missed = d >= plan.startsOn && d < today && !rest ? SUBJECTS.filter(s =>
        !items.some(r => r.subject === s.id) && live?.subject !== s.id &&
        rows.some(r => r.subject === s.id && !r.live && r.date > d)
      ) : [];
      return <Card key={d} title={fmtDate(d) + (rest ? ' · Rest day' : '')}
        className={d === today ? 'border-physics' : ''}
        action={d <= today && <Link aria-label="Open day" to={'/day/' + d}><CalendarDays size={18}/></Link>}>
        {!items.length && !live && !missed.length && <p className="text-sm text-ink-2">
          {d < today ? 'No lectures logged' : 'Open for rest or revision'}
        </p>}
        <div className="divide-y divide-line">{items.map(r => <div key={r.id} className="py-3 first:pt-0 last:pb-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <SubjectLabel id={r.subject} className="text-xs"/>
            {r.live && <Badge icon={Radio} tone="warn">{d === r.original ? 'Live' : 'Recording'} · Lesson {r.live.providerLesson}</Badge>}
            {r.done && <Badge tone="good">Watched</Badge>}
          </div>
          <Link className="mt-1 block text-sm font-medium hover:text-accent" to={'/chapter/' + r.chapterId}>{r.name} · L{r.no}</Link>
          {r.live && <a href={r.live.url} target="_blank" rel="noreferrer" className="text-sm text-physics underline">{r.live.title} ↗</a>}
        </div>)}</div>
        {live && <p className="mt-2 text-xs text-ink-2">
          <a className="underline" href={live.live.url} target="_blank" rel="noreferrer">Live · Lesson {live.live.providerLesson}</a>
          {' · '}{live.done ? (live.doneOn ? 'Watched ' + fmtDate(live.doneOn) : 'Watched earlier')
            : live.needsConfirmation ? 'Previously watched' : 'Missed · Recording ' + fmtDate(live.date)}
        </p>}
        {missed.length > 0 && <p className="mt-2 text-xs text-ink-2">Missed · {missed.map(s => s.label).join(', ')}</p>}
      </Card>;
    })}
    </div>
  </div>;
}
