import { SUBJECTS } from '../lib/constants.js';
import { Link, useSearchParams } from 'react-router';
import { CalendarDays, ChevronLeft, ChevronRight, CircleCheck, Radio } from 'lucide-react';
import { useApiMutation, useSchedule, useChapters } from '../lib/queries.js';
import { api } from '../lib/api.js';
import { isDateStr, fmtDate, fmtLongDate, addDays, mondayIndex } from '../lib/dates.js';
import { Card, ErrorBox, Button, Loading, SubjectLabel } from '../components/ui.jsx';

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

function DayPlan({ date, plan, selected }) {
  const { rows, today } = plan;
  const items = rows.filter(r => r.date === date);
  const rest = new Date(date + 'T00:00:00Z').getUTCDay() === plan.restDay;
  const live = rows.find(r => r.live && r.original === date && r.date !== date);
  const missed = date >= plan.startsOn && date < today && !rest ? SUBJECTS.filter(s =>
    !items.some(r => r.subject === s.id) && live?.subject !== s.id &&
    rows.some(r => r.subject === s.id && !r.live && r.date > date)
  ) : [];
  const title = (date === today ? 'Today · ' : '') + fmtDate(date) + (rest ? ' · Rest day' : '');
  return <section data-date={date} className={'rounded-xl border px-3 py-2 sm:px-4 ' +
    (selected ? 'border-accent/50 bg-accent/5' : 'border-line bg-surface')}>
    <h2 className="mb-1 text-sm font-semibold">
      {date > today ? title : <Link className="inline-flex items-center gap-2 py-1 hover:text-accent"
        to={date === today ? '/today' : '/day/' + date}>{title}<CalendarDays size={14} className="text-ink-2"/></Link>}
    </h2>
    {items.map(r => <div key={r.id} className="flex items-center gap-2 text-sm">
      <Link className="flex min-w-0 flex-1 items-center gap-2 py-2 hover:text-accent"
        to={'/chapter/' + r.chapterId + '?lecture=' + r.no}>
        <SubjectLabel id={r.subject} short className="w-14 shrink-0 text-xs text-ink-2"/>
        <span className="min-w-0 truncate" title={r.name}>{r.name}</span>
        <span className="shrink-0 text-xs tabular">L{r.no}</span>
      </Link>
      {r.done && <CircleCheck className="shrink-0 text-good-text" size={16} aria-label="Watched"/>}
      {r.live && <a href={r.live.url} target="_blank" rel="noreferrer" title={r.live.title}
        aria-label={(r.original === date ? 'Live' : 'Recording') + ' · Lesson ' + r.live.providerLesson + ' · ' + r.live.title}
        className="inline-flex shrink-0 items-center gap-1 py-2 text-xs font-medium text-chemistry">
        {r.original === date ? <><Radio size={13}/>Live</> : 'Recording'} {r.live.providerLesson} ↗
      </a>}
    </div>)}
    {live && <p className="py-1 text-xs text-ink-2">
      <a className="underline" href={live.live.url} target="_blank" rel="noreferrer">Live · Lesson {live.live.providerLesson}</a>
      {' · '}{live.done ? (live.doneOn ? 'Watched ' + fmtDate(live.doneOn) : 'Watched earlier')
        : live.needsConfirmation ? 'Previously watched' : 'Missed · Recording ' + fmtDate(live.date)}
    </p>}
    {missed.length > 0 && <p className="py-1 text-xs text-ink-2">Missed · {missed.map(s => s.label).join(', ')}</p>}
    {!items.length && !live && !missed.length && <p className="py-1 text-sm text-ink-2">
      {date < today ? 'No lectures logged' : 'Open for rest or revision'}
    </p>}
  </section>;
}

export default function Schedule() {
  const { data: plan, error, refetch } = useSchedule({ watch:true });
  const [params, setParams] = useSearchParams();
  if (error && !plan) return <ErrorBox error={error} onRetry={refetch}/>;
  if (!plan) return <Loading/>;
  const requested = params.get('date');
  const date = isDateStr(requested) ? requested : plan.today;
  const start = addDays(date,-mondayIndex(date));
  const pending = plan.rows.find(r => r.needsConfirmation);
  function jump(next) {
    if (isDateStr(next)) setParams(next === plan.today ? {} : {date:next},{replace:true});
  }
  return <div className="mx-auto max-w-5xl space-y-3">
    <header className="flex items-center justify-between gap-2">
      <h1>Schedule</h1>
      <button className="text-sm text-accent" onClick={() => jump(plan.today)}>This week</button>
    </header>
    <div className="flex items-center justify-between gap-1 rounded-xl border border-line bg-surface p-1">
      <button className="icon-button" aria-label="Previous week" onClick={() => jump(addDays(date,-7))}><ChevronLeft size={19}/></button>
      <label className="relative flex min-w-0 items-center justify-center gap-2 py-2 text-center text-xs font-medium focus-within:underline sm:text-sm">
        <CalendarDays size={16}/>{fmtDate(start,{day:'numeric',month:'short'})} – {fmtLongDate(addDays(start,6))}
        <input type="date" aria-label="Jump to date" value={date} onChange={e => jump(e.target.value)}
          onClick={e => e.currentTarget.showPicker?.()} className="absolute inset-0 h-full w-full cursor-pointer opacity-0"/>
      </label>
      <button className="icon-button" aria-label="Next week" onClick={() => jump(addDays(date,7))}><ChevronRight size={19}/></button>
    </div>
    {error && <ErrorBox error={error} onRetry={refetch}/>}
    <div className="grid gap-3 md:grid-cols-2">
      {Array.from({length:7},(_,i) => {
        const day = addDays(start,i);
        return <DayPlan key={day} date={day} plan={plan} selected={date === day}/>;
      })}
    </div>
    {pending && <Reconcile row={pending}/>}
  </div>;
}
