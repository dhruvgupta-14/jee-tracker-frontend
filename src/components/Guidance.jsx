import { useState } from 'react';
import { useAuth } from '../lib/auth.jsx';
import { api } from '../lib/api.js';
import { useApiMutation, useSettings } from '../lib/queries.js';
import { Button, ErrorBox } from './ui.jsx';

export default function Guidance() {
  const { isMentor } = useAuth();
  const { data, error, refetch } = useSettings();
  const [draft, setDraft] = useState(null);
  const save = useApiMutation(guidance => api('/settings/guidance', {method:'PUT', body:{guidance}}),
    {onSuccess: () => setDraft(null)});
  if (error) return <ErrorBox error={error} onRetry={refetch}/>;
  if (!data) return null;
  const message = data.guidance || '';
  if (isMentor && draft !== null) return <form className="space-y-2 text-sm" onSubmit={e => {
    e.preventDefault();
    save.mutate(draft.trim());
  }}>
    <label>Message for the student
      <textarea className="field mt-1" maxLength={500} rows={3} value={draft} onChange={e => setDraft(e.target.value)}/>
    </label>
    <div className="flex justify-end gap-2">
      <Button type="button" size="sm" variant="ghost" disabled={save.isPending} onClick={() => setDraft(null)}>Cancel</Button>
      <Button size="sm" loading={save.isPending} disabled={draft.trim() === message}>
        {draft.trim() ? 'Share message' : 'Clear message'}
      </Button>
    </div>
    {save.error && <ErrorBox error={save.error}/>}
  </form>;
  if (!message) return isMentor && <button className="text-sm text-accent" onClick={() => setDraft('')}>Leave a message</button>;
  return <aside className="border-l-2 border-accent pl-3 text-sm">
    <div className="flex items-center justify-between text-xs text-ink-2">
      Mentor message
      {isMentor && <button className="text-accent" onClick={() => setDraft(message)}>Edit message</button>}
    </div>
    <p className="mt-1 whitespace-pre-wrap wrap-anywhere">{message}</p>
  </aside>;
}
