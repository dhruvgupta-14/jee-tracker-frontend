import { useEffect, useState } from 'react';
import { Link, Navigate, useParams, useSearchParams } from 'react-router';
import { CalendarDays, ChevronDown, CircleCheck, Circle, FlaskConical, NotebookPen, Orbit, Radio, Sigma } from 'lucide-react';
import { setDayNote, setPractice, useApiMutation, useChapters, useDay, useSchedule } from '../lib/queries.js';
import { PRACTICE_TYPES, SUBJECT, SUBJECTS } from '../lib/constants.js';
import { fmtDate, isDateStr, todayStr } from '../lib/dates.js';
import { Button, Card, ErrorBox, Loading, NoteEditor, NumberInput, SubjectLabel } from '../components/ui.jsx';
import Comments from '../components/Comments.jsx';
import StudySessions from '../components/StudySessions.jsx';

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
  return <div className="mx-auto max-w-3xl space-y-4">
    <header className="flex items-center justify-between gap-3">
      <h1>{requested ? 'Study log' : 'Today'}</h1>
      <Link to="/analytics/history" className="inline-flex items-center gap-2 py-2 text-sm text-ink-2 hover:text-accent">
        <CalendarDays size={16}/>{fmtDate(date, {weekday:'short', day:'numeric', month:'short', year:'numeric'})}
      </Link>
    </header>
    <LectureList schedule={schedule} date={date} today={date === today}/>
    {day.error && <ErrorBox error={day.error} onRetry={day.refetch}/>}
    {day.isLoading && <Loading/>}
    {day.data && <StudySessions key={date} day={day.data}/>}
    {requested && day.data && <HistoryDetails key={'history-'+date} day={day.data}/>}
  </div>;
}

// Dated history links keep older practice assignments and day notes accessible.
function HistoryDetails({ day }) {
  const [params] = useSearchParams();
  const slot = Number(params.get('practice'));
  const { data: chapters, error, refetch } = useChapters();
  const note = useApiMutation(setDayNote);
  return <details open={Boolean(slot || params.has('comments'))}>
    <summary className="py-2 text-sm text-ink-2">Practice records, notes and comments</summary>
    <div className="space-y-4">
      {error && <ErrorBox error={error} onRetry={refetch}/>}
      {chapters && <Card title="Practice records">
        <div className="divide-y divide-line">
          {day.practice.filter(p => !slot || p.slot === slot).map(p =>
            <PracticeSlot key={p.slot} p={p} date={day.date} chapters={chapters}/>)}
        </div>
      </Card>}
      <Card title="Day note">
        {note.error && <ErrorBox error={note.error}/>}
        <NoteEditor value={day.dayNote} saving={note.isPending} placeholder="Add a note…"
          onSave={dayNote => note.mutate({date:day.date, dayNote})}/>
      </Card>
      <Comments targetType="day" targetId={day.date}/>
    </div>
  </details>;
}

function SessionRow({ subject, title, description, done, meta, children }) {
  const color = SUBJECT[subject]?.color || 'var(--color-ink-2)';
  const Icon = { maths: Sigma, physics: Orbit, chemistry: FlaskConical }[subject] || NotebookPen;
  return <details className="session">
    <summary className="flex items-center gap-3 py-3.5">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl" style={{ color, backgroundColor: 'color-mix(in srgb, ' + color + ' 13%, transparent)' }}>
        <Icon size={20}/>
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-x-2 text-sm font-semibold">
          {title}
        </span>
        <span className="mt-0.5 block truncate text-xs text-ink-2 sm:text-sm" title={description}>{description}</span>
      </span>
      {done ? <CircleCheck aria-label="Done" size={19} className="shrink-0 text-good-text"/> :
        <span className="tabular text-xs text-ink-2">{meta}</span>}
      <ChevronDown size={16} className="arrow shrink-0 text-ink-2 transition-transform"/>
    </summary>
    {children}
  </details>;
}

const toForm = (p) => ({
  done: p.done,
  subject: p.subject,
  chapterId: p.chapterId,
  type: p.type,
  attempted: p.attempted || '',
  correct: p.correct || '',
  note: p.note,
});

function PracticeSlot({ p, date, chapters }) {
  const [form, setForm] = useState(() => toForm(p));
  const key = JSON.stringify(toForm(p));
  useEffect(() => setForm(toForm(p)), [key]); // eslint-disable-line react-hooks/exhaustive-deps
  const dirty = JSON.stringify(form) !== key;
  const save = useApiMutation(setPractice);
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));

  const send = (f) =>
    save.mutate({
      date,
      slot: p.slot,
      done: f.done,
      subject: f.subject,
      chapterId: f.chapterId,
      type: f.type,
      attempted: Number(f.attempted) || 0,
      correct: Math.min(Number(f.correct) || 0, Number(f.attempted) || 0),
      note: f.note,
    });

  const subjectChapters = chapters.filter((c) => c.subject === form.subject).sort((a, b) => a.order - b.order);
  const typeLabel = PRACTICE_TYPES.find(t => t.id === form.type)?.label;
  const chapter = subjectChapters.find(c => c.id === form.chapterId);
  const summary = [typeLabel, chapter?.name, p.minutes ? p.minutes + ' min' : null].filter(Boolean).join(' · ');

  return (
    <SessionRow subject={form.subject} title={SUBJECT[form.subject]?.label || 'Practice ' + p.slot}
      description={summary} done={p.done && !dirty} meta={dirty ? 'Unsaved' : 'Slot ' + p.slot}>
      <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium">Session {p.slot}</p>
        <button
          type="button"
          disabled={save.isPending}
          onClick={() => {
            const next = { ...form, done: !form.done };
            setForm(next);
            send(next);
          }}
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${
            form.done ? 'border-good/40 text-good-text' : 'border-white/10 text-ink-2'
          }`}
        >
          {form.done ? <CircleCheck size={14} /> : <Circle size={14} />}
          {form.done ? 'Done' : 'Mark done'}
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <select className="field text-sm" aria-label="Practice subject" value={form.subject} onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value, chapterId: '' }))}>
          <option value="">Subject…</option>
          {SUBJECTS.map((s) => (
            <option key={s.id} value={s.id}>
              {s.label}
            </option>
          ))}
        </select>
        <select className="field text-sm" aria-label="Practice material" value={form.type} onChange={(e) => set('type')(e.target.value)}>
          {PRACTICE_TYPES.map((t) => (
            <option key={t.id} value={t.id}>
              {t.label}
            </option>
          ))}
        </select>
      </div>
      <select
        className="field text-sm"
        aria-label="Practice chapter"
        value={form.chapterId}
        disabled={!form.subject}
        onChange={(e) => set('chapterId')(e.target.value)}
      >
        <option value="">{form.subject ? 'Chapter…' : 'Pick a subject first'}</option>
        {subjectChapters.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </select>
      <div className="grid grid-cols-2 gap-2">
        <label className="space-y-1">
          <span className="text-[11px] text-ink-2">Questions</span>
          <NumberInput className="text-sm" value={form.attempted} onChange={set('attempted')} />
        </label>
        <label className="space-y-1">
          <span className="text-[11px] text-ink-2">Correct</span>
          <NumberInput className="text-sm" value={form.correct} onChange={set('correct')} />
        </label>
      </div>
      <textarea
        className="field text-sm"
        rows={2}
        aria-label="Practice notes"
        placeholder="Note (what you practised, doubts…)"
        value={form.note}
        onChange={(e) => set('note')(e.target.value)}
      />
      {dirty && (
        <div className="flex justify-end gap-2">
          <Button variant="ghost" size="sm" onClick={() => setForm(toForm(p))}>
            Cancel
          </Button>
          <Button size="sm" loading={save.isPending} onClick={() => send(form)}>
            Save
          </Button>
        </div>
      )}
      {save.error && <p className="text-xs text-[#f07a7b]">{save.error.message}</p>}
      </div>
    </SessionRow>
  );
}
