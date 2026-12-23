import { useState } from 'react';
import Guidance from './Guidance.jsx';
import { Pencil, Plus } from 'lucide-react';
import { api } from '../lib/api.js';
import { useApiMutation, useTasks } from '../lib/queries.js';
import { SUBJECT, SUBJECTS } from '../lib/constants.js';
import { fmtLongDate, todayStr } from '../lib/dates.js';
import { Button, Card, ErrorBox, Loading } from './ui.jsx';

function write({ id, ...body }) {
  return api('/tasks' + (id ? '/' + id : ''), { method: id ? 'PUT' : 'POST', body });
}

function Editor({ task, close }) {
  const [title, setTitle] = useState(task?.title || '');
  const [subject, setSubject] = useState(task?.subject || '');
  const [date, setDate] = useState(task ? task.date : todayStr());
  const save = useApiMutation(write, { onSuccess: close });
  return <form className="space-y-3" onSubmit={e => {
    e.preventDefault();
    if (title.trim()) save.mutate({ id: task?._id, title, subject, date });
  }}>
    <input required className="field" placeholder="What needs doing?" aria-label="Task title" maxLength={200}
      value={title} onChange={e => setTitle(e.target.value)}/>
    <div className="grid grid-cols-2 gap-2 text-sm">
      <label className="text-ink-2">Subject
        <select className="field mt-1 text-ink" disabled={Boolean(task?.chapterId)} value={subject} onChange={e => setSubject(e.target.value)}>
          <option value="">Any subject</option>
          {SUBJECTS.map(s => <option value={s.id} key={s.id}>{s.label}</option>)}
        </select>
      </label>
      <label className="text-ink-2">Due date
        <input type="date" className="field mt-1 text-ink" required={Boolean(task?.practice)} value={date} onChange={e => setDate(e.target.value)}/>
      </label>
    </div>
    <div className="flex flex-wrap items-center justify-end gap-2">
      {task && <button type="button" className="mr-auto text-sm text-ink-2" disabled={save.isPending}
        onClick={() => save.mutate({id:task._id,status:'dismissed'})}>Archive</button>}
      <Button type="button" variant="ghost" size="sm" onClick={close} disabled={save.isPending}>Cancel</Button>
      <Button size="sm" loading={save.isPending} disabled={!title.trim()}>{task ? 'Save' : 'Add task'}</Button>
    </div>
    {save.error && <ErrorBox error={save.error}/>}
  </form>;
}

export default function Tasks() {
  const today = todayStr();
  const { data: tasks = [], isLoading, error, refetch } = useTasks();
  const [editing, setEditing] = useState(null);
  const save = useApiMutation(write);
  const open = tasks.filter(t => !['done','dismissed'].includes(t.status));
  const groups = [
    ['Today',open.filter(t => t.date === today)],
    ['Pending',open.filter(t => !t.date || t.date < today)],
    ['Upcoming',open.filter(t => t.date > today).sort((a,b) => a.date.localeCompare(b.date))],
    ['Completed',tasks.filter(t => t.status === 'done'),true],
    ['Archived',tasks.filter(t => t.status === 'dismissed'),true],
  ];
  function row(task) {
    const done = task.status === 'done';
    const saving = save.isPending && save.variables?.id === task._id;
    const archived = task.status === 'dismissed';
    const update = status => save.mutate({id:task._id,status});
    const description = [SUBJECT[task.subject]?.label,task.date && task.date !== today && fmtLongDate(task.date),
      task.mentor ? 'Assigned by mentor' : task.author].filter(Boolean).join(' · ');
    if (editing?._id === task._id) return <li key={task._id} className="py-3">
      <Editor task={task} close={() => setEditing(null)}/>
    </li>;
    return <li key={task._id} className="flex items-center gap-2">
      <label className="flex min-w-0 flex-1 items-center gap-3 py-3">
        {!archived && <input type="checkbox" aria-label={task.title} className="size-5 shrink-0 cursor-pointer accent-accent"
          checked={saving ? save.variables.status === 'done' : done} disabled={save.isPending}
          onChange={() => update(done ? 'todo' : 'done')}/>}
        <span className="min-w-0 text-sm">
          <span className={'block wrap-anywhere ' + (done ? 'text-ink-2 line-through' : '')}>{task.title}</span>
          {description && <span className="mt-1 block text-xs text-ink-2">{description}</span>}
          {task.note && <span className="block whitespace-pre-wrap wrap-anywhere text-xs text-ink-2">{task.note}</span>}
        </span>
      </label>
      {archived ? <button className="text-sm text-accent" disabled={save.isPending} onClick={() => update('todo')}>Restore</button>
        : <button className="icon-button -mr-2" aria-label={'Edit ' + task.title} disabled={Boolean(editing)}
          onClick={() => setEditing(task)}><Pencil size={16}/></button>}
    </li>;
  }
  return <div className="space-y-4">
    <header className="flex items-center justify-between">
      <h1>To-do</h1>
      {!editing && <Button size="sm" onClick={() => setEditing({})}><Plus size={16}/> Add task</Button>}
    </header>
    <Guidance/>
    {editing && !editing._id && <Card><Editor close={() => setEditing(null)}/></Card>}
    {isLoading && <Loading/>}
    {error && <ErrorBox error={error} onRetry={refetch}/>}
    {save.error && <ErrorBox error={save.error}/>}
    {!isLoading && !error && !open.length && <p className="text-sm text-ink-2">No pending tasks.</p>}
    {groups.map(([title,list,fold]) => {
      if (!list.length) return null;
      const items = <ul className="divide-y divide-line">{list.map(row)}</ul>;
      return fold ? <details key={title} className="px-1">
        <summary className="py-2 text-sm text-ink-2">{title} ({list.length})</summary>{items}
      </details> : <Card key={title} title={title} className="[&>div:first-child]:mb-0">{items}</Card>;
    })}
  </div>;
}
