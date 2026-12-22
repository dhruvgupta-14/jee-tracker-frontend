import { Link, useSearchParams } from 'react-router';
import { ChevronRight, Search } from 'lucide-react';
import { useChapters } from '../lib/queries.js';
import { BRANCH_LABEL, STAGES, SUBJECT, SUBJECTS } from '../lib/constants.js';
import { ErrorBox, Loading, ProgressBar, StageIcon } from '../components/ui.jsx';

function ChapterRow({ c }) {
  const color = SUBJECT[c.subject].color;
  return (
    <li>
      <Link to={`/chapter/${c.id}`} className="flex h-full items-center gap-3 px-4 py-4 transition-colors hover:bg-surface-2">
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <span className="min-w-0 text-sm font-semibold leading-snug">{c.name}</span>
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
  const query = params.get('q') || '';
  const filter = params.get('filter') || 'All';
  const visible = chs.filter(c => {
    const status = c.coreComplete ? 'Complete' : c.ongoing ? 'Ongoing' :
      c.lecturesDone === c.totalLectures ? 'Backlog' : 'To start';
    return (filter === 'All' || status === filter) && c.name.toLowerCase().includes(query.trim().toLowerCase());
  });
  const total = chs.reduce((a, c) => a + c.totalLectures, 0);
  const done = chs.reduce((a, c) => a + c.lecturesDone, 0);

  // Chemistry is grouped into Physical / Inorganic / Organic.
  const groups =
    subject === 'chemistry'
      ? ['physical', 'inorganic', 'organic'].map((b) => ({ title: BRANCH_LABEL[b], items: visible.filter((c) => c.branch === b) }))
      : [{ title: null, items: visible }];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between"><h1>Syllabus</h1>
        <Link to="/baseline" className="shrink-0 rounded-xl border border-line bg-surface px-3 py-2 text-sm font-medium hover:bg-surface-2">Edit earlier work</Link></div>

      <div className="grid grid-cols-3 gap-1 rounded-2xl border border-white/10 bg-surface p-1" role="tablist">
        {SUBJECTS.map((s) => (
          <button
            key={s.id}
            role="tab"
            aria-selected={subject === s.id}
            onClick={() => setParams({ s: s.id }, { replace: true })}
            className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs sm:text-sm font-medium transition-colors ${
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
            <div className="flex flex-wrap justify-between gap-2 text-xs text-ink-2">
              <span>
                All lectures watched in {chs.filter((c) => c.lecturesDone >= c.totalLectures).length}/{chs.length} chapters
              </span>
              <span className="tabular text-ink">
                {done} / {total} lectures
              </span>
            </div>
            <ProgressBar value={done} max={total} color={SUBJECT[subject].color} label="Lectures in this subject" />
          </div>

          <div className="flex gap-2">
            <label className="relative min-w-0 flex-1">
              <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-2"/>
              <input className="field pl-10 text-sm" type="search" placeholder="Find a chapter" aria-label="Find a chapter"
                value={query} onChange={e => setParams({ s: subject, filter, q: e.target.value }, { replace: true })}/>
            </label>
            <select aria-label="Chapter status" value={filter} className="field max-w-32 text-sm"
              onChange={e => setParams({ s: subject, filter: e.target.value, q: query }, { replace: true })}>
              {['All', 'Ongoing', 'To start', 'Backlog', 'Complete'].map(option => <option key={option}>{option}</option>)}
            </select>
          </div>
          {!visible.length && <p className="py-8 text-center text-sm text-ink-2">No matching chapters. <button className="text-accent underline" onClick={() => setParams({ s: subject }, { replace: true })}>Clear filters</button></p>}
          {groups.filter(g => g.items.length).map((g) => (
            <section key={g.title || 'all'} className="space-y-2">
              {g.title && <h2 className="px-1 text-sm font-semibold text-ink-2">{g.title} Chemistry</h2>}
              <ul className="grid gap-3 md:grid-cols-2 [&>li]:overflow-hidden [&>li]:rounded-2xl [&>li]:border [&>li]:border-line [&>li]:bg-surface">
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
