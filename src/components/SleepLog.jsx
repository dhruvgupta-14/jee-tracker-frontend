import { useState } from 'react';
import { Moon, Pencil, Plus, Sun } from 'lucide-react';
import { addDays, duration, fmtDate } from '../lib/dates.js';
import { saveSleep, useApiMutation } from '../lib/queries.js';
import { Button, Card, ErrorBox } from './ui.jsx';

const labels = { night: 'Night', nap: 'Nap' };
const shortDate = date => fmtDate(date, { day: 'numeric', month: 'short' });
const minutes = time => Number(time.slice(0,2)) * 60 + Number(time.slice(3));

function SleepEditor({ date, initial, close }) {
  const [type, setType] = useState(initial.type);
  const [start, setStart] = useState(initial.start);
  const [end, setEnd] = useState(initial.end);
  const [deleting, setDeleting] = useState(false);
  const save = useApiMutation(saveSleep, { onSuccess: close });
  const ready = start && end;
  const overnight = ready && start > end;
  const problem = ready && start === end ? 'Sleep and wake-up times must differ.'
    : overnight && type === 'nap' ? 'A nap must end later on the same day.' : '';
  const { id } = initial;
  return <form className="space-y-3 border-t border-line pt-3 text-sm" onChange={() => save.reset()}
    onSubmit={e => {
      e.preventDefault();
      if (ready && !problem && !deleting && !save.isPending) save.mutate({ date, id, type, start, end });
    }}>
    <fieldset className="grid min-w-0 grid-cols-2 gap-3" disabled={deleting || save.isPending}>
      <legend className="sr-only">Sleep type</legend>
      {Object.entries(labels).map(([key,label]) => {
        const Icon = key === 'night' ? Moon : Sun;
        return <button key={key} type="button" aria-pressed={type === key} onClick={() => { setType(key); save.reset(); }}
          className="flex min-h-10 items-center justify-center gap-2 rounded-xl bg-page text-ink-2 aria-pressed:bg-violet-400/15 aria-pressed:text-violet-200">
          <Icon size={16}/>{label}
        </button>;
      })}
      <label>Sleep time<input className="field mt-1" type="time" required value={start} onChange={e => setStart(e.target.value)}/></label>
      <label>Wake-up time<input className="field mt-1" type="time" required value={end} onChange={e => setEnd(e.target.value)}/></label>
    </fieldset>
    {problem ? <p role="alert" className="text-warn">{problem}</p> :
      <p className="text-xs text-ink-2" aria-live="polite">
        {overnight && shortDate(addDays(date,-1)) + ' → '}Wake up on {shortDate(date)}
        {ready && <span className="font-medium text-violet-200"> · {duration(minutes(end) - minutes(start) + (overnight ? 1440 : 0))}</span>}
      </p>}
    {save.error && <ErrorBox error={save.error}/>}
    {deleting ? <div className="flex flex-wrap items-center justify-end gap-2">
      <span className="mr-auto">Delete this entry?</span>
      <Button type="button" variant="ghost" disabled={save.isPending} onClick={() => setDeleting(false)}>Keep</Button>
      <Button type="button" variant="danger" loading={save.isPending}
        onClick={() => save.mutate({ date, id, remove:true })}>Delete</Button>
    </div> : <div className="flex flex-wrap items-center justify-end gap-2">
      {id && <button type="button" className="mr-auto text-red-300" disabled={save.isPending} onClick={() => setDeleting(true)}>Delete</button>}
      <Button type="button" variant="ghost" disabled={save.isPending} onClick={close}>Cancel</Button>
      <Button type="submit" loading={save.isPending} disabled={!ready || !!problem}>{id ? 'Save changes' : 'Save sleep'}</Button>
    </div>}
  </form>;
}

export default function SleepLog({ date, entries = [] }) {
  const [editing, edit] = useState(null);
  const total = entries.reduce((sum,s) => sum+s.minutes,0);
  const defaultType = entries.some(s => s.type === 'night') ? 'nap' : 'night';
  return <Card title="Sleep" subtitle={total ? <span className="tabular text-violet-200">{duration(total)} total</span> : 'Log by wake-up date'}
    action={!editing && <Button variant="ghost" size="sm" className="shrink-0"
      onClick={() => edit({ type:defaultType, start:'', end:'' })}><Plus size={16}/>Add sleep</Button>}>
    {editing && <SleepEditor date={date} initial={editing} close={() => edit(null)}/>}
    <ul className="divide-y divide-line">
      {entries.map(s => {
        const Icon = s.type === 'night' ? Moon : Sun;
        return <li key={s.id} className="flex items-center gap-3 py-2 text-sm last:pb-0">
          <Icon size={17} className={s.type === 'night' ? 'text-violet-300' : 'text-amber-300'}/>
          <div className="flex min-w-0 flex-1 flex-col gap-x-4 gap-y-1 sm:flex-row sm:items-center">
            <span className="font-medium sm:w-14">{labels[s.type]}</span>
            <span className="tabular text-xs text-ink-2">{s.start > s.end && shortDate(addDays(date,-1))+' '}{s.start}–{s.end}</span>
          </div>
          <span className="tabular font-semibold">{duration(s.minutes)}</span>
          {!editing && <button className="icon-button -mr-2" aria-label={'Edit '+labels[s.type]+' at '+s.start}
            onClick={() => edit(s)}><Pencil size={16}/></button>}
        </li>;
      })}
    </ul>
  </Card>;
}
