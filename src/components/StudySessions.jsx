import { useEffect, useRef, useState } from 'react';
import { Pencil, Plus } from 'lucide-react';
import { SUBJECTS, SESSION_TYPES as types } from '../lib/constants.js';
import { duration } from '../lib/dates.js';
import { saveSession, useApiMutation, useSettings } from '../lib/queries.js';
import { Button, Card, ErrorBox, SubjectLabel } from './ui.jsx';

const blank = { start: '', end: '', subject: '', topic: '', type: 'lecture' };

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
  const { id, start, end, subject, topic, type } = form;
  const invalid = start && end && end <= start;
  const overlap = start && end && day.sessions.some(s => s.id !== id && start < s.end && end > s.start);
  const problem = invalid ? 'End time must be after start time.' : overlap ? 'This overlaps another session.' : '';

  function submit(e) {
    e.preventDefault();
    if (save.isPending || problem || !topic.trim()) return;
    save.mutate({ date: day.date, id, start, end, subject, topic, type });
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
    action={!editing && <Button className="shrink-0" size="sm" onClick={() => setEditing(blank)}>
      <Plus size={16}/> Add session
    </Button>}>
    {day.legacyMinutes > 0 && <p className="mb-3 text-xs text-ink-2">
      Earlier entries total {duration(day.legacyMinutes)}. When sessions are logged, only session times count for this day.
    </p>}
    {editing && <SessionEditor initial={editing} day={{...day, sessions}} close={() => setEditing(null)}/>}
    {!editing && !sessions.length && !day.legacyMinutes && <p className="text-sm text-ink-2">No sessions logged yet.</p>}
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
