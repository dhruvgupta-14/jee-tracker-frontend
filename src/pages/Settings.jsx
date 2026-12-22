import { useEffect, useState } from 'react';
import { LogOut } from 'lucide-react';
import { useAuth } from '../lib/auth.jsx';
import { saveSettings, useApiMutation, useSettings } from '../lib/queries.js';
import { WEEKDAYS } from '../lib/constants.js';
import { Button, Card, ErrorBox, Loading, NumberInput } from '../components/ui.jsx';
import InstallBanner from '../components/InstallBanner.jsx';


function Field({ label, hint, children }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm">{label}</span>
      {children}
      {hint && <span className="block text-xs text-ink-2">{hint}</span>}
    </label>
  );
}

export default function Settings() {
  const { user, isStudent, logout } = useAuth();
  const { data, isLoading, error, refetch } = useSettings();
  const save = useApiMutation(saveSettings);
  const [form, setForm] = useState(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (data) setForm(structuredClone(data));
  }, [data]);

  const dirty = form && data && JSON.stringify(form) !== JSON.stringify(data);
  const set = (k, v) => {
    setSaved(false);
    setForm((f) => ({ ...f, [k]: v }));
  };

  function submit(e) {
    e.preventDefault();
    save.mutate(
      {
        targetMinutes: Number(form.targetMinutes) || 0,
        lecturesPerSubject: Number(form.lecturesPerSubject) || 0,
        practiceSessions: Math.min(6, Math.max(1, Number(form.practiceSessions) || 1)),
        targetDate: form.targetDate || '',
        restDay: form.restDay === null || form.restDay === '' ? null : Number(form.restDay),
      },
      { onSuccess: () => setSaved(true) },
    );
  }

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold tracking-tight">Settings</h1>

      <InstallBanner always />

      {isLoading && <Loading />}
      {error && <ErrorBox error={error} onRetry={refetch} />}

      {form && (
        <form onSubmit={submit} className="space-y-4">
          <Card title="Daily plan">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Lectures per subject" hint="Daily target for each subject">
                <NumberInput value={form.lecturesPerSubject} onChange={(v) => set('lecturesPerSubject', v)} max={10} />
              </Field>
              <Field label="Practice sessions" hint="Per day (1–6)">
                <NumberInput value={form.practiceSessions} onChange={(v) => set('practiceSessions', v)} min={1} max={6} />
              </Field>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <Field label="Focus target (min)" hint="0 hides the target line">
                <NumberInput value={form.targetMinutes ?? 0} onChange={v => set('targetMinutes', v)} max={1440}/>
              </Field>
              <Field label="Finish Class 11 by" hint="Used for pace & on-track status">
                <input type="date" className="field" value={form.targetDate || ''} onChange={(e) => set('targetDate', e.target.value)} />
              </Field>
              <Field label="Rest day" hint="Doesn't break the streak">
                <select
                  className="field"
                  value={form.restDay === null ? '' : String(form.restDay)}
                  onChange={(e) => set('restDay', e.target.value === '' ? null : Number(e.target.value))}
                >
                  <option value="">None</option>
                  {WEEKDAYS.map((d, i) => (
                    <option key={d} value={i}>
                      {d}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
          </Card>

          <Card title="Core completion" subtitle="Finish the lectures, assigned practice and short notes for each chapter. Exam questions are tracked separately." />

          <div className="flex items-center justify-end gap-3">
            {saved && !dirty && <span className="text-sm text-good-text">Saved</span>}
            {save.error && <span className="text-sm text-[#f07a7b]">{save.error.message}</span>}
            <Button type="submit" disabled={!dirty} loading={save.isPending}>
              Save settings
            </Button>
          </div>
        </form>
      )}

      <Card title="Account">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0 text-sm">
            <p className="truncate font-medium">{user?.name}</p>
            <p className="truncate text-ink-2">
              {user?.email} · {isStudent ? 'Student (can edit)' : 'Mentor (can edit and guide)'}
            </p>
          </div>
          <Button variant="ghost" size="sm" onClick={logout}>
            <LogOut size={15} /> Log out
          </Button>
        </div>
      </Card>
    </div>
  );
}
