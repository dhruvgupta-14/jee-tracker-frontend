import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import { ArrowLeft, Check, Minus, Plus, Undo2 } from 'lucide-react';
import { setLecture, setLectureCount, setStage, useApiMutation, useChapter } from '../lib/queries.js';
import { STAGE_STATUS, STAGES, SUBJECT } from '../lib/constants.js';
import { fmtLongDate, todayStr } from '../lib/dates.js';
import { Button, Card, ErrorBox, Loading, ProgressBar } from '../components/ui.jsx';

function LectureCount({ ch, close }) {
  const [value, setValue] = useState(String(ch.totalLectures));
  const [previousTotal] = useState(ch.totalLectures);
  const save = useApiMutation(setLectureCount, { onSuccess: () => close() });
  const min = Math.max(1, ...ch.lectures.filter(l => l.done || l.doneOn || l.doneAt || l.note).map(l => l.no));
  const total = Number(value);
  const valid = Number.isInteger(total) && total >= min && total <= 1000 && total !== previousTotal;
  function update(next) {
    setValue(String(next));
    save.reset();
  }
  return <form className="mb-4 space-y-2 text-sm" onSubmit={e => {
    e.preventDefault();
    if (valid && !save.isPending) save.mutate({ chapterId: ch.id, previousTotal, totalLectures: total });
  }}>
    <fieldset disabled={save.isPending} className="flex flex-wrap items-center justify-between gap-2">
      <legend className="mb-2 font-medium">Total lectures</legend>
      <div className="flex items-center gap-1">
        <Button type="button" variant="subtle" size="sm" aria-label="Remove a lecture" disabled={total <= min}
          onClick={() => update(total - 1)}><Minus size={16}/></Button>
        <input aria-label="Total lectures" className="field max-w-20 text-center tabular" type="number" inputMode="numeric"
          min={min} max={1000} required value={value} onChange={e => update(e.target.value)}/>
        <Button type="button" variant="subtle" size="sm" aria-label="Add a lecture" disabled={total >= 1000}
          onClick={() => update(total + 1)}><Plus size={16}/></Button>
      </div>
      <div className="ml-auto flex gap-2">
        <Button type="button" size="sm" variant="ghost" onClick={close}>Cancel</Button>
        <Button size="sm" type="submit" disabled={!valid} loading={save.isPending}>Save</Button>
      </div>
    </fieldset>
    <p className="text-xs text-ink-2">{min > 1 ? 'Saved work through L' + min + ' is protected. ' : ''}
      {valid && total < previousTotal && 'Removes L' + (total + 1) + (total + 1 < previousTotal ? '–L' + previousTotal : '') + ' from the schedule.'}</p>
    {save.error && <ErrorBox error={save.error}/>}
  </form>;
}

export default function ChapterPage() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const [sel, setSel] = useState(() => Number(params.get('lecture')) || null);
  const [date, setDate] = useState(todayStr);
  const [editingCount, setEditingCount] = useState(false);
  const { data: ch, isLoading, error, refetch } = useChapter(id);
  const lecture = useApiMutation(setLecture, { onSuccess: () => { setSel(null); setDate(todayStr()); } });
  const stage = useApiMutation(setStage);
  if (error) return <ErrorBox error={error} onRetry={refetch}/>;
  if (isLoading) return <Loading/>;
  const subject = SUBJECT[ch.subject];
  const selected = ch.lectures.find(l => l.no === sel);
  const next = ch.lectures.find(l => !l.done);
  const mark = (item, day = todayStr()) => lecture.mutate({ chapterId:id, no:item.no, done:!item.done, date:day });
  const notes = ch.lectures.filter(l => l.note);
  return <div className="space-y-4">
    <Link to={'/syllabus?s=' + ch.subject} className="inline-flex items-center gap-2 text-sm text-ink-2 hover:text-accent">
      <ArrowLeft size={16}/> {subject.label}
    </Link>
    <h1>{ch.name}</h1>
    <Card title="Lectures" subtitle={<>{ch.lecturesDone} of {ch.totalLectures} watched
      {!editingCount && <button className="ml-2 py-1 text-accent" disabled={lecture.isPending}
        onClick={() => { setSel(null); setEditingCount(true); }}>Edit total</button>}</>}
      action={next && !selected && !editingCount && <Button size="sm" loading={lecture.isPending} onClick={() => mark(next)}>
        <Check size={16}/> L{next.no} done
      </Button>}>
      {editingCount && <LectureCount key={ch.id} ch={ch} close={() => setEditingCount(false)}/>}
      <ProgressBar value={ch.lecturesDone} max={ch.totalLectures} color={subject.color} label="Lectures watched"/>
      <div className="mt-4 grid grid-cols-5 gap-2 min-[390px]:grid-cols-6 sm:grid-cols-10">
        {ch.lectures.map(l => <button key={l.no} aria-label={'Lecture ' + l.no + (l.done ? ', done' : '')}
          aria-pressed={l.no === sel} disabled={lecture.isPending || editingCount}
          className={'min-h-10 rounded-lg text-sm font-semibold tabular aria-pressed:ring-2 aria-pressed:ring-ink ' +
            (l.done ? 'text-page' : 'bg-page text-ink-2 hover:bg-surface-2')}
          style={{backgroundColor:l.done ? subject.color : undefined}}
          onClick={() => { setSel(sel === l.no ? null : l.no); setDate(todayStr()); }}>
          {l.no}
        </button>)}
      </div>
      {selected && <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4 text-sm">
        <span>Lecture {selected.no}</span>
        {selected.done ? <span className="text-ink-2">{selected.doneOn ? fmtLongDate(selected.doneOn) : 'Earlier work'}</span>
          : <label className="flex flex-wrap items-center gap-2 text-ink-2">Watched on
            <input type="date" className="field max-w-44" value={date} max={todayStr()} onChange={e => setDate(e.target.value)}/>
          </label>}
        <Button size="sm" loading={lecture.isPending} disabled={!selected.done && !date}
          variant={selected.done ? 'ghost' : 'primary'} onClick={() => mark(selected, selected.done ? todayStr() : date)}>
          {selected.done ? <><Undo2 size={15}/> Undo</> : 'Mark done'}
        </Button>
      </div>}
      {lecture.error && <ErrorBox error={lecture.error}/>}
    </Card>
    <Card title="Chapter progress">
      <div className="divide-y divide-line">
        {STAGES.map(s => <label key={s.id} className="flex items-center justify-between gap-2 py-2 text-sm first:pt-0 last:pb-0">
          {s.label}
          <select className="field max-w-[48%] sm:max-w-44" value={ch.stages[s.id]?.status || 'todo'}
            disabled={stage.isPending} onChange={e => stage.mutate({ chapterId:id, stage:s.id, status:e.target.value })}>
            {STAGE_STATUS.map(o => <option value={o.id} key={o.id}>{o.label}</option>)}
          </select>
        </label>)}
      </div>
      {stage.error && <ErrorBox error={stage.error}/>}
    </Card>
    {(ch.note || notes.length > 0) && <details className="text-sm text-ink-2">
      <summary>Saved notes</summary>
      <p className="mt-2 whitespace-pre-wrap">{ch.note}</p>
      {notes.map(l => <p key={l.no} className="mt-2 whitespace-pre-wrap">L{l.no} · {l.note}</p>)}
    </details>}
  </div>;
}
