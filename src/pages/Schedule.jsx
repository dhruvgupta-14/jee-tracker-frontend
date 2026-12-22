import { useState } from 'react';
import { Link } from 'react-router';
import { CalendarDays, ChevronLeft, ChevronRight, Radio } from 'lucide-react';
import { useApiMutation, useSchedule, useChapters } from '../lib/queries.js';
import { api } from '../lib/api.js';
import { todayStr, fmtDate, addDays, mondayIndex } from '../lib/dates.js';
import { Badge, Card, ErrorBox, Button, Loading, Segmented, SubjectLabel } from '../components/ui.jsx';

function Move({ row, plan, close }) {
  const [date, setDate] = useState(addDays(row.date >= todayStr() ? row.date : todayStr(), 1));
  const [mode, setMode] = useState('move');
  const save = useApiMutation(preview => api('/schedule', { method: 'PUT', body: {
    id: row.id, date, mode, version: plan.version, preview,
  }}), { onSuccess: (_, preview) => { if (!preview) close(); } });
  return <div className="mt-2 space-y-2 rounded-xl bg-page p-3 text-sm">
    <select aria-label="Change plan" className="field" value={mode} disabled={save.isPending}
      onChange={e => { save.reset(); setMode(e.target.value); }}>
      <option value="move">{row.live ? 'Plan a recording' : 'Move and shift following lectures'}</option>
      {!row.live && row.date >= todayStr() && <option value="swap">Swap recordings</option>}
      <option value="skip">Leave unscheduled</option>
    </select>
    {mode !== 'skip' && <input type="date" aria-label="New date" min={todayStr()} className="field"
      value={date} disabled={save.isPending} onChange={e => { save.reset(); setDate(e.target.value); }}/>}
    {save.data && <div className="max-h-44 overflow-y-auto">
      {save.data.changes.map(c => {
        const old = plan.rows.find(r => r.id === c.id);
        return <p key={c.id}>{old.name} L{old.no} · {fmtDate(old.date) || 'Open'} → {fmtDate(c.date) || 'Open'}</p>;
      })}
    </div>}
    {save.error && <ErrorBox error={save.error}/>}
    <Button size="sm" loading={save.isPending} onClick={() => save.mutate(!save.data)}>{save.data ? 'Apply changes' : 'Preview'}</Button>
    <Button size="sm" variant="ghost" onClick={close}>Cancel</Button>
  </div>;
}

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

export default function Schedule() {
  const today = todayStr();
  const [date, setDate] = useState(today);
  const [view, setView] = useState('Week');
  const [edit, setEdit] = useState('');
  const { data: plan, error, refetch } = useSchedule();
  if (error) return <ErrorBox error={error} onRetry={refetch}/>;
  if (!plan) return <Loading/>;
  const rows = plan.rows;
  const pending = rows.find(r => r.live?.reportedWatched && !r.done);
  const start = view === 'Month' ? date.slice(0, 7) + '-01' : view === 'Week' ? addDays(date, -mondayIndex(date)) : date;
  const count = view === 'Month' ? new Date(Date.UTC(+date.slice(0,4), +date.slice(5,7), 0)).getUTCDate() : view === 'Week' ? 7 : 1;
  const days = view === 'Open' ? [''] : Array.from({ length: count }, (_, i) => addDays(start, i));
  const offset = dir => setDate(addDays(start, dir > 0 ? count : -1));
  return <div className="space-y-4">
    <div className="flex items-center justify-between">
      <h1 className="text-xl font-semibold">Ideal schedule</h1>
      <button className="text-sm underline" onClick={() => { setDate(today); setView('Day'); }}>Today</button>
    </div>
    <p className="text-sm text-ink-2">Choose your own order. Moving a recording keeps upcoming live dates fixed.</p>
    {pending && <Reconcile row={pending}/>}
    <Segmented options={['Day','Week','Month','Open'].map(id => ({ id, label: id }))} value={view} onChange={setView}/>
    {view !== 'Open' && <div className="flex items-center justify-between">
      <button aria-label="Previous" onClick={() => offset(-1)}><ChevronLeft/></button>
      <input className="field max-w-48 text-sm" type="date" aria-label="Jump to date" value={date} onChange={e => e.target.value && setDate(e.target.value)}/>
      <button aria-label="Next" onClick={() => offset(1)}><ChevronRight/></button>
    </div>}
    {days.map(d => {
      const items = rows.filter(r => r.date === d || (d && r.live && r.original === d));
      const rest = d && new Date(d + 'T00:00:00Z').getUTCDay() === plan.restDay;
      return <Card key={d} title={d ? fmtDate(d) + (rest ? ' · Rest day' : '') : 'Unscheduled'}
        className={d === today ? 'border-physics' : ''}
        action={d && d <= today && <Link aria-label="Open day" to={'/day/' + d}><CalendarDays size={18}/></Link>}>
        {!items.length && <p className="text-sm text-ink-2">{d ? 'Open for rest or revision' : 'No unscheduled lectures'}</p>}
        <div className="divide-y divide-line">{items.map(r => <div key={r.id} className="py-3 first:pt-0 last:pb-0">
          <div className="flex items-center justify-between gap-2">
            <SubjectLabel id={r.subject} className="text-xs"/>
            {r.live && <Badge icon={Radio} tone="warn">{d === r.original ? 'Live' : 'Recording'} · Lesson {r.live.providerLesson}</Badge>}
            {r.done ? <Badge tone="good">Watched {fmtDate(r.doneOn)}</Badge> :
              (!r.live || r.original < today) && <button className="text-xs underline" onClick={() => setEdit(d + r.id)}>Adjust</button>}
          </div>
          <Link className="mt-1 block text-sm font-medium" to={'/chapter/' + r.chapterId}>{r.name} · L{r.no}</Link>
          {r.live && <a href={r.live.url} target="_blank" rel="noreferrer" className="text-sm text-physics underline">{r.live.title} ↗</a>}
          {r.original !== r.date && <p className="text-xs text-ink-2">Originally {fmtDate(r.original)} · {fmtDate(r.date) || 'Unscheduled'}</p>}
          {edit === d + r.id && <Move key={plan.version} row={r} plan={plan} close={() => setEdit('')}/>}
        </div>)}</div>
      </Card>;
    })}
  </div>;
}
