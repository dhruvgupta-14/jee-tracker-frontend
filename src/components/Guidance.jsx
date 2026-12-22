import { useState } from 'react';
import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../lib/auth.jsx';
import { api } from '../lib/api.js';
import { useApiMutation, useSchedule, useTasks, useDays } from '../lib/queries.js';
import { todayStr, fmtDate, addDays, mondayIndex, timeAgo } from '../lib/dates.js';
import { Button, Card, ErrorBox, Loading } from './ui.jsx';

const fields = { wins: 'What went well?', obstacles: 'What got in the way?', priorities: 'Next week’s priorities', message: 'Message for the student' };
const useReviews = () => useQuery({ queryKey: ['reviews'], queryFn: () => api('/reviews').then(r => r.reviews) });

function ReviewForm({ week, review }) {
  const save = useApiMutation(body => api('/reviews/' + week, { method: 'PUT', body }));
  return <form className="space-y-3 text-sm" onSubmit={e => {
    e.preventDefault();
    save.mutate(Object.fromEntries(new FormData(e.target)));
  }}>
    {Object.entries(fields).map(([key, label]) => <label key={key} className="block">{label}
      <textarea name={key} rows={2} className="field mt-1" required={key === 'message'} maxLength={2000}
        defaultValue={review?.[key] || ''} onChange={() => save.isSuccess && save.reset()}/>
    </label>)}
    <Button loading={save.isPending}>{review ? 'Update review' : 'Share review'}</Button>
    {save.isSuccess && <p className="text-good-text">Shared with the student</p>}
    {save.error && <ErrorBox error={save.error}/>}
  </form>;
}

function WeekStats({ week }) {
  const { data, error } = useDays(week, addDays(week,6));
  if (error) return <ErrorBox error={error}/>;
  if (!data) return <Loading/>;
  const sum = k => data.reduce((n,d) => n + (d[k] || 0),0);
  return <p className="mb-3 text-sm text-ink-2">
    {sum('lectures')} lectures · {sum('practiceDone')} practice · {sum('minutes')} min logged · {sum('correct')}/{sum('attempted')} correct
  </p>;
}

export function WeeklyReview() {
  const { isMentor } = useAuth();
  const today = todayStr();
  const current = addDays(today, -mondayIndex(today));
  const [week,setWeek] = useState(current);
  const { data, error } = useReviews();
  const review = data?.find(r => r.week === week);
  const changes = useQuery({ queryKey: ['changes'], queryFn: () => api('/changes') });
  if (error) return <ErrorBox error={error}/>;
  if (!data) return <Loading/>;
  return <div className="grid items-start gap-4 min-[900px]:grid-cols-2">
    <Card title="Weekly review" subtitle={fmtDate(week) + ' – ' + fmtDate(addDays(week,6))}>
      <div className="mb-3 flex justify-between text-xs">
        <button onClick={() => setWeek(addDays(week,-7))}>← Previous</button>
        <button disabled={week===current} onClick={() => setWeek(current)}>This week</button>
        <button className="disabled:opacity-30" disabled={week===current} onClick={() => setWeek(addDays(week,7))}>Next →</button>
      </div>
      <WeekStats week={week}/>
      {isMentor ? <ReviewForm key={week} week={week} review={review}/> : !review ?
        <p className="text-sm">No review shared this week.</p> :
        Object.entries(fields).map(([k,name]) => review[k] && <div key={k} className="mt-3">
          <p className="text-xs text-ink-2">{name}</p><p className="whitespace-pre-wrap break-words">{review[k]}</p>
        </div>)}
    </Card>
    <Card className="max-h-[75dvh] overflow-y-auto" title="Recent changes" subtitle="Last 50 edits across both accounts">
      {changes.error && <ErrorBox error={changes.error}/>}
      {changes.data?.changes.map(c => <div key={c._id} className="border-b border-line py-2 text-sm">
        <p className="break-words">{c.label || c.path.replace('/api/', '')}</p>
        <span className="text-xs text-ink-2">{c.actor} · {timeAgo(c.createdAt)}</span>
      </div>)}
    </Card>
  </div>;
}

export function Guidance({ compact = false }) {
  const { isMentor } = useAuth();
  const { data: reviews } = useReviews();
  const { data: tasks = [] } = useTasks();
  const { data: plan } = useSchedule();
  const latest = reviews?.[0];
  const pending = tasks.filter(t => !['done','dismissed'].includes(t.status));
  const live = plan?.rows.find(r => r.live && r.original >= todayStr() && !r.done);
  if (compact && !latest) return null;
  return <Card title={isMentor ? 'Mentor review' : 'Weekly guidance'}
    action={<Link to="/review" className="text-sm underline">Weekly review</Link>}>
    {latest && <div className="mb-2 border-l-2 border-maths pl-3">
      <p className="text-xs text-ink-2">{latest.author} · Week of {fmtDate(latest.week)}</p>
      <p className="whitespace-pre-wrap break-words text-sm">{latest.message}</p>
    </div>}
    {!compact && <div className="space-y-3 text-sm">
      <Link className="block text-ink-2" to="/tasks">{pending.length} open tasks · {pending.filter(t=>t.kind === 'Doubt').length} unresolved doubts →</Link>
      {pending.filter(t => t.kind === 'Doubt' || t.priority === 'High').slice(0,4).map(t =>
        <p key={t._id} className="break-words">{t.kind} · {t.title}</p>)}
      {live && <a href={live.live.url} target="_blank" rel="noreferrer" className="block text-physics">
        Next live · {fmtDate(live.original)} · {live.live.title} ↗</a>}
      <div className="flex gap-4">
        <Link className="underline" to="/tasks">{isMentor ? 'Assign work' : 'All tasks'}</Link>
        <Link className="underline" to="/schedule">Plan the week</Link>
      </div>
    </div>}
  </Card>;
}
