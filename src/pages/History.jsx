import { useState } from 'react';
import { Link } from 'react-router';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useDays } from '../lib/queries.js';
import { SUBJECTS } from '../lib/constants.js';
import { mondayIndex, todayStr } from '../lib/dates.js';
import { Card, ErrorBox, Loading, SubjectLabel } from '../components/ui.jsx';

const LEVEL_COLORS = ['var(--color-heat-0)', 'var(--color-heat-1)', 'var(--color-heat-2)', 'var(--color-heat-3)', 'var(--color-heat-4)'];
const level = (n) => (n <= 0 ? 0 : n <= 2 ? 1 : n <= 4 ? 2 : n <= 6 ? 3 : 4);

function monthBounds(ym) {
  const [y, m] = ym.split('-').map(Number);
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return { from: `${ym}-01`, to: `${ym}-${String(last).padStart(2, '0')}`, days: last };
}

function shiftMonth(ym, n) {
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1 + n, 1));
  return d.toISOString().slice(0, 7);
}

export default function History() {
  const today = todayStr();
  const thisMonth = today.slice(0, 7);
  const [month, setMonth] = useState(thisMonth);
  const { from, to, days } = monthBounds(month);
  const { data, isLoading, error, refetch } = useDays(from, to);

  const byDate = new Map((data || []).map((d) => [d.date, d]));
  const lead = mondayIndex(from);
  const title = new Date(`${from}T00:00:00Z`).toLocaleDateString('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' });

  const totals = { lectures: 0, practice: 0, minutes: 0, active: 0, bySubject: Object.fromEntries(SUBJECTS.map((s) => [s.id, 0])) };
  for (const d of data || []) {
    totals.lectures += d.lectures;
    totals.practice += d.practiceDone;
    totals.minutes += d.minutes || 0;
    if (d.sessionCount || d.lectures + d.practiceDone > 0) totals.active++;
    for (const s of SUBJECTS) totals.bySubject[s.id] += d.lecturesBySubject[s.id] || 0;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1>History</h1><Link className="text-sm underline" to="/analytics">Analytics</Link>
      </div>

      <div className="grid items-start gap-4 min-[900px]:grid-cols-[1.4fr_1fr]">
      <Card>
        <div className="mb-3 flex items-center justify-between">
          <button className="rounded-xl p-2 text-ink-2 hover:bg-surface-2 hover:text-ink" onClick={() => setMonth(shiftMonth(month, -1))} aria-label="Previous month">
            <ChevronLeft size={18} />
          </button>
          <h2 className="font-semibold">{title}</h2>
          <button
            className="rounded-xl p-2 text-ink-2 hover:bg-surface-2 hover:text-ink disabled:opacity-30"
            onClick={() => setMonth(shiftMonth(month, 1))}
            disabled={month >= thisMonth}
            aria-label="Next month"
          >
            <ChevronRight size={18} />
          </button>
        </div>

        {isLoading && <Loading />}
        {error && <ErrorBox error={error} onRetry={refetch} />}

        {data && (
          <>
            <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] text-ink-2">
              {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
                <span key={i}>{d}</span>
              ))}
            </div>
            <div className="mt-1.5 grid grid-cols-7 gap-1.5">
              {Array.from({ length: lead }, (_, i) => (
                <span key={`b${i}`} />
              ))}
              {Array.from({ length: days }, (_, i) => {
                const date = `${month}-${String(i + 1).padStart(2, '0')}`;
                const d = byDate.get(date);
                const total = d?.sessionCount || (d?.lectures || 0) + (d?.practiceDone || 0);
                const future = date > today;
                const lv = level(total);
                const cls = `flex min-h-11 sm:aspect-square flex-col items-center justify-center rounded-xl text-xs ${
                  date === today ? 'ring-2 ring-ink' : ''
                } ${lv >= 3 ? 'text-page' : 'text-ink'}`;
                const inner = (
                  <>
                    <span className="tabular font-medium">{i + 1}</span>
                    {total > 0 && (
                      <span className={`tabular text-[9px] sm:text-xs ${lv >= 3 ? 'text-page' : 'text-ink'}`}>
                        {d.sessionCount ? (d.minutes / 60).toFixed(1) + 'h' : d.lectures + 'L·' + d.practiceDone + 'P'}
                      </span>
                    )}
                  </>
                );
                return future ? (
                  <span key={date} className={`${cls} opacity-30`} style={{ background: LEVEL_COLORS[0] }}>
                    {inner}
                  </span>
                ) : (
                  <Link
                    key={date}
                    to={`/day/${date}`}
                    className={cls}
                    style={{ background: LEVEL_COLORS[lv] }}
                    aria-label={`${date}: ${d?.lectures || 0} lectures, ${d?.practiceDone || 0} practice sessions, ${d?.minutes || 0} minutes`}
                  >
                    {inner}
                  </Link>
                );
              })}
            </div>
            <p className="mt-3 text-[11px] text-ink-2">L = lectures, P = practice sessions. Tap a day to open it.</p>
          </>
        )}
      </Card>

      {data && (
        <Card title={title + " totals"}>
          <dl className="tabular grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-xl bg-page p-3">
              <dt className="text-xs text-ink-2">Active days</dt>
              <dd className="mt-1 text-lg font-semibold">{totals.active}</dd>
            </div>
            <div className="rounded-xl bg-page p-3">
              <dt className="text-xs text-ink-2">Lectures</dt>
              <dd className="mt-1 text-lg font-semibold">{totals.lectures}</dd>
            </div>
            <div className="rounded-xl bg-page p-3">
              <dt className="text-xs text-ink-2">Practice sessions</dt>
              <dd className="mt-1 text-lg font-semibold">{totals.practice}</dd>
            </div>
            <div className="rounded-xl bg-page p-3">
              <dt className="text-xs text-ink-2">Study time</dt>
              <dd className="mt-1 text-lg font-semibold">{Math.round((totals.minutes / 60) * 10) / 10} h</dd>
            </div>
          </dl>
          <ul className="mt-3 space-y-1.5 text-sm">
            {SUBJECTS.map((s) => (
              <li key={s.id} className="flex justify-between">
                <SubjectLabel id={s.id} />
                <span className="tabular">{totals.bySubject[s.id]} lectures</span>
              </li>
            ))}
          </ul>
        </Card>
      )}
      </div>
    </div>
  );
}
