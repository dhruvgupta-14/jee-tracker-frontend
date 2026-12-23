import { useState } from 'react';
import { LogOut } from 'lucide-react';
import { useAuth } from '../lib/auth.jsx';
import { saveSettings, useApiMutation, useSettings } from '../lib/queries.js';
import { WEEKDAYS } from '../lib/constants.js';
import { Button, Card, ErrorBox, Loading } from '../components/ui.jsx';

function Preferences({ settings }) {
  const [form, setForm] = useState({
    hours: String(Number((settings.targetMinutes / 60).toFixed(2))),
    restDay: String(settings.restDay ?? ''), targetDate: settings.targetDate || '',
  });
  const save = useApiMutation(saveSettings);
  const patch = {};
  const minutes = Math.round(Number(form.hours) * 60);
  if (minutes !== settings.targetMinutes) patch.targetMinutes = minutes;
  if (form.restDay !== String(settings.restDay ?? '')) patch.restDay = form.restDay === '' ? null : Number(form.restDay);
  if (form.targetDate !== (settings.targetDate || '')) patch.targetDate = form.targetDate;
  const dirty = Object.keys(patch).length > 0;
  const field = key => ({
    className: 'field mt-1', value: form[key], disabled: save.isPending,
    onChange: e => { save.reset(); setForm({...form,[key]:e.target.value}); },
  });

  return <form onSubmit={e => { e.preventDefault(); if (dirty) save.mutate(patch); }}>
    <Card className="space-y-4 text-sm">
      <label className="block">Daily study target (hours)
        <input type="number" min="0" max="24" step="any" inputMode="decimal" placeholder="0 for no target" {...field('hours')}/>
      </label>
      <label className="block">Weekly rest day
        <select {...field('restDay')}>
          <option value="">None</option>
          {WEEKDAYS.map((name,i) => <option value={i} key={name}>{name}</option>)}
        </select>
      </label>
      <label className="block">Finish Class 11 by
        <input type="date" {...field('targetDate')}/>
      </label>
      {save.error && <ErrorBox error={save.error}/>}
      <div className="flex items-center justify-end gap-3">
        {save.isSuccess && !dirty && <span role="status" className="text-good-text">Saved</span>}
        <Button disabled={!dirty} loading={save.isPending}>Save settings</Button>
      </div>
    </Card>
  </form>;
}

export default function Settings() {
  const { user, isStudent, logout } = useAuth();
  const role = isStudent ? 'Student' : 'Mentor';
  const { data, isLoading, error, refetch } = useSettings();
  return <div className="mx-auto max-w-xl space-y-4">
    <h1>Settings</h1>
    {isLoading && <Loading/>}
    {error && <ErrorBox error={error} onRetry={refetch}/>}
    {data && <Preferences settings={data}/>}
    <Card title="Account">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 text-sm">
            <p className="truncate">{user.name}{user.name !== role && ' · ' + role}</p>
          <p className="truncate text-ink-2">{user.email}</p>
        </div>
        <Button variant="ghost" size="sm" onClick={logout}><LogOut size={15}/> Log out</Button>
      </div>
    </Card>
  </div>;
}
