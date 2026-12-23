import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import { ArrowLeft, Check, Undo2 } from 'lucide-react';
import { setLecture, setStage, useApiMutation, useChapter } from '../lib/queries.js';
import { STAGE_STATUS, STAGES, SUBJECT } from '../lib/constants.js';
import { fmtLongDate, todayStr } from '../lib/dates.js';
import { Button, Card, ErrorBox, Loading, ProgressBar } from '../components/ui.jsx';

export default function ChapterPage() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const [sel, setSel] = useState(() => Number(params.get('lecture')) || null);
  const [date, setDate] = useState(todayStr);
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
    <Card title="Lectures" subtitle={ch.lecturesDone + ' of ' + ch.totalLectures + ' watched'}
      action={next && !selected && <Button size="sm" loading={lecture.isPending} onClick={() => mark(next)}>
        <Check size={16}/> L{next.no} done
      </Button>}>
      <ProgressBar value={ch.lecturesDone} max={ch.totalLectures} color={subject.color} label="Lectures watched"/>
      <div className="mt-4 grid grid-cols-5 gap-2 min-[390px]:grid-cols-6 sm:grid-cols-10">
        {ch.lectures.map(l => <button key={l.no} aria-label={'Lecture ' + l.no + (l.done ? ', done' : '')}
          aria-pressed={l.no === sel} disabled={lecture.isPending}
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
