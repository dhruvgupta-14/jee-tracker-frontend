import { Link, useSearchParams } from 'react-router';
import { ChevronRight, Search } from 'lucide-react';
import { useChapters, useSchedule, useSettings } from '../lib/queries.js';
import { BRANCH_LABEL, SUBJECT, SUBJECTS } from '../lib/constants.js';
import { fmtLongDate } from '../lib/dates.js';
import { ErrorBox, Loading, ProgressBar, SubjectLabel } from '../components/ui.jsx';

function status(c) {
  if (c.coreComplete) return 'Core done';
  if (c.lecturesDone === c.totalLectures) return 'Practice or notes';
  return c.ongoing ? 'Ongoing' : 'To start';
}

function ChapterRow({ c }) {
  return <li>
    <Link to={'/chapter/' + c.id} className="flex items-center gap-3 px-4 py-3 hover:bg-surface-2">
      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <span className="text-sm font-medium">{c.name}</span>
          <span className="text-xs text-ink-2 tabular">{status(c)} · {c.lecturesDone}/{c.totalLectures}</span>
        </div>
        <ProgressBar value={c.lecturesDone} max={c.totalLectures} color={SUBJECT[c.subject].color} height={4} label={c.name + ' lectures'}/>
      </div>
      <ChevronRight size={16} className="shrink-0 text-ink-2"/>
    </Link>
  </li>;
}

export default function Syllabus() {
  const [params, setParams] = useSearchParams();
  const subject = SUBJECTS.some(s => s.id === params.get('s')) ? params.get('s') : 'physics';
  const { data, error, refetch } = useChapters();
  const plan = useSchedule();
  const { data: settings } = useSettings();
  if (error) return <ErrorBox error={error} onRetry={refetch}/>;
  if (!data) return <Loading/>;
  const query = params.get('q') || '';
  const filter = params.get('filter') || 'All';
  const visible = data.filter(c => c.subject === subject && (filter === 'All' || status(c) === filter) &&
    c.name.toLowerCase().includes(query.trim().toLowerCase()));
  const branches = subject === 'chemistry' ? ['physical','inorganic','organic'] : [''];
  return <div className="mx-auto max-w-3xl space-y-4">
    <header className="flex items-center justify-between">
      <h1>Syllabus</h1>
      <Link to="/baseline" className="text-sm underline">Earlier work</Link>
    </header>
    {settings?.targetDate && <p className="text-sm text-ink-2">Class 11 target · {fmtLongDate(settings.targetDate)}</p>}
    <section aria-label="Estimated lecture completion" className="overflow-hidden rounded-2xl border border-line bg-surface">
      <div className="grid grid-cols-[1fr_auto_1fr] px-3 py-3 text-xs text-ink-2">
        <span>Subject</span><span>Lectures left</span><span className="text-right">Lecture finish</span>
      </div>
      {SUBJECTS.map(s => {
        const left = data.filter(c => c.subject === s.id).reduce((sum,c) => sum + c.totalLectures - c.lecturesDone,0);
        const remaining = plan.data?.rows.filter(r => r.subject === s.id && !r.done);
        const last = remaining?.filter(r => r.date).at(-1);
        return <button key={s.id} aria-pressed={s.id === subject} onClick={() => setParams({s:s.id},{replace:true})}
          className="grid w-full grid-cols-[1fr_auto_1fr] items-center border-t border-line px-3 py-3 text-xs tabular hover:bg-surface-2 aria-pressed:bg-accent/10 aria-pressed:text-accent sm:text-sm">
          <SubjectLabel id={s.id}/><span>{left}</span>
          <span className="text-right">{!left ? 'Done' : last ? fmtLongDate(last.date) : remaining?.some(r=>r.needsConfirmation) ? 'Confirm L1' : '—'}</span>
        </button>;
      })}
    </section>
    {plan.error && <ErrorBox error={plan.error} onRetry={plan.refetch}/>}
    <div className="flex gap-2">
      <label className="relative min-w-0 flex-1">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-2"/>
        <input className="field pl-9 text-sm" type="search" placeholder="Find a chapter" aria-label="Find a chapter"
          value={query} onChange={e => setParams({s:subject,filter,q:e.target.value},{replace:true})}/>
      </label>
      <select aria-label="Chapter status" className="field max-w-[42%] text-sm sm:max-w-44" value={filter}
        onChange={e => setParams({s:subject,filter:e.target.value,q:query},{replace:true})}>
        {['All','Ongoing','To start','Practice or notes','Core done'].map(name => <option key={name}>{name}</option>)}
      </select>
    </div>
    {!visible.length && <p className="py-8 text-center text-sm text-ink-2">No matching chapters.</p>}
    {branches.map(branch => {
      const rows = visible.filter(c => !branch || c.branch === branch);
      return rows.length > 0 && <section key={branch} className="space-y-2">
        <h2 className="px-1 text-sm font-medium text-ink-2">{branch ? BRANCH_LABEL[branch] + ' Chemistry' : SUBJECT[subject].label}</h2>
        <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
          {rows.map(c => <ChapterRow key={c.id} c={c}/>)}
        </ul>
      </section>;
    })}
  </div>;
}
