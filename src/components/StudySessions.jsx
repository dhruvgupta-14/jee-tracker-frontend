import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { Pencil, Play, Plus, Square } from 'lucide-react';
import { SUBJECTS, SESSION_TYPES as types } from '../lib/constants.js';
import { clockTime, duration, elapsedTime, fmtDate } from '../lib/dates.js';
import { changeActiveSession, saveSession, useApiMutation, useSettings } from '../lib/queries.js';
import { Button, Card, ErrorBox, SubjectLabel } from './ui.jsx';

const blank = { start: '', end: '', subject: '', topic: '', type: 'lecture' };

function SessionClock({ day, today, finish }) {
  const active = day.activeSession;
  const [now, setNow] = useState(clockTime);
  const [chosen, setChosen] = useState(null);
  const [discard, setDiscard] = useState(false);
  const change = useApiMutation(changeActiveSession);
  useEffect(() => {
    if (!today) return;
    const tick = setInterval(() => setNow(clockTime()), 1000);
    return () => clearInterval(tick);
  }, [today]);
  const current = now.slice(0, 5);
  const start = chosen ?? current;
  const lastEnd = day.sessions?.at(-1)?.end;
  const problem = start > current ? 'Start time must be today, up to now.'
    : start && start < lastEnd ? 'Your last session ends at ' + lastEnd + '.' : '';

  return <div className="space-y-2 text-sm">
    {!active ? <form className="flex flex-wrap items-end justify-between gap-2" onSubmit={e => {
      e.preventDefault();
      if (start && !problem && !change.isPending) change.mutate({ date: day.date, start });
    }}>
      <label className="min-w-0 text-xs text-ink-2">Start time
        <input type="time" className="field mt-1" required value={start} max={current} disabled={change.isPending}
          onChange={e => { setChosen(e.target.value); change.reset(); }}/>
      </label>
      <Button type="submit" disabled={!start || !!problem} loading={change.isPending}>
        <Play size={15}/> Start session
      </Button>
      {problem && <p role="alert" className="w-full text-warn">{problem}</p>}
    </form> : discard ? <div className="flex flex-wrap items-center gap-2">
      <span className="mr-auto">Discard the {active.start} start?</span>
      <Button size="sm" variant="ghost" disabled={change.isPending} onClick={() => setDiscard(false)}>Keep</Button>
      <Button size="sm" variant="danger" loading={change.isPending}
        onClick={() => change.mutate({ date: day.date, id: active.id })}>Discard</Button>
    </div> : <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-accent/5 p-3">
      <div>
        <p className="text-xs text-ink-2">Started at {active.start}</p>
        {today && <p role="timer" className="mt-1 text-xl font-semibold tabular text-accent">
          {elapsedTime(active.start, now, active.startSecond)}
        </p>}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button className="py-2 text-xs text-ink-2" onClick={() => setDiscard(true)}>Discard</button>
        <Button size="sm" onClick={() => finish({ ...blank, activeId: active.id, start: active.start,
          end: today ? clockTime().slice(0,5) : '' })}><Square size={14}/> Finish</Button>
      </div>
    </div>}
    {change.error && <ErrorBox error={change.error}/>}
  </div>;
}

function SessionEditor({ initial, day, close }) {
  const editor = useRef(null);
  useEffect(() => {
    editor.current.scrollIntoView({ block: 'center' });
  }, []);
  const [form, setForm] = useState(initial);
  const [deleting, setDeleting] = useState(false);
  const save = useApiMutation(saveSession, { onSuccess: close });
  const field = name => ({
    required: true, className: 'field mt-1', value: form[name],
    onChange: e => {
      setForm({ ...form, [name]: e.target.value });
      save.reset();
    },
  });
  const { id, activeId, start, end, subject, topic, type } = form;
  const invalid = start && end && end <= start;
  const overlap = start && end && day.sessions.some(s => s.id !== id && start < s.end && end > s.start);
  const problem = activeId && activeId !== day.activeSession?.id ? 'This session is no longer running.'
    : invalid ? 'End time must be after start time.' : overlap ? 'This overlaps another session.'
    : !activeId && end > day.activeSession?.start ? 'This overlaps the running session.' : '';

  function submit(e) {
    e.preventDefault();
    if (save.isPending || problem || !topic.trim()) return;
    save.mutate({ date: day.date, id, activeId, start, end, subject, topic, type });
  }

  return <form ref={editor} onSubmit={submit} className="mb-2 scroll-mb-24 space-y-3 border-t border-line pt-4 text-sm">
    <fieldset disabled={save.isPending || deleting} className="grid min-w-0 grid-cols-2 gap-3">
      <label>Start time<input type="time" {...field('start')}/></label>
      <label>End time<input type="time" {...field('end')}/></label>
      <label>Subject
        <select aria-label="Subject" {...field('subject')}>
          <option value="" disabled>Choose…</option>
          {SUBJECTS.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
        </select>
      </label>
      <label>Type
        <select aria-label="Type" {...field('type')}>
          {Object.entries(types).map(([key,label]) => <option key={key} value={key}>{label}</option>)}
        </select>
      </label>
      <label className="col-span-2">Topic
        <input {...field('topic')} maxLength={160} placeholder="What did you study?"/>
      </label>
    </fieldset>
    {problem && <p role="alert" className="text-warn">{problem}</p>}
    {save.error && <ErrorBox error={save.error}/>}
    {deleting ? <div className="flex flex-wrap items-center gap-2">
      <span className="mr-auto">Delete this session?</span>
      <Button type="button" variant="ghost" disabled={save.isPending} onClick={() => setDeleting(false)}>Keep</Button>
      <Button type="button" variant="danger" loading={save.isPending}
        onClick={() => save.mutate({ date: day.date, id, remove: true })}>Delete</Button>
    </div> : <div className="flex flex-wrap items-center justify-end gap-2">
      {id && <button type="button" className="mr-auto text-red-300" disabled={save.isPending}
        onClick={() => setDeleting(true)}>Delete</button>}
      <Button type="button" variant="ghost" onClick={close} disabled={save.isPending}>Cancel</Button>
      <Button type="submit" disabled={Boolean(problem) || !topic.trim()} loading={save.isPending}>
        {id ? 'Save changes' : 'Save session'}
      </Button>
    </div>}
  </form>;
}

export default function StudySessions({ day, today }) {
  const { data: settings } = useSettings();
  const rest = new Date(day.date + 'T00:00:00Z').getUTCDay() === settings?.restDay;
  const target = today && !rest ? settings?.targetMinutes : 0;
  const [editing, setEditing] = useState(null);
  const sessions = day.sessions || [];
  return <Card title="Study sessions"
    subtitle={<span aria-live="polite" className="tabular text-accent sm:text-sm">
      {duration(day.minutes || 0)}{target > 0
        ? <span className="whitespace-nowrap text-ink-2"> / <span className="sr-only">Goal </span>{duration(target)}</span>
        : ' studied'}
    </span>}
    action={!editing && <Button className="shrink-0" variant="ghost" size="sm" onClick={() => setEditing(blank)}>
      <Plus size={16}/> Add session
    </Button>}>
    {day.legacyMinutes > 0 && <p className="mb-3 text-xs text-ink-2">
      Earlier entries total {duration(day.legacyMinutes)}. When sessions are logged, only session times count for this day.
    </p>}
    {day.unfinishedDate && <Link className="mb-3 block text-sm text-accent" to={'/day/' + day.unfinishedDate}>
      Finish session from {fmtDate(day.unfinishedDate)} →
    </Link>}
    {!editing && (today || day.activeSession) && <SessionClock key={day.activeSession?.id || 'new'}
      day={day} today={today} finish={setEditing}/>}
    {editing && <SessionEditor initial={editing} day={{...day, sessions}} close={() => setEditing(null)}/>}
    {!today && !day.activeSession && !editing && !sessions.length && !day.legacyMinutes &&
      <p className="text-sm text-ink-2">No sessions logged yet.</p>}
    <ul className="divide-y divide-line">
      {sessions.map(s => <li key={s.id} className="flex items-center gap-3 py-3 last:pb-0">
        <div className="min-w-0 flex-1 text-sm">
          <p className="wrap-anywhere font-medium">{s.topic}</p>
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-2">
            <SubjectLabel id={s.subject}/><span>· {types[s.type]}</span>
            <span className="tabular">{s.start}–{s.end}</span>
          </div>
        </div>
        <span className="tabular text-sm font-semibold">{duration(s.minutes)}</span>
        {!editing && <button className="icon-button -mr-2" aria-label={'Edit ' + s.topic + ' at ' + s.start}
          onClick={() => setEditing(s)}><Pencil size={16}/></button>}
      </li>)}
    </ul>
  </Card>;
}
