import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api.js';
import { useApiMutation, useTasks } from '../lib/queries.js';
import { todayStr, fmtLongDate } from '../lib/dates.js';
import { Card, Button, Badge, ErrorBox } from './ui.jsx';
import { writeTask } from './Tasks.jsx';

const types = ['JEE Main', 'JEE Advanced', 'Chapter test', 'Mixed test', 'Mistake', 'Revision'];
const total = (entries, field) => entries.reduce((a, e) => a + e[field], 0);

export default function ExamLog({ chapter }) {
  const path = '/study/' + chapter.id;
  const [kind, choose] = useState(types[0]);
  const [revision, setRevision] = useState(todayStr());
  const { data: entries = [], error } = useQuery({
    queryKey: ['study', chapter.id], queryFn: () => api(path).then(r => r.entries),
  });
  const save = useApiMutation(({ method, suffix = '', body }) => api(path + suffix, { method, body }));
  const schedule = useApiMutation(writeTask);
  const { data: tasks = [] } = useTasks();
  const open = tasks.filter(t => t.chapterId === chapter.id && t.kind === 'Revision' && ['todo','doing'].includes(t.status));
  const mistakes = entries.filter(e => e.kind === 'Mistake' && !e.retries.at(-1)?.solved);
  const last = entries.find(e => e.kind === 'Revision');
  const confidence = entries.find(e => e.confidence)?.confidence;
  function submit(e) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    save.mutate({ method: 'POST', body: {
      ...data, kind, year: Number(data.year) || null, attempted: Number(data.attempted) || 0,
      correct: Number(data.correct) || 0, skipped: Number(data.skipped) || 0,
    } }, { onSuccess: () => form.reset() });
  }
  return <Card title="Exam practice & revision" subtitle="Separate from core completion and daily study time.">
    <div className="mb-3 grid grid-cols-2 gap-2">
      {types.slice(0,2).map(exam => {
        const rows = entries.filter(e => e.kind === exam);
        return <div key={exam} className="rounded-xl bg-page p-3 text-xs text-ink-2">
          <p className="mb-1 text-sm text-ink">{exam}</p>
          {total(rows,'correct')}/{total(rows,'attempted')} correct · {total(rows,'skipped')} skipped
          <p>{[...new Set(rows.map(e => e.year))].join(' · ')}</p>
        </div>;
      })}
    </div>
    <p className="mb-3 text-xs text-ink-2">{mistakes.length} mistakes to retry · Last revision {fmtLongDate(last?.date) || '—'} · Confidence {confidence || '—'}</p>
    {open.map(t => <p key={t._id} className="mb-2 text-sm">{t.title} · {fmtLongDate(t.date)}</p>)}
    <div className="mb-3 flex gap-2">
      <input className="field min-w-0 text-sm" type="date" aria-label="Next revision" value={revision} onChange={e => setRevision(e.target.value)}/>
      <Button className="shrink-0" size="sm" variant="ghost" loading={schedule.isPending}
        disabled={!revision || open.some(t => t.date === revision)}
        onClick={() => schedule.mutate({ title: 'Revise ' + chapter.name, subject: chapter.subject,
          chapterId: chapter.id, date: revision, kind: 'Revision' })}>Plan revision</Button>
    </div>
    <details>
      <summary className="cursor-pointer text-sm font-medium">Add PYQs, a test, mistake or revision</summary>
      <form onSubmit={submit} className="mt-3 space-y-2 text-sm">
        <select className="field" aria-label="Entry type" value={kind} onChange={e => choose(e.target.value)}>
          {types.map(t => <option key={t}>{t}</option>)}
        </select>
        <label className="block">Study date<input name="date" required className="field" type="date" defaultValue={todayStr()} max={todayStr()}/></label>
        {kind.startsWith('JEE') && <input type="number" required name="year" min="1960" max={todayStr().slice(0,4)} placeholder="Paper year" className="field"/>}
        {!['Revision','Mistake'].includes(kind) && <div className="grid grid-cols-3 gap-2">
          {['attempted','correct','skipped'].map(key => <label className="text-xs capitalize" key={key}>{key}
            <input className="field" name={key} type="number" min="0" max="100000" defaultValue="0"/></label>)}
        </div>}
        <textarea className="field" name="reference" required={['Mistake','Revision'].includes(kind)} placeholder="Question reference, weak point or notes"/>
        <select className="field" name="confidence" aria-label="Confidence"><option value="">Confidence (optional)</option>
          {['Low','Medium','High'].map(c => <option key={c}>{c}</option>)}</select>
        <Button size="sm" loading={save.isPending}>Save entry</Button>
      </form>
    </details>
    {(error || save.error || schedule.error) && <ErrorBox error={error || save.error || schedule.error}/>}
    {entries.map(e => <div key={e._id} className="mt-3 space-y-1 border-t border-line pt-3 text-sm">
      <div className="flex justify-between"><span>{e.kind} {e.year} · {fmtLongDate(e.date)}</span>
        <button className="text-xs text-ink-2" onClick={() => {
          if (window.confirm('Remove this entry and its retries?')) save.mutate({ method: 'DELETE', suffix: '/' + e._id });
        }}>Remove</button></div>
      {e.kind !== 'Mistake' && e.kind !== 'Revision' && <p>{e.correct}/{e.attempted} correct · {e.skipped} skipped</p>}
      <p className="whitespace-pre-wrap break-words text-ink-2">{e.reference}</p>
      {e.kind === 'Mistake' && <div className="space-y-2">
        {e.retries.map(r => <Badge key={r._id} tone={r.solved ? 'good' : 'warn'}>{fmtLongDate(r.date)} · {r.solved ? 'Solved' : 'Retry'}</Badge>)}
        <div className="flex gap-2">{[true,false].map(solved => <Button key={String(solved)} size="sm" variant="ghost"
          disabled={save.isPending} onClick={() => save.mutate({ method:'PUT', suffix:'/' + e._id + '/retry', body:{ solved } })}>
          {solved ? 'Solved' : 'Needs another try'}</Button>)}</div>
      </div>}
    </div>)}
  </Card>;
}
