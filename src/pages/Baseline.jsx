import { useState } from 'react';
import { api } from '../lib/api.js';
import { useChapters, useApiMutation } from '../lib/queries.js';
import { SUBJECTS, STAGES, STAGE_STATUS } from '../lib/constants.js';
import { Button, Card, ErrorBox, Loading, Segmented } from '../components/ui.jsx';

function snapshot(c) {
  return { numbers: c.doneNos, stages: Object.fromEntries(STAGES.filter(s => s.id !== 'sheet' || !c.practiceSets?.length).map(s => [s.id, c.stages[s.id].status])) };
}

function Row({ chapter: c }) {
  const [draft, setDraft] = useState(null);
  const [previous, setPrevious] = useState(null);
  const [preview, setPreview] = useState(false);
  const save = useApiMutation(body => api('/chapters/' + c.id + '/baseline', {
    method: 'PUT', body: { ...body, updatedAt: c.updatedAt },
  }), { onSuccess: () => {
    setPrevious(snapshot(c));
    setDraft(null);
    setPreview(false);
  } });
  const all = Array.from({ length: c.totalLectures }, (_, i) => i + 1);
  const dated = c.datedNos || [];
  const edit = data => { setDraft(data); setPreview(false); };
  return <Card>
    <div className="flex items-center justify-between gap-3">
      <div><h2 className="text-sm font-semibold">{c.name}</h2>
        <p className="text-xs text-ink-2">{c.lecturesDone}/{c.totalLectures} watched · {c.coreComplete ? 'Core complete' : 'Core pending'}</p>
      </div>
      {!draft && <Button size="sm" onClick={() => edit(snapshot(c))}>Edit</Button>}
    </div>
    {!draft && previous && <button className="mt-2 text-xs underline" onClick={() => edit(previous)}>Review undo</button>}
    {draft && <div className="mt-3 space-y-3 text-sm">
      <label>Watched through
        <select className="field" value="" onChange={e => edit({ ...draft,
          numbers: all.filter(n => n <= Number(e.target.value) || dated.includes(n)) })}>
          <option value="" disabled>Select a lecture or pick individual numbers</option>
          <option value="0">Keep dated entries only</option>
          {all.map(n => <option key={n} value={n}>{n === all.length ? 'All lectures' : 'Lecture ' + n}</option>)}
        </select>
      </label>
      <div className="flex flex-wrap gap-2">{all.map(n =>
        <button key={n} disabled={dated.includes(n)} aria-pressed={draft.numbers.includes(n)}
          className="h-9 w-9 rounded-lg bg-page aria-pressed:bg-physics disabled:opacity-50"
          onClick={() => edit({ ...draft, numbers: draft.numbers.includes(n)
            ? draft.numbers.filter(x => x !== n) : [...draft.numbers, n] })}>{n}</button>)}</div>
      {STAGES.filter(s => s.id in draft.stages).map(s => <label key={s.id} className="block">{s.label}
        <select className="field" value={draft.stages[s.id]} onChange={e => edit({ ...draft,
          stages: { ...draft.stages, [s.id]: e.target.value } })}>
          {STAGE_STATUS.map(o => <option value={o.id} key={o.id}>{o.label}</option>)}
        </select></label>)}
      {preview && <p>{draft.numbers.length} lectures selected. Existing dated entries and daily logs stay unchanged.</p>}
      <div className="flex gap-2"><Button loading={save.isPending} onClick={() => preview ? save.mutate(draft) : setPreview(true)}>
        {preview ? 'Confirm changes' : 'Preview'}</Button>
        <Button variant="ghost" onClick={() => edit(null)}>Cancel</Button></div>
      {save.error && <ErrorBox error={save.error} />}
    </div>}
  </Card>;
}

export default function Baseline() {
  const [subject, setSubject] = useState('chemistry');
  const { data, error } = useChapters();
  if (error) return <ErrorBox error={error}/>;
  if (!data) return <Loading/>;
  return <div className="space-y-3">
    <h1>Earlier work</h1>
    <p className="text-sm text-ink-2">Record past progress without adding study hours or streaks. Dated lectures are locked here.</p>
    <Segmented options={SUBJECTS} value={subject} onChange={setSubject}/>
    <div className="grid items-start gap-3 md:grid-cols-2">
    {data.filter(c => c.subject === subject).map(c => <Row key={c.id} chapter={c}/>)}</div>
  </div>;
}
