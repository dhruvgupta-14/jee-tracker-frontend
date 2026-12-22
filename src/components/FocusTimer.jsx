import { useEffect, useState } from 'react';
import { Timer } from 'lucide-react';
import { todayStr } from '../lib/dates.js';
import { useAuth } from '../lib/auth.jsx';
import { Button } from './ui.jsx';

const KEY = 'jee.focus';
function read() {
  try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { return null; }
}
function elapsed(t) {
  return t.ms + (t.start ? Math.max(0, Date.now() - t.start) : 0);
}

export default function FocusTimer({ date, id, label, onApply }) {
  const { user } = useAuth();
  const [clock, setClock] = useState(read);
  const [, tick] = useState(0);
  const key = user.id + '/' + date + '/' + id;
  const mine = clock?.key === key;
  useEffect(() => {
    const update = () => setClock(read());
    window.addEventListener('storage', update);
    window.addEventListener('focuschange', update);
    return () => {
      window.removeEventListener('storage', update);
      window.removeEventListener('focuschange', update);
    };
  }, []);
  useEffect(() => {
    if (!mine || !clock.start) return;
    const timer = setInterval(() => tick(n => n+1), 1000);
    return () => clearInterval(timer);
  }, [mine, clock]);
  function write(value) {
    localStorage.setItem(KEY, JSON.stringify(value));
    window.dispatchEvent(new Event('focuschange'));
  }
  if (!mine && date !== todayStr()) return null;
  if (!mine && clock?.start && clock.key.startsWith(user.id + '/')) {
    return <button className="text-xs text-warn" onClick={() => write({ ...clock, ms: elapsed(clock), start: null })}>
      Pause {clock.label} before starting another timer
    </button>;
  }
  const sec = mine ? Math.floor(elapsed(clock) / 1000) : 0;
  function start() {
    const existing = read();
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
