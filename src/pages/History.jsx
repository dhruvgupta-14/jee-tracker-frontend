import { useState } from 'react';
import { Link } from 'react-router';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useDays } from '../lib/queries.js';
import { duration, mondayIndex, todayStr } from '../lib/dates.js';
import { Card, ErrorBox, Loading } from '../components/ui.jsx';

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

  const minutes = (data || []).reduce((sum, day) => sum + (day.minutes || 0),0);
  const sessions = (data || []).reduce((sum, day) => sum + (day.sessionCount || 0),0);
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex items-center justify-between">
        <h1>History</h1><Link className="text-sm underline" to="/analytics">Analytics</Link>
      </div>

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
                const total = d?.sessionCount || (d?.minutes || d?.lectures || d?.practiceDone ? 1 : 0);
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
                        {d.minutes ? (d.minutes < 60 ? d.minutes + 'm' : (d.minutes / 60).toFixed(1) + 'h') : '•'}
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
                    aria-label={`${date}: ${d?.sessionCount || 0} sessions, ${d?.minutes || 0} minutes`}
                  >
                    {inner}
                  </Link>
                );
              })}
            </div>
            <p className="mt-4 text-center text-sm text-ink-2 tabular">
              {duration(minutes)} studied · {sessions} timed {sessions === 1 ? 'session' : 'sessions'}
            </p>
          </>
        )}
      </Card>
    </div>
  );
}
