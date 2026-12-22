import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router';
import { BookOpen, CalendarDays, Check, ChevronDown, ChevronLeft, ChevronRight, CircleCheck,
  Circle, Clock3, FlaskConical, NotebookPen, Orbit, Radio, Sigma, Undo2 } from 'lucide-react';
import { useAuth } from '../lib/auth.jsx';
import {
  setDayNote,
  setLecture,
  setPractice,
  useApiMutation,
  useChapters,
  useDay, useSchedule,
} from '../lib/queries.js';
import { PRACTICE_TYPES, SUBJECT, SUBJECTS } from '../lib/constants.js';
import { addDays, fmtDate, fmtTime, isDateStr, todayStr } from '../lib/dates.js';
import { Button, Card, ErrorBox, Loading, NoteEditor, NumberInput } from '../components/ui.jsx';
import FocusTimer, { finishTimer } from '../components/FocusTimer.jsx';
import { Guidance } from '../components/Guidance.jsx';
import Tasks from '../components/Tasks.jsx';
import Comments from '../components/Comments.jsx';

function SessionRow({ subject, title, description, done, meta, live, children }) {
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
          {live && <span className="flex items-center gap-1 text-xs font-medium text-chemistry"><Radio size={13}/> Live</span>}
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

function SessionProgress({ day, completed, target, date }) {
  const ratio = target ? completed / target : 0;
  const minutes = day.lectureMinutes + day.practiceMinutes;
  const stats = [
    [BookOpen, 'Lectures', day.lectures.length, day.targets.lecturesPerSubject * SUBJECTS.length],
    [NotebookPen, 'Practice', day.practice.filter(p => p.done).length, day.targets.practiceSessions],
    [Clock3, 'Focus time', minutes >= 60 ? Math.floor(minutes / 60) + 'h ' + minutes % 60 + 'm' : minutes + 'm'],
  ];
  return <section className="study-summary flex flex-wrap items-center gap-4 px-4 py-5 sm:gap-6 sm:px-6">
    <div className="relative grid size-[74px] shrink-0 place-items-center sm:size-24">
      <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90" aria-hidden="true">
        <circle cx="50" cy="50" r="44" fill="none" stroke="#ffffff20" strokeWidth="8"/>
        <circle cx="50" cy="50" r="44" fill="none" stroke="var(--color-accent)" strokeWidth="8"
          strokeLinecap="round" pathLength="100" strokeDasharray={ratio * 100 + ' 100'} />
      </svg>
      <strong className="text-lg tracking-tight sm:text-2xl">{Math.round(ratio * 100)}%</strong>
    </div>
    <div className="min-w-0 flex-1">
      <p className="eyebrow text-accent">Daily progress</p>
      <h2 className="mt-1 text-lg font-semibold sm:text-xl">{completed} of {target} sessions</h2>
      <Link to={'/schedule?date=' + date} className="mt-1 inline-flex items-center gap-1 text-sm text-ink-2 hover:text-accent">
        View schedule <ChevronRight size={14}/>
      </Link>
    </div>
    <dl className="grid w-full grid-cols-3 gap-2 border-t border-white/10 pt-4 sm:w-auto sm:gap-5 sm:border-0 sm:pt-0 xl:gap-10">
      {stats.map(([Icon, label, value, max]) =>
        <div key={label}>
          <dt className="flex items-center gap-1.5 text-xs text-ink-2"><Icon size={14}/>{label}</dt>
          <dd className="mt-1 text-lg font-semibold tabular sm:text-xl">{value}
            {max != null && <span className="text-sm font-medium text-ink-2"> / {max}</span>}
          </dd>
        </div>)}
    </dl>
  </section>;
}

function nextLectureNo(ch) {
  if (!ch) return null;
  const done = new Set(ch.doneNos);
  for (let i = 1; i <= ch.totalLectures; i++) if (!done.has(i)) return i;
  return null;
}

/** The chapter he's most likely on: unfinished with the latest lecture, else the first unfinished. */
function currentChapter(chs) {
  const unfinished = chs.filter((c) => c.lecturesDone < c.totalLectures);
  let best = null;
  for (const c of unfinished) {
    if (c.lastLectureAt && (!best || c.lastLectureAt > best.lastLectureAt)) best = c;
  }
  return best || unfinished.find((c) => c.ongoing) || unfinished[0] || null;
}

function LectureTime({ l, date }) {
  const [value, setValue] = useState(l.minutes ?? '');
  const save = useApiMutation(setLecture);
  return <div className="mt-1 flex items-center gap-2 text-xs">
    <NumberInput className="max-w-20" aria-label="Recorded lecture minutes" value={value} max={1440} onChange={setValue}/> min
    {value !== (l.minutes ?? '') && <Button size="sm" loading={save.isPending}
      onClick={() => save.mutate({ chapterId: l.chapterId, no: l.lectureNo, date, minutes: value === '' ? null : value })}>Save</Button>}
    {save.error && <ErrorBox error={save.error}/>}
  </div>;
}

function LectureSlot({ subject, date, day, chapters, canEdit, suggestion }) {
  const { user } = useAuth();
  const subj = SUBJECT[subject];
  const logged = day.lectures.filter((l) => l.subject === subject);
  const target = day.targets.lecturesPerSubject;
  const chs = useMemo(() => chapters.filter((c) => c.subject === subject).sort((a, b) => a.order - b.order), [chapters, subject]);
  const fallback = chs.find(c => c.id === suggestion?.chapterId && !suggestion.done) || currentChapter(chs);
  const [chId, setChId] = useState('');
  const selected = chs.find((c) => c.id === chId && c.lecturesDone < c.totalLectures) || fallback;
  const nextNo = selected && selected.id === suggestion?.chapterId && !suggestion.done ? suggestion.no : nextLectureNo(selected);
  const [minutes, setMinutes] = useState('');
  const mark = useApiMutation(setLecture, { onSuccess: () => setMinutes('') });

  const latest = logged.at(-1);
  const description = latest
    ? 'L' + latest.lectureNo + ' · ' + latest.chapterName
    : selected ? 'L' + nextNo + ' · ' + selected.name : 'All lectures watched';
  return (
    <SessionRow subject={subject} title={subj.label} description={description}
      done={target > 0 && logged.length >= target} meta={logged.length + '/' + target}
      live={suggestion?.live && suggestion.date === suggestion.original && !suggestion.done}>
      {suggestion && <div className="mb-3 text-sm">
        <p className="text-ink-2">Suggested · {suggestion.name} L{suggestion.no} {suggestion.done && '✓'}</p>
        {suggestion.live && <a className="text-physics underline" href={suggestion.live.url} target="_blank" rel="noreferrer">
          Unacademy {suggestion.live.providerLesson} · {suggestion.live.title} ↗</a>}
      </div>}
      {logged.length > 0 && (
        <ul className="mb-3 space-y-1.5">
          {logged.map((l) => (
            <li key={`${l.chapterId}-${l.lectureNo}`} className="flex items-center justify-between gap-2 rounded-xl bg-page px-3 py-2">
              <div className="min-w-0"><Link to={`/chapter/${l.chapterId}`} className="min-w-0 text-sm">
                <span className="block truncate">{l.chapterName}</span>
                <span className="text-xs text-ink-2">
                  Lecture {l.lectureNo} · {fmtTime(l.at)}
                </span>
              </Link><LectureTime key={l.minutes} l={l} date={date}/></div>
              {canEdit && (
                <button
                  className="flex shrink-0 items-center gap-1 text-xs text-ink-2 hover:text-ink"
                  onClick={() => mark.mutate({ chapterId: l.chapterId, no: l.lectureNo, done: false })}
                  disabled={mark.isPending}
                >
                  <Undo2 size={14} /> Undo
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {logged.length === 0 && !canEdit && <p className="text-sm text-ink-2">No {subj.label} lecture logged.</p>}

      {canEdit &&
        (chs.length && fallback ? (
          <div className="space-y-2">
            <select aria-label={subj.label + ' chapter'} className="field text-sm" value={selected?.id || ''} onChange={(e) => { setChId(e.target.value); setMinutes(''); }}>
              {chs.map((c) => (
                <option key={c.id} value={c.id} disabled={c.lecturesDone >= c.totalLectures}>
                  {c.name} ({c.lecturesDone}/{c.totalLectures}){c.lecturesDone >= c.totalLectures ? ' ✓' : ''}
                </option>
              ))}
            </select>
            <FocusTimer date={date} id={selected.id + '-' + nextNo} label={subj.label + ' L' + nextNo} onApply={setMinutes}/>
            <NumberInput className="text-sm" placeholder="Focused minutes (optional)" aria-label={subj.label + ' focused minutes'} value={minutes} onChange={setMinutes} max={1440}/>
            <Button
              className="w-full"
              disabled={!nextNo}
              loading={mark.isPending}
              onClick={() => {
                const timed = finishTimer(user.id, date, selected.id + '-' + nextNo);
                if (timed !== null) setMinutes(timed);
                mark.mutate({ chapterId: selected.id, no: nextNo, done: true, date, minutes: timed ?? (minutes === '' ? null : minutes) });
              }}
            >
              <Check size={16} /> Mark lecture {nextNo} done
            </Button>
          </div>
        ) : (
          <p className="text-sm text-good-text">All {subj.label} lectures done 🎉</p>
        ))}
      {mark.error && <p className="mt-2 text-xs text-[#f07a7b]">{mark.error.message}</p>}
    </SessionRow>
  );
}

const toForm = (p) => ({
  done: p.done,
  subject: p.subject,
  chapterId: p.chapterId,
  type: p.type,
  minutes: p.minutes || '',
  attempted: p.attempted || '',
  correct: p.correct || '',
  note: p.note,
});

function PracticeSlot({ p, date, chapters }) {
  const { user } = useAuth();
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
      minutes: Number(f.minutes) || 0,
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
            if (next.done) next.minutes = finishTimer(user.id, date, 'practice-' + p.slot) ?? next.minutes;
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
      <FocusTimer date={date} id={'practice-' + p.slot} label={'Practice ' + p.slot} onApply={set('minutes')}/>
      <div className="grid grid-cols-3 gap-2">
        <label className="space-y-1">
          <span className="text-[11px] text-ink-2">Minutes</span>
          <NumberInput className="text-sm" value={form.minutes} onChange={set('minutes')} max={1440} />
        </label>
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

export default function Day() {
  const params = useParams();
  const { canEdit } = useAuth();
  const today = todayStr();
  const date = params.date && isDateStr(params.date) ? params.date : today;
  const day = useDay(date);
  const chapters = useChapters();
  const plan = useSchedule();
  const note = useApiMutation(setDayNote);

  if (date > today) return <Navigate to="/today" replace />;

  const targets = day.data?.targets;
  const target = targets ? SUBJECTS.length * targets.lecturesPerSubject + targets.practiceSessions : 0;
  const completed = !targets ? 0 : SUBJECTS.reduce((sum, s) =>
    sum + Math.min(targets.lecturesPerSubject, day.data.lectures.filter(l => l.subject === s.id).length), 0)
    + Math.min(targets.practiceSessions, day.data.practice.filter(p => p.done).length);

  const prev = addDays(date, -1);
  const next = addDays(date, 1);
  const nextLink = next === today ? '/today' : `/day/${next}`;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1>{date === today ? 'Today' : 'Study log'}</h1>
          <p className="mt-1 text-sm text-ink-2">{fmtDate(date, { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' })}</p>
        </div>
        <div className="flex items-center rounded-xl border border-line bg-surface">
          <Link to={`/day/${prev}`} className="icon-button" aria-label="Previous day"><ChevronLeft size={19}/></Link>
          <Link to={date === today ? '/history' : '/today'} aria-label={date === today ? 'Open history' : 'Go to today'}
            className="grid min-h-10 min-w-9 place-items-center text-xs text-accent">
            {date === today ? <CalendarDays size={17}/> : 'Today'}
          </Link>
          {date < today ?
            <Link to={nextLink} className="icon-button" aria-label="Next day"><ChevronRight size={19}/></Link> :
            <span className="icon-button opacity-30"><ChevronRight size={19}/></span>}
        </div>
      </div>

      {plan.error && <ErrorBox error={plan.error} onRetry={plan.refetch}/>}
      {(day.isLoading || chapters.isLoading) && <Loading />}
      {(day.error || chapters.error) && (
        <ErrorBox error={day.error || chapters.error} onRetry={() => (day.refetch(), chapters.refetch())} />
      )}

      {day.data && chapters.data && (
        <>
          <SessionProgress day={day.data} completed={completed} target={target} date={date}/>
          <div className="grid items-start gap-4 min-[900px]:grid-cols-[1.35fr_1fr] xl:gap-5">
            <div className="space-y-4">
              <Card title="Lectures" subtitle="Open a subject to log a lecture or start the timer.">
                <div className="divide-y divide-line">
                  {SUBJECTS.map(s => (
                    <LectureSlot key={date + s.id} subject={s.id} date={date} day={day.data}
                      suggestion={plan.data?.rows.find(r => r.date === date && r.subject === s.id)}
                      chapters={chapters.data} canEdit={canEdit}/>
                  ))}
                </div>
              </Card>
              <Card title="Practice" subtitle="Record your time, questions and doubts.">
                <div className="divide-y divide-line">
                  {day.data.practice.map(p => {
                    const subject = SUBJECTS[p.slot - 1]?.id;
                    const match = plan.data?.rows.find(r => r.date === date && r.subject === subject);
                    const slot = !p.recorded && match ? { ...p, subject, chapterId: match.chapterId } : p;
                    return <PracticeSlot key={date + '-' + p.slot} p={slot} date={date} chapters={chapters.data}/>;
                  })}
                </div>
              </Card>
            </div>
            <aside className="space-y-4">
              <Tasks key={date} date={date}/>
              {date === today && <Guidance compact/>}
              <Card title="Day note" subtitle="What went well? Where did you get stuck?">
                {note.error && <ErrorBox error={note.error}/>}
                <NoteEditor key={date} value={day.data.dayNote} readOnly={!canEdit} saving={note.isPending}
                  placeholder="Add a reflection or a question…"
                  onSave={dayNote => note.mutate({ date, dayNote })}/>
              </Card>
              <Comments key={date} targetType="day" targetId={date}/>
            </aside>
          </div>
        </>
      )}
    </div>
  );
}
