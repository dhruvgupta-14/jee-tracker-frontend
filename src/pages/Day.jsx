import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router';
import { Check, ChevronLeft, ChevronRight, CircleCheck, Circle, Undo2 } from 'lucide-react';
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
import { ProgressBar, Button, Card, ErrorBox, Loading, NoteEditor, NumberInput, SubjectLabel } from '../components/ui.jsx';
import FocusTimer, { finishTimer } from '../components/FocusTimer.jsx';
import { Guidance } from '../components/Guidance.jsx';
import Tasks from '../components/Tasks.jsx';
import Comments from '../components/Comments.jsx';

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

  return (
    <Card>
      <div className="mb-3 flex items-center justify-between">
        <SubjectLabel id={subject} className="font-semibold" />
        <span className="tabular flex items-center gap-1.5 text-sm text-ink-2">
          <span className="text-ink">{logged.length}</span> / {target}
          {target > 0 && logged.length >= target && <Check size={16} className="text-good-text" aria-label="Target met" />}
        </span>
      </div>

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
            <select className="field text-sm" value={selected?.id || ''} onChange={(e) => { setChId(e.target.value); setMinutes(''); }}>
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
    </Card>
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

function PracticeSlot({ p, date, chapters, canEdit }) {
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
  const typeLabel = PRACTICE_TYPES.find((t) => t.id === p.type)?.label;

  if (!canEdit) {
    const bits = [
      p.subject && SUBJECT[p.subject]?.label,
      p.chapterName,
      p.done && typeLabel,
      p.minutes ? `${p.minutes} min` : null,
      p.attempted ? `${p.correct}/${p.attempted} correct` : null,
    ].filter(Boolean);
    return (
      <div className="flex items-start gap-3 rounded-xl bg-page p-3">
        {p.done ? <CircleCheck size={18} className="mt-0.5 text-good-text" /> : <Circle size={18} className="mt-0.5 text-ink-2" />}
        <div className="min-w-0 text-sm">
          <p className="font-medium">
            Session {p.slot} {p.done ? '· Done' : '· Not done'}
          </p>
          {bits.length > 0 && <p className="text-ink-2">{bits.join(' · ')}</p>}
          {p.note && <p className="mt-1 whitespace-pre-wrap">{p.note}</p>}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3 rounded-xl bg-page p-3">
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
        <select className="field text-sm" value={form.subject} onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value, chapterId: '' }))}>
          <option value="">Subject…</option>
          {SUBJECTS.map((s) => (
            <option key={s.id} value={s.id}>
              {s.label}
            </option>
          ))}
        </select>
        <select className="field text-sm" value={form.type} onChange={(e) => set('type')(e.target.value)}>
          {PRACTICE_TYPES.map((t) => (
            <option key={t.id} value={t.id}>
              {t.label}
            </option>
          ))}
        </select>
      </div>
      <select
        className="field text-sm"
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
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <Link to={`/day/${prev}`} className="rounded-xl p-2 text-ink-2 hover:bg-surface hover:text-ink" aria-label="Previous day">
          <ChevronLeft size={20} />
        </Link>
        <div className="text-center">
          <h1 className="text-xl font-semibold tracking-tight">{date === today ? 'Today' : fmtDate(date, { weekday: 'long' })}</h1>
          <p className="text-sm text-ink-2">{fmtDate(date, { day: 'numeric', month: 'long', year: 'numeric' })}</p>
        </div>
        {date < today ? (
          <Link to={nextLink} className="rounded-xl p-2 text-ink-2 hover:bg-surface hover:text-ink" aria-label="Next day">
            <ChevronRight size={20} />
          </Link>
        ) : (
          <span className="w-9" />
        )}
      </div>

      {plan.error && <ErrorBox error={plan.error} onRetry={plan.refetch}/>}
      {(day.isLoading || chapters.isLoading) && <Loading />}
      {(day.error || chapters.error) && (
        <ErrorBox error={day.error || chapters.error} onRetry={() => (day.refetch(), chapters.refetch())} />
      )}

      {day.data && chapters.data && (
        <>
          <Card title={'Study sessions · ' + completed + '/' + target} action={<Link to="/schedule" className="text-sm underline">Plan</Link>} subtitle="Choose your order. Marking done stops the timer. You can also enter minutes manually.">
            <ProgressBar value={completed} max={target} label="Daily sessions" color="var(--color-maths)"/>
            <div className="mt-2 flex justify-between text-sm tabular">
              <span>{day.data.lectures.length} lectures · {day.data.practice.filter(p => p.done).length} practice</span>
              <strong>{day.data.lectureMinutes + day.data.practiceMinutes} min logged</strong>
            </div>
          </Card>
          {date === today && <Guidance compact/>}
          <Tasks key={date} date={date} />
          <section className="space-y-3">
            <h2 className="px-1 text-sm font-semibold text-ink-2">Lectures</h2>
            {SUBJECTS.map((s) => (
              <LectureSlot key={date + s.id} suggestion={plan.data?.rows.find(r => r.date === date && r.subject === s.id)} subject={s.id} date={date} day={day.data} chapters={chapters.data} canEdit={canEdit} />
            ))}
          </section>

          <section className="space-y-3">
            <h2 className="px-1 text-sm font-semibold text-ink-2">
              Practice <span className="font-normal">· {day.data.practice.filter((p) => p.done).length}/{day.data.targets.practiceSessions} done</span>
            </h2>
            <Card>
              <div className="space-y-3">
                {day.data.practice.map((p) => {
                  const subject = SUBJECTS[p.slot - 1]?.id;
                  const match = plan.data?.rows.find(r => r.date === date && r.subject === subject);
                  const slot = !p.recorded && match ? { ...p, subject, chapterId: match.chapterId } : p;
                  return (
                  <PracticeSlot key={date + '-' + p.slot} p={slot} date={date} chapters={chapters.data} canEdit={canEdit} />
                ); })}
              </div>
            </Card>
          </section>

          <Card title="Day note" subtitle="How did the day go? Anything stuck?">
            {note.error && <ErrorBox error={note.error}/>}
            <NoteEditor key={date}
              value={day.data.dayNote}
              readOnly={!canEdit}
              saving={note.isPending}
              placeholder="e.g. Finished rotation lecture, PYQs on torque were hard…"
              onSave={(dayNote) => note.mutate({ date, dayNote })}
            />
          </Card>

          <Comments key={date} targetType="day" targetId={date} />
        </>
      )}
    </div>
  );
}
