import { useState } from 'react';
import { Link } from 'react-router';
import { useDays, useSessionStats } from '../lib/queries.js';
import { todayStr, addDays, fmtDate, fmtLongDate, isDateStr, duration } from '../lib/dates.js';
import { SUBJECTS, SESSION_TYPES } from '../lib/constants.js';
import { Card, ErrorBox, Loading, ProgressBar, Segmented } from '../components/ui.jsx';

const ranges = [
  { id: '7', label: '7 days' }, { id: '30', label: '30 days' },
  { id: 'month', label: 'This month' }, { id: 'custom', label: 'Custom' },
];
const types = Object.entries(SESSION_TYPES).map(([id,label]) => ({ id, label }));
const distance = (from,to) => (Date.parse(to) - Date.parse(from)) / 86400000;
const countLabel = n => n === 1 ? '1 session' : n + ' sessions';

export function summarize(sessions, from, to) {
  const daily = new Map(), subjects = new Map(), byType = new Map();
  let total = 0;
  function add(group, key, minutes) {
    const row = group.get(key) || { minutes: 0, count: 0 };
    row.minutes += minutes;
    row.count++;
    group.set(key, row);
  }
  for (const s of sessions) {
    total += s.minutes;
    add(daily, distance(from, s.date), s.minutes);
    add(subjects, s.subject, s.minutes);
    add(byType, s.type, s.minutes);
  }
  const days = distance(from, to) + 1;
  // Keep long gaps at zero without drawing a separate SVG element for every empty day.
  const indices = new Set(days <= 14 ? Array.from({ length: days }, (_, i) => i) : [0, days - 1]);
  for (const i of daily.keys()) {
    if (i > 0) indices.add(i - 1);
    indices.add(i);
    if (i < days - 1) indices.add(i + 1);
  }
  const points = [...indices].sort((a,b) => a-b).map(i => ({ i, minutes: 0, count: 0, ...daily.get(i) }));
  return { from, days, daily, points, subjects, byType, total, count: sessions.length,
    perDay: Math.round(total / days), perSession: sessions.length ? Math.round(total / sessions.length) : 0 };
}

const sleepReference = 600;

export function summarizeSleep(logs, from, to) {
  const daily = new Map();
  let night = 0, nap = 0, over = 0;
  for (const { date, sleep } of logs) {
    if (!sleep) continue;
    const minutes = sleep.night + sleep.nap;
    const i = distance(from,date);
    daily.set(i, { i, minutes, ...sleep });
    night += sleep.night;
    nap += sleep.nap;
    if (minutes > sleepReference) over++;
  }
  const average = total => daily.size ? Math.round(total / daily.size) : null;
  return { from, days: distance(from,to)+1, daily, points: [...daily.values()].sort((a,b) => a.i-b.i),
    average: average(night+nap), night: average(night), nap: average(nap), over };
}

function DailyPlot({ stats, title, hours = false, sleep = false }) {
  const [active, select] = useState(null);
  const { from, days, points, daily } = stats;
  const metric = hours ? 'minutes' : 'count';
  const color = sleep ? '#c4b5fd' : hours ? 'var(--color-accent)' : 'var(--color-physics)';
  const peak = points.reduce((max,p) => Math.max(max, p[metric]), 0);
  const step = sleep ? sleepReference / 2 : hours ? Math.ceil(peak / 180) * 60 : Math.ceil(peak / 3);
  const levels = sleep ? Math.max(3, Math.ceil(peak / step)) : 3;
  const x = i => 32 + 312 * (i + 0.5) / days;
  const y = v => 128 - v * 110 / (levels * step);
  const width = Math.max(1, Math.min(26, 210 / days));
  // Start a new segment after unlogged sleep days. Study hours retain their zero baseline.
  const path = points.map((p,n) =>
    (n === 0 || (sleep && points[n-1].i + 1 !== p.i) ? 'M' : 'L') + x(p.i) + ' ' + y(p.minutes)).join(' ');
  const ticks = Math.min(days, days <= 7 ? 7 : 5);
  const index = active ?? days - 1;
  const selected = daily.get(index);
  const date = addDays(from, index);
  const value = selected?.[metric] || 0;
  const detail = sleep && !selected ? 'No entry' : hours ? duration(value) : countLabel(value);

  function inspect(e) {
    const bounds = e.currentTarget.getBoundingClientRect();
    const position = (e.clientX - bounds.left) / bounds.width * 376;
    select(Math.max(0, Math.min(days - 1, Math.floor((position - 32) * days / 312))));
  }
  function navigate(e) {
    const next = { ArrowLeft:index-1, ArrowRight:index+1, ArrowUp:index+1, ArrowDown:index-1, Home:0, End:days-1 }[e.key];
    if (next == null) return;
    e.preventDefault();
    select(Math.max(0, Math.min(days-1,next)));
  }
  return (
    <div className="relative mt-2 cursor-crosshair touch-pan-y rounded-lg" role="slider" tabIndex={0}
      aria-label={title + ' by day'} aria-valuemin={1} aria-valuemax={days} aria-valuenow={index+1}
      aria-valuetext={fmtLongDate(date) + ', ' + detail}
      onKeyDown={navigate} onFocus={() => select(index)} onBlur={() => select(null)}
      onPointerDown={inspect} onPointerMove={inspect} onPointerLeave={e => { if (e.pointerType === 'mouse') select(null); }}>
      <svg className="w-full max-sm:[&_text]:text-[14px]" viewBox="0 0 376 158" aria-hidden="true">
        {Array.from({length:levels+1},(_,n) => <g key={n}>
          <line x1="32" x2="344" y1={y(step*n)} y2={y(step*n)}
            stroke={sleep && step*n === sleepReference ? 'var(--color-ink-2)' : 'var(--color-line)'}
            strokeDasharray={sleep && step*n === sleepReference ? '2 3' : n ? '4 4' : ''}/>
          <text x="25" y={y(step*n)+4} textAnchor="end" fill="var(--color-ink-2)" fontSize="11">
            {hours ? step*n/60 + 'h' : step*n}
          </text>
        </g>)}
        {hours ? <>
          {!sleep && <>
            <defs><linearGradient id="hours-fill" x1="0" y1="0" x2="0" y2="1">
              <stop stopColor={color} stopOpacity=".24"/><stop offset="1" stopColor={color} stopOpacity=".01"/>
            </linearGradient></defs>
            <path d={path + ' V128 H' + x(0) + ' Z'} fill="url(#hours-fill)"/>
          </>}
          <path d={path} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round"/>
          {(sleep || days <= 14) && points.map(p => <circle key={p.i} cx={x(p.i)} cy={y(p.minutes)} r={days <= 14 ? 3.5 : 2} fill={color}/>)}
        </> : points.filter(p => p.count).map(p =>
          <rect key={p.i} x={x(p.i)-width/2} y={y(p.count)} width={width} height={128-y(p.count)} rx={Math.min(width/3,4)} fill={color}/>)}
        {active != null && <g>
          <line x1={x(index)} x2={x(index)} y1="12" y2="128" stroke="var(--color-ink-2)" strokeDasharray="3 3"/>
          {(!sleep || selected) && <circle cx={x(index)} cy={y(value)} r="4" fill="var(--color-page)" stroke={color} strokeWidth="2"/>}
        </g>}
        {Array.from({length:ticks},(_,n) => {
          const i = ticks === 1 ? 0 : Math.round(n*(days-1)/(ticks-1));
          const format = days <= 7 ? {weekday:'short'} : days > 365 ? {month:'short',year:'2-digit'} : {day:'numeric',month:'short'};
          return <text key={i} x={x(i)} y="150" fontSize="11" fill="var(--color-ink-2)" textAnchor="middle">
            {fmtDate(addDays(from,i),format)}
          </text>;
        })}
      </svg>
      {active != null && <div className="pointer-events-none absolute top-0 rounded-lg border border-line bg-page px-2 py-1 text-xs shadow"
        style={index < days/2 ? {right:0} : {left:0}}>{fmtLongDate(date)} · {detail}</div>}
    </div>
  );
}

function DailyChart({ stats, hours = false }) {
  const title = hours ? 'Study hours' : 'Study sessions';
  return <Card title={title}>
    <div className="flex flex-wrap items-baseline justify-between gap-1 tabular">
      <strong className="text-2xl font-semibold tracking-tight">{hours ? duration(stats.total) : stats.count}</strong>
      <span className="text-sm text-ink-2">{hours ? duration(stats.perDay) + ' / day' : duration(stats.perSession) + ' / session'}</span>
    </div>
    <DailyPlot stats={stats} title={title} hours={hours}/>
  </Card>;
}

function SleepReport({ from, to }) {
  const { data, error, refetch } = useDays(from,to);
  if (error) return <ErrorBox error={error} onRetry={refetch}/>;
  if (!data) return <Loading/>;
  const stats = summarizeSleep(data,from,to);
  const count = stats.daily.size;
  if (!count) return <Card title="Sleep">
    <p className="text-sm text-ink-2">No sleep logged for these dates. <Link to="/today" className="underline">Log sleep in Today</Link></p>
  </Card>;
  return <Card title="Sleep">
    <div className="grid items-center gap-3 md:grid-cols-2 md:gap-10">
      <div className="space-y-3 tabular">
        <p className="flex flex-wrap items-baseline gap-x-2">
          <strong className="text-2xl font-semibold tracking-tight text-violet-200">{duration(stats.average)}</strong>
          <span className="text-sm text-ink-2">average across {count} logged {count === 1 ? 'day' : 'days'}</span>
        </p>
        <dl className="space-y-2 text-sm">
          <div className="flex justify-between"><dt>Night average</dt><dd>{duration(stats.night)}</dd></div>
          <div className="flex justify-between"><dt>Nap average</dt><dd>{duration(stats.nap)}</dd></div>
          <div className="flex justify-between border-t border-line pt-2"><dt>Days over 10h</dt><dd>{stats.over} of {count}</dd></div>
        </dl>
      </div>
      <DailyPlot stats={stats} title="Sleep hours" hours sleep/>
    </div>
  </Card>;
}

function Breakdown({ title, rows, values, total }) {
  return <div className="space-y-4">
    <h2 className="font-semibold">{title}</h2>
    {rows.filter(r => values.has(r.id)).map(r => {
      const { count, minutes } = values.get(r.id);
      return <div key={r.id} className="space-y-1.5">
        <div className="flex items-baseline justify-between gap-2 text-sm">
          <span>{r.label}</span>
          <span className="tabular"><span className="mr-3 text-xs text-ink-2">{countLabel(count)}</span>{duration(minutes)}</span>
        </div>
        <ProgressBar value={minutes} max={total} color={r.color || 'var(--color-accent)'} height={5} label={r.label + ' minutes'}/>
      </div>;
    })}
  </div>;
}

function Report({ from, to }) {
  const { data, error, refetch } = useSessionStats(from, to);
  if (error) return <ErrorBox error={error} onRetry={refetch}/>;
  if (!data) return <Loading/>;
  if (!data.length) return <Card className="py-12 text-center">
    <p className="font-medium">No sessions logged for these dates.</p>
    <Link className="mt-2 inline-block text-sm underline" to="/today">Log a session in Today</Link>
  </Card>;
  const stats = summarize(data, from, to);
  return <>
    <div className="grid gap-4 md:grid-cols-2">
      <DailyChart stats={stats} hours/>
      <DailyChart stats={stats}/>
    </div>
    <Card className="grid gap-6 md:grid-cols-2 md:gap-10">
      <Breakdown title="By subject" rows={SUBJECTS} values={stats.subjects} total={stats.total}/>
      <Breakdown title="By type" rows={types} values={stats.byType} total={stats.total}/>
    </Card>
  </>;
}

export default function Analytics() {
  const today = todayStr();
  const [range, setRange] = useState('7');
  const [start, setStart] = useState(() => addDays(today,-6));
  const [end, setEnd] = useState(today);
  const from = range === 'custom' ? start : range === 'month' ? today.slice(0,8)+'01' : addDays(today,1-Number(range));
  const to = range === 'custom' ? end : today;
  const error = !isDateStr(from) || !isDateStr(to) ? 'Choose a start and end date.'
    : from > to ? 'Start date must be on or before the end date.'
    : to > today ? 'Choose dates up to today.' : null;
  return <div className="mx-auto max-w-5xl space-y-4">
    <div className="flex items-center justify-between">
      <h1>Analytics</h1>
      <Link className="text-sm underline" to="/analytics/history">History</Link>
    </div>
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="w-full md:max-w-sm max-sm:[&_button]:flex-auto"><Segmented options={ranges} value={range} onChange={setRange}/></div>
      {range === 'custom' ? <div className="grid w-full grid-cols-2 gap-3 text-sm text-ink-2 md:w-auto">
        <label>From<input className="field mt-1" type="date" max={today} value={start} onChange={e => setStart(e.target.value)}/></label>
        <label>To<input className="field mt-1" type="date" max={today} value={end} onChange={e => setEnd(e.target.value)}/></label>
      </div> : <p className="text-sm text-ink-2">{from === to ? fmtLongDate(to) : fmtLongDate(from) + ' – ' + fmtLongDate(to)}</p>}
    </div>
    {error ? <p role="alert" className="text-sm text-warn">{error}</p> : <>
      <Report key={'study-'+from+to} from={from} to={to}/>
      <SleepReport key={'sleep-'+from+to} from={from} to={to}/>
    </>}
  </div>;
}
