import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { ArrowUp, Check, Circle, Pencil, Plus, X } from 'lucide-react';
import { api } from '../lib/api.js';
import { useApiMutation, useChapters, useTasks, useSettings } from '../lib/queries.js';
import { SUBJECTS } from '../lib/constants.js';
import { fmtDate, todayStr } from '../lib/dates.js';
import { Button, Badge, Card, ErrorBox } from './ui.jsx';

export const writeTask = ({ _id, ...body }) => api('/tasks' + (_id ? '/' + _id : ''), {
  method: _id ? 'PUT' : 'POST', body,
});

function Editor({ task, date, close }) {
  const [more, setMore] = useState(Boolean(task));
  const { data: chapters = [] } = useChapters();
  const [form, setForm] = useState(() => ({
    title: '', date, note: '', priority: 'Normal', kind: 'Task', subject: '', chapterId: '', lecture: 0, practice: 0, ...task,
  }));
  const set = patch => setForm(f => ({ ...f, ...patch }));
  const save = useApiMutation(writeTask, { onSuccess: close });
  const { data: settings } = useSettings();
  const slots = Math.max(form.practice, settings?.practiceSessions || 3);
  const chapter = chapters.find(c => c.id === form.chapterId);
  function submit(e) {
    e.preventDefault();
    const { _id, title, date, priority, note, kind, subject, chapterId, lecture, practice } = form;
    save.mutate({ _id, title, date, priority, note, kind, subject, chapterId, lecture, practice });
  }
  return <form className="space-y-2 text-sm" onSubmit={submit}>
    <div className="flex gap-2">
      <input autoFocus={Boolean(task)} required aria-label="Task title" maxLength={200} className="field" placeholder="Add a task…" value={form.title} onChange={e => set({ title: e.target.value })}/>
      <Button aria-label={task ? 'Save task' : 'Add task'} disabled={!form.title.trim()} loading={save.isPending}>{task ? <Check size={17}/> : <Plus size={17}/>}</Button>
      {task && <button type="button" aria-label="Cancel" onClick={close}><X size={18}/></button>}
    </div>
    <button className="text-xs text-ink-2 underline" type="button" onClick={() => setMore(!more)}>
      {more ? 'Hide details' : (fmtDate(form.date) || 'Unscheduled') + ' · Add details or change date'}
    </button>
    {more && <div className="grid grid-cols-2 gap-2">
      <label className="min-w-0">Due date<input type="date" className="field" value={form.date} onChange={e => set({ date: e.target.value, practice: 0 })}/></label>
      <label>Priority<select className="field" value={form.priority} onChange={e => set({ priority: e.target.value })}>
        {['Low','Normal','High'].map(p => <option key={p}>{p}</option>)}</select></label>
      <select aria-label="Task type" className="field" value={form.kind} onChange={e => set({ kind: e.target.value, lecture: 0 })}>
        {['Task','Doubt','Revision','Practice set'].map(p => <option key={p}>{p}</option>)}</select>
      <select className="field" aria-label="Subject" value={form.subject} onChange={e => set({ subject: e.target.value, chapterId: '', lecture: 0 })}>
        <option value="">Any subject</option>
        {SUBJECTS.map(s => <option value={s.id} key={s.id}>{s.label}</option>)}</select>
      {form.subject && <select className="field col-span-2" aria-label="Chapter" value={form.chapterId} onChange={e => set({ chapterId: e.target.value, lecture: 0 })}>
        <option value="">Any chapter</option>
        {chapters.filter(c => c.subject === form.subject).map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select>}
      {form.kind === 'Practice set' && <p className="col-span-2 text-xs text-ink-2">Select a subject and chapter. All assigned sets must be finished for chapter practice to count as complete.</p>}
      <select className="field col-span-2" aria-label="Linked session" value={form.lecture || -form.practice}
        onChange={e => set({ lecture: Math.max(0, +e.target.value), practice: Math.max(0, -e.target.value) })}>
        <option value="0">Standalone task</option>
        {chapter && form.kind !== 'Practice set' && Array.from({ length: chapter.totalLectures }, (_,i) => <option key={i} value={i+1}>Link lecture {i+1}</option>)}
        {form.date && Array.from({ length: slots }, (_,i) => i+1).map(n => <option key={-n} value={-n}>Link practice slot {n}</option>)}
      </select>
      <textarea className="field col-span-2" maxLength={2000} placeholder="Notes or questions" value={form.note} onChange={e => set({ note: e.target.value })}/>
    </div>}
    {save.error && <ErrorBox error={save.error}/>}
  </form>;
}

export default function Tasks({ date = todayStr(), full = false }) {
  const { data: tasks = [], error } = useTasks();
  const [params] = useSearchParams();
  const [view, setView] = useState(full && params.get('view') === 'earlier' ? 'Earlier' : 'Today');
  const [edit, setEdit] = useState(null);
  const [key, setKey] = useState(0);
  const save = useApiMutation(writeTask);
  const active = tasks.filter(t => !['done','dismissed'].includes(t.status));
  const earlier = active.filter(t => t.date && t.date < date);
  const groups = {
    Today: tasks.filter(t => t.date === date && t.status !== 'dismissed'),
    Earlier: earlier, Upcoming: active.filter(t => t.date > date),
    Unscheduled: active.filter(t => !t.date), Completed: tasks.filter(t => t.status === 'done'),
    Dismissed: tasks.filter(t => t.status === 'dismissed'),
  };
  const list = groups[view];
  const change = (t, patch) => save.mutate({ _id: t._id, ...patch });
  const move = (from, to) => {
    const rest = list.filter(t => t._id !== from._id);
    const pos = rest.indexOf(to);
    if (pos < 0) return;
    const rank = pos === 0 ? to.rank - 1 : (rest[pos - 1].rank + to.rank) / 2;
    change(from, { rank });
  };
  return <Card className="task-list" title={full ? 'All tasks' : 'To-do'}
    subtitle={groups.Today.filter(t => t.status === 'done').length + '/' + groups.Today.length + ' done · ' + earlier.length + ' earlier'}
    action={!full && <Link className="text-sm underline" to="/tasks">All tasks</Link>}>
    {full && <div className="mb-4 flex flex-wrap gap-2">{Object.keys(groups).map(v =>
      <button key={v} className="rounded-lg bg-page px-3 py-2 text-xs aria-pressed:bg-ink aria-pressed:text-page"
        aria-pressed={v === view} onClick={() => setView(v)}>{v} {groups[v].length}</button>)}</div>}
    <Editor key={edit?._id || key} task={edit} date={view === 'Unscheduled' ? '' : date}
      close={() => { setEdit(null); setKey(k => k+1); }}/>
    {(error || save.error) && <ErrorBox error={error || save.error}/>}
    {!full && earlier.length > 0 && <Link to="/tasks?view=earlier" className="mt-3 block text-xs text-warn">Review unfinished tasks from earlier dates →</Link>}
    {full && !list.length && <p className="mt-4 rounded-xl bg-page p-5 text-center text-sm text-ink-2">No tasks in this view.</p>}
    <ul className="mt-2 divide-y divide-line">
      {list.map((t, i) => {
        const done = t.status === 'done';
        const linked = t.lecture || t.practice;
        return <li key={t._id} className="flex items-start gap-2 py-3" draggable
          onDragStart={e => e.dataTransfer.setData('text/plain', t._id)} onDragOver={e => e.preventDefault()}
          onDrop={e => { e.preventDefault(); const from = list.find(x => x._id === e.dataTransfer.getData('text/plain')); if (from) move(from,t); }}>
          <button className="icon-button -ml-2 -mt-2" aria-label={done ? 'Reopen task' : 'Complete task'} disabled={Boolean(linked) || save.isPending}
            onClick={() => change(t, { status: done ? 'todo' : 'done' })}>
            {done ? <Check className="text-good-text" size={20}/> : <Circle size={19}/>}
          </button>
          <div className="min-w-0 flex-1 space-y-1 break-words text-sm">
            <p className={done ? 'text-ink-2 line-through' : ''}>{t.title}</p>
            {t.chapterId && <Link to={'/chapter/' + t.chapterId} className="text-xs underline">View chapter</Link>}
            <p className="text-xs text-ink-2">{t.mentor ? 'Mentor' : t.author} · {t.kind} · {fmtDate(t.date) || 'No date'} · {t.priority}</p>
            {t.note && <p className="whitespace-pre-wrap text-xs">{t.note}</p>}
            {Boolean(linked) && <Link className="block text-xs underline" to={t.lecture ? '/chapter/' + t.chapterId : t.date > todayStr() ? '/schedule' : '/day/' + t.date + '?practice=' + t.practice}>
              {t.lecture ? 'Open linked lecture ' + t.lecture : 'Open practice slot ' + t.practice}</Link>}
            {t.status === 'doing' && <Badge tone="warn">In progress</Badge>}
            {t.status === 'dismissed' ? <button onClick={() => change(t,{status:'todo'})}>Restore</button> : !done &&
              <div className="flex flex-wrap gap-x-4 text-xs text-ink-2">
                <button onClick={() => change(t,{ status:t.status === 'doing' ? 'todo' : 'doing' })}>{t.status === 'doing' ? 'Pause' : 'Start'}</button>
                <button onClick={() => change(t,{status:'dismissed'})}>Dismiss</button>
              </div>}
          </div>
          {i > 0 && <button className="icon-button -mt-2" aria-label="Move up" onClick={() => move(t, list[i-1])}><ArrowUp size={16}/></button>}
          <button className="icon-button -mr-2 -mt-2" aria-label="Edit or reschedule" onClick={() => setEdit(t)}><Pencil size={16}/></button>
        </li>;
      })}
    </ul>
  </Card>;
}
