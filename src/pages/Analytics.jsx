import { useState } from 'react';
import { Link } from 'react-router';
import { useDashboard, useDays, useSettings, useSchedule } from '../lib/queries.js';
import { todayStr, addDays, fmtDate, fmtLongDate } from '../lib/dates.js';
import { SUBJECTS } from '../lib/constants.js';
import { Card, ErrorBox, Loading, ProgressBar, Segmented, SubjectLabel } from '../components/ui.jsx';

const duration = m => Math.floor(m / 60) + 'h ' + m % 60 + 'm';
const sum = (days, key) => days.reduce((n, d) => n + (d[key] || 0), 0);
const percent = (a,b) => b ? Math.round(100*a/b) + '%' : '—';
const series = [
  { id: 'minutes', label: 'Total' }, { id: 'lectureMinutes', label: 'Lectures' },
  { id: 'practiceMinutes', label: 'Practice' }, { id: 'revision', label: 'Revision' },
];

function Chart({ days, target }) {
  const [metric, select] = useState('minutes');
  const [index, setIndex] = useState(days.length - 1);
  const selected = days[index];
  const max = Math.max(60, metric === 'minutes' ? target : 0, ...days.map(d => d[metric] || 0));
  const x = i => days.length === 1 ? 180 : 34 + 292 * i / (days.length-1);
  const y = v => 136 - 116*v/max;
  const pts = days.map((d,i) => d.minutes == null ? null : [x(i),y(d[metric] || 0)]);
  const path = pts.map((pt,i) => pt ? (pts[i-1] ? 'L' : 'M') + pt.join(' ') : '').join(' ');
  const areas = pts.map((pt,i) => {
    if (!pt || !pts[i+1]) return '';
    const [x1, y1] = pt;
    const [x2, y2] = pts[i+1];
    return 'M' + x1 + ' 136 L' + x1 + ' ' + y1 + ' L' + x2 + ' ' + y2 + ' V136 Z';
  }).join(' ');
  const empty = !pts.some(Boolean);
  return <Card title="Focused hours" subtitle="Gaps mean no time was logged. Revision is included in practice.">
    <Segmented options={series} value={metric} onChange={select}/>
    <svg viewBox="0 0 350 164" className="mt-2 w-full" role="img" aria-label="Study time by date">
      <defs>
        <linearGradient id="hours-fill" x1="0" x2="0" y1="0" y2="1">
          <stop stopColor="var(--color-physics)" stopOpacity=".32"/>
          <stop offset="1" stopColor="var(--color-physics)" stopOpacity=".015"/>
        </linearGradient>
      </defs>
      <path fill="url(#hours-fill)" d={areas}/>
      {[0,.5,1].map(v => <g key={v}>
        <line x1="34" x2="330" y1={y(v*max)} y2={y(v*max)} stroke="var(--color-line)"/>
        <text x="27" y={y(v*max)+3} fill="var(--color-ink-2)" textAnchor="end" fontSize="9">{+(v*max/60).toFixed(1)}h</text>
      </g>)}
      {target > 0 && metric === 'minutes' && <line x1="34" x2="330" y1={y(target)} y2={y(target)} stroke="var(--color-warn)" strokeDasharray="4 4"/>}
      {empty && <text x="180" y="67" textAnchor="middle" fill="var(--color-ink-2)" fontSize="10">No study time logged for this period</text>}
      {!empty && <line x1={x(index)} x2={x(index)} y1="15" y2="136" stroke="var(--color-axis)"/>}
      <path d={path} stroke="var(--color-physics)" strokeWidth="2.5" strokeLinejoin="round" fill="none"/>
      {pts.map((pt,i) => <g className="cursor-pointer" key={i} onPointerEnter={() => setIndex(i)} onClick={() => setIndex(i)}>
        {pt && <circle cx={pt[0]} cy={pt[1]} r={i===index ? 5 : 3} fill={i===index ? 'white' : 'var(--color-physics)'}/>}
        {i % Math.max(1, Math.ceil(days.length / 7)) === 0 && <text x={x(i)} y="154" fill="var(--color-ink-2)" fontSize="10" textAnchor="middle">{days[i].date.slice(8)}</text>}
        <rect x={x(i)-145/days.length} width={290/days.length} height="160" fill="transparent"/>
      </g>)}
    </svg>
    <input aria-label="Inspect a study day" type="range" className="w-full" aria-valuetext={fmtDate(selected.date)} value={index} min="0" max={days.length-1} onChange={e => setIndex(+e.target.value)}/>
    <Link className="mt-2 flex justify-between text-sm" to={'/day/' + selected.date}>
      <span>{fmtDate(selected.date)} →</span>
      <strong>{selected.minutes == null ? selected.rest ? 'Rest day' : 'Unrecorded' : duration(selected[metric])}</strong>
    </Link>
    {target > 0 && metric === 'minutes' && <p className="mt-1 text-xs text-warn">Daily target · {duration(target)}</p>}
  </Card>;
}

export default function Analytics() {
  const [range, change] = useState('7');
  const today = todayStr();
  const count = range === 'month' ? +today.slice(8) : +range;
  const start = addDays(today, 1-count);
  const logs = useDays(count < 7 ? addDays(today,-6) : start, today);
  const settings = useSettings();
  const dashboard = useDashboard();
  const plan = useSchedule();
  const error = logs.error || settings.error || dashboard.error || plan.error;
  if (error) return <ErrorBox error={error}/>;
  if (!logs.data || !settings.data || !dashboard.data || !plan.data) return <Loading/>;
  const prefs = settings.data;
  const days = Array.from({length:count}, (_,i) => {
    const date = addDays(start,i);
    const rest = new Date(date+'T00:00:00Z').getUTCDay() === prefs.restDay;
    return { date, rest, ...logs.data.find(d => d.date === date) };
  });
  const complete = days.filter(d => SUBJECTS.every(s => (d.lecturesBySubject?.[s.id] || 0) >= prefs.lecturesPerSubject)
    && d.practiceDone >= prefs.practiceSessions);
  const lastWeek = logs.data.filter(d => d.minutes != null && d.date >= addDays(today,-6));
  const stats = [
    ['Logged time',duration(sum(days,'minutes'))],
    ['Last 7 days · logged days',lastWeek.length ? duration(Math.round(sum(lastWeek,'minutes')/lastWeek.length)) + ' avg' : '—'],
    ['Daily targets met',complete.filter(d=>!d.rest).length + '/' + days.filter(d=>!d.rest).length],
    ['Questions correct',sum(days,'correct') + '/' + sum(days,'attempted') + ' · ' + percent(sum(days,'correct'),sum(days,'attempted'))],
  ];
  return <div className="space-y-4">
    <div className="flex items-center justify-between"><h1>Analytics</h1><Link className="text-sm underline" to="/history">History calendar</Link></div>
    <Segmented options={[{id:'7',label:'7 days'},{id:'30',label:'30 days'},{id:'month',label:'This month'}]} value={range} onChange={change}/>
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{stats.map(([name,value]) => <Card key={name}>
      <p className="text-xs text-ink-2">{name}</p><p className="mt-1 text-lg font-semibold tabular">{value}</p>
    </Card>)}</div>
    <div className="grid items-start gap-4 min-[900px]:grid-cols-[1.4fr_1fr]">
    <div className="space-y-4">
    <Chart key={range + today} days={days} target={prefs.targetMinutes}/>
    <Card title="Study balance" subtitle="Time and accuracy for the selected period">
      {SUBJECTS.map(s => {
        const entries = days.map(d => d.subjectStats?.[s.id] || {});
        const minutes = sum(entries,'minutes');
        return <div key={s.id} className="mb-3 space-y-2 text-sm">
          <div className="flex justify-between"><SubjectLabel id={s.id}/><span>{duration(minutes)} · {percent(sum(entries,'correct'),sum(entries,'attempted'))} correct</span></div>
          <ProgressBar value={minutes} max={sum(days,'minutes')} color={s.color} label={s.label + ' share'}/>
        </div>;
      })}
      <p className="text-xs text-ink-2">Current streak {dashboard.data.streak.current} days · Best {dashboard.data.streak.longest} · {sum(days,'practiceDone')} practice sessions</p>
    </Card>
    </div>
    <div className="space-y-4">
    <Card title="Lecture forecast" subtitle="Pace uses the last 14 calendar days. Ideal dates follow the current schedule.">
      {dashboard.data.subjects.map(s => {
        const remaining = plan.data.rows.filter(r => r.subject === s.subject && !r.done && !r.needsConfirmation);
        const end = remaining.map(r => r.date).sort().at(-1);
        return <div key={s.subject} className="mt-3 text-sm">
          <div className="flex justify-between"><SubjectLabel id={s.subject}/><span>{s.totalLectures-s.doneLectures} left</span></div>
          <p className="mt-1 text-xs text-ink-2">Ideal {remaining.some(r => !r.date) ? 'incomplete' : fmtLongDate(end) || '—'} · At {s.pace}/day {fmtLongDate(s.projectedFinish) || '—'} · Need {s.requiredPace ?? '—'}/day</p>
        </div>;
      })}
    </Card>
    <Card className="max-h-[30rem] overflow-y-auto" title="Daily breakdown" subtitle="Lectures · practice · logged time">
      {days.slice().reverse().map(d => <Link key={d.date} to={'/day/' + d.date} className="flex justify-between py-2 text-sm">
        <span>{fmtDate(d.date)} {d.rest && '· Rest'}</span>
        <span>{d.lectures || 0}L · {d.practiceDone || 0}P · {d.minutes == null ? '—' : duration(d.minutes)}</span>
      </Link>)}
    </Card>
    </div>
    </div>
  </div>;
}
