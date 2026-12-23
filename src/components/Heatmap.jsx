import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { fmtDate } from '../lib/dates.js';

const LEVEL_COLORS = [
  'var(--color-heat-0)',
  'var(--color-heat-1)',
  'var(--color-heat-2)',
  'var(--color-heat-3)',
  'var(--color-heat-4)',
];

// Older dates have only lecture and practice counts.
function level(n) {
  if (n <= 0) return 0;
  if (n <= 2) return 1;
  if (n <= 4) return 2;
  if (n <= 6) return 3;
  return 4;
}

const ROW_LABELS = ['Mon', '', 'Wed', '', 'Fri', '', 'Sun'];

/** GitHub-style activity grid. `days` starts on a Monday and ends today. */
export default function Heatmap({ days }) {
  const scroller = useRef(null);
  const [hover, setHover] = useState(null);

  useEffect(() => {
    if (scroller.current) scroller.current.scrollLeft = scroller.current.scrollWidth;
  }, [days]);

  const weeks = [];
  for (let i = 0; i < days.length; i += 7) weeks.push(days.slice(i, i + 7));
  const info = hover || days[days.length - 1];

  return (
    <div>
      <div className="flex gap-2">
        <div className="grid shrink-0 grid-rows-7 gap-[3px] py-1 text-[10px] leading-[18px] text-ink-2">
          {ROW_LABELS.map((l, i) => (
            <span key={i} className="h-[18px]">
              {l}
            </span>
          ))}
        </div>
        <div ref={scroller} className="min-w-0 flex-1 overflow-x-auto p-1">
          <div className="flex w-max min-w-full gap-[3px]">
            {weeks.map((week, wi) => (
              <div key={wi} className="grid flex-1 grid-rows-7 gap-[3px]">
                {week.map((d) => {
                  const total = d.sessions || d.lectures + d.practice;
                  const description = d.sessions ? d.sessions + ' sessions, ' + d.minutes + ' min'
                    : d.lectures + ' lectures, ' + d.practice + ' practice sessions';
                  const isInfo = info?.date === d.date;
                  return (
                    <button
                      key={d.date}
                      type="button"
                      onMouseEnter={() => setHover(d)}
                      onFocus={() => setHover(d)}
                      onClick={() => setHover(d)}
                      aria-pressed={isInfo}
                      title={fmtDate(d.date) + ' · ' + description}
                      aria-label={fmtDate(d.date) + ' · ' + description}
                      className="heat-cell h-[18px] min-w-[18px] rounded-[4px]"
                      style={{
                        background: LEVEL_COLORS[level(total)],
                        outline: isInfo ? '2px solid var(--color-ink)' : 'none',
                        outlineOffset: 1,
                      }}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-2">
        <span className="tabular">
          {info && (
            <>
              <span className="text-ink">{fmtDate(info.date)}</span> · {info.sessions
                ? info.sessions + ' sessions · ' + info.minutes + ' min'
                : info.lectures + ' lectures · ' + info.practice + ' practice'}
            </>
          )}
        </span>
        <span className="flex items-center gap-1">
          Less
          {LEVEL_COLORS.map((c) => (
            <span key={c} className="h-[10px] w-[10px] rounded-[2px]" style={{ background: c }} />
          ))}
          More
        </span>
      </div>
      {info && <Link className="mt-2 inline-flex items-center py-2 text-sm text-accent" to={'/day/' + info.date}>
        Open {fmtDate(info.date)} →
      </Link>}
    </div>
  );
}
