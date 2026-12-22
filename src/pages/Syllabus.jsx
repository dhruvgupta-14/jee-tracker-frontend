import { Link, useSearchParams } from 'react-router';
import { ChevronRight } from 'lucide-react';
import { useChapters } from '../lib/queries.js';
import { BRANCH_LABEL, STAGES, SUBJECT, SUBJECTS } from '../lib/constants.js';
import { ErrorBox, Loading, ProgressBar, StageIcon } from '../components/ui.jsx';

function ChapterRow({ c }) {
  const color = SUBJECT[c.subject].color;
  return (
    <li>
      <Link to={`/chapter/${c.id}`} className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-surface-2">
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex items-baseline justify-between gap-2">
            <span className="truncate text-sm font-medium">{c.name}</span>
            <span className="tabular shrink-0 text-xs text-ink-2">
              {c.lecturesDone}/{c.totalLectures} lec · <span className="text-ink">{c.coreComplete ? "Core done" : c.ongoing ? "Active" : "Core pending"}</span>
            </span>
          </div>
          <ProgressBar value={c.lecturesDone} max={c.totalLectures} color={color} height={5} label={`${c.name} lectures`} />
          <div className="flex flex-wrap gap-x-3 gap-y-1">
            {STAGES.map((s) => (
              <span key={s.id} className="inline-flex items-center gap-1 text-[11px] text-ink-2">
                <StageIcon status={c.stages[s.id].status} size={13} />
                {s.short}
              </span>
            ))}
          </div>
        </div>
        <ChevronRight size={16} className="shrink-0 text-ink-2" />
      </Link>
    </li>
  );
}

export default function Syllabus() {
  const [params, setParams] = useSearchParams();
  const subject = SUBJECT[params.get('s')] ? params.get('s') : 'physics';
  const { data, isLoading, error, refetch } = useChapters();

  const chs = (data || []).filter((c) => c.subject === subject).sort((a, b) => a.order - b.order);
  const total = chs.reduce((a, c) => a + c.totalLectures, 0);
  const done = chs.reduce((a, c) => a + c.lecturesDone, 0);

  // Chemistry is grouped into Physical / Inorganic / Organic.
  const groups =
    subject === 'chemistry'
      ? ['physical', 'inorganic', 'organic'].map((b) => ({ title: BRANCH_LABEL[b], items: chs.filter((c) => c.branch === b) }))
      : [{ title: null, items: chs }];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between"><h1 className="text-xl font-semibold">Syllabus</h1>
        <Link to="/baseline" className="text-sm underline">Edit earlier work</Link></div>

      <div className="grid grid-cols-3 gap-1 rounded-2xl border border-white/10 bg-surface p-1" role="tablist">
        {SUBJECTS.map((s) => (
          <button
            key={s.id}
            role="tab"
            aria-selected={subject === s.id}
            onClick={() => setParams({ s: s.id }, { replace: true })}
            className={`flex items-center justify-center gap-2 rounded-xl py-2 text-sm font-medium transition-colors ${
              subject === s.id ? 'bg-surface-2 text-ink' : 'text-ink-2'
            }`}
          >
            <span className="h-2 w-2 rounded-full" style={{ background: s.color }} />
            {s.label}
          </button>
        ))}
      </div>

      {isLoading && <Loading />}
      {error && <ErrorBox error={error} onRetry={refetch} />}

      {data && (
        <>
          <div className="space-y-1.5 px-1">
            <div className="flex justify-between text-xs text-ink-2">
              <span>
                All lectures watched in {chs.filter((c) => c.lecturesDone >= c.totalLectures).length}/{chs.length} chapters
              </span>
              <span className="tabular text-ink">
                {done} / {total} lectures
              </span>
            </div>
            <ProgressBar value={done} max={total} color={SUBJECT[subject].color} label="Lectures in this subject" />
          </div>

          {groups.map((g) => (
            <section key={g.title || 'all'} className="space-y-2">
              {g.title && <h2 className="px-1 text-sm font-semibold text-ink-2">{g.title} Chemistry</h2>}
              <ul className="divide-y divide-white/10 overflow-hidden rounded-2xl border border-white/10 bg-surface">
                {g.items.map((c) => (
                  <ChapterRow key={c.id} c={c} />
                ))}
              </ul>
            </section>
          ))}
        </>
      )}
    </div>
  );
}
