import { useEffect, useState } from 'react';
import { Timer } from 'lucide-react';
import { todayStr } from '../lib/dates.js';
import { useAuth } from '../lib/auth.jsx';
import { Button } from './ui.jsx';

function read(userId) {
  try { return JSON.parse(localStorage.getItem('jee.focus.' + userId) || 'null'); } catch { return null; }
}

function store(userId, value) {
  localStorage.setItem('jee.focus.' + userId, JSON.stringify(value));
  window.dispatchEvent(new Event('focuschange'));
}

export function finishTimer(userId, date, id) {
  const t = read(userId);
  if (t?.key !== userId + '/' + date + '/' + id) return null;
  store(userId, null);
  return Math.min(1440, Math.round(elapsed(t) / 60000));
}
function elapsed(t) {
  return t.ms + (t.start ? Math.max(0, Date.now() - t.start) : 0);
}

function useClock(keySuffix) {
  const { user } = useAuth();
  const [clock, setClock] = useState(() => read(user.id));
  const [, tick] = useState(0);
  useEffect(() => {
    const sync = () => setClock(read(user.id));
    window.addEventListener('storage', sync);
    window.addEventListener('focuschange', sync);
    return () => {
      window.removeEventListener('storage', sync);
      window.removeEventListener('focuschange', sync);
    };
  }, [user.id]);
  useEffect(() => {
    if (!clock?.start || (keySuffix && !clock.key.endsWith(keySuffix))) return;
    const timer = setInterval(() => tick(n => n + 1), 1000);
    return () => clearInterval(timer);
  }, [clock, keySuffix]);
  return { user, clock };
}

export function ActiveTimer() {
  const { user, clock } = useClock();
  if (!clock) return null;
  const seconds = Math.floor(elapsed(clock) / 1000);
  return <div className="mb-4 flex flex-wrap items-center gap-2 rounded-xl border border-accent/20 bg-accent/10 px-3 py-2 text-sm">
    <Timer size={17} className="text-accent"/>
    <span className="mr-auto">{clock.label} · {clock.start ? 'Focusing' : 'Paused'}</span>
    <strong className="tabular">{Math.floor(seconds / 60)}m {seconds % 60}s</strong>
    <Button size="sm" variant="ghost" onClick={() => store(user.id, {
      ...clock, ms: elapsed(clock), start: clock.start ? null : Date.now(),
    })}>{clock.start ? 'Pause' : 'Resume'}</Button>
  </div>;
}

export default function FocusTimer({ date, id, label, onApply }) {
  const { user, clock } = useClock('/' + date + '/' + id);
  const key = user.id + '/' + date + '/' + id;
  const mine = clock?.key === key;
  function write(value) {
    store(user.id, value);
  }
  if (!mine && date !== todayStr()) return null;
  if (!mine && clock?.start && clock.key.startsWith(user.id + '/')) {
    return <button className="text-xs text-warn" onClick={() => write({ ...clock, ms: elapsed(clock), start: null })}>
      Pause {clock.label} before starting another timer
    </button>;
  }
  const sec = mine ? Math.floor(elapsed(clock) / 1000) : 0;
  function start() {
    const existing = read(user.id);
    if (existing && existing.key !== key && existing.key.startsWith(user.id + '/') &&
      !window.confirm('Discard the unsaved timer for ' + existing.label + '?')) return;
    write({ key, label, ms: mine ? clock.ms : 0, start: Date.now() });
  }
  return <div className="flex flex-wrap items-center gap-2 text-xs">
    <Timer size={15} className="text-ink-2"/>
    {mine && <span className="tabular">{Math.floor(sec/60)}m {sec%60}s</span>}
    {mine && clock.start ?
      <Button variant="ghost" size="sm" onClick={() => write({ ...clock, ms: elapsed(clock), start: null })}>Pause</Button> :
      <Button variant="ghost" size="sm" onClick={start}>{mine ? 'Resume' : 'Start timer'}</Button>}
    {mine && <>
      <Button size="sm" onClick={() => { onApply(Math.round(elapsed(clock) / 60000)); write(null); }}>Use minutes</Button>
      <button onClick={() => write(null)}>Reset</button>
    </>}
  </div>;
}
