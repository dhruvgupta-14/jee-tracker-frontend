import { Link } from 'react-router';
import { Check, ChevronRight, CircleAlert, Clock, Flame, MessageSquare, NotebookPen, TrendingDown, TrendingUp } from 'lucide-react';
import { useDashboard } from '../lib/queries.js';
import { useAuth } from '../lib/auth.jsx';
import { SUBJECT, SUBJECTS, STAGES } from '../lib/constants.js';
import { fmtDate, fmtLongDate, hoursSince, timeAgo } from '../lib/dates.js';
import { Badge, Card, Dot, ErrorBox, Loading, ProgressBar, SubjectLabel } from '../components/ui.jsx';
import Heatmap from '../components/Heatmap.jsx';
import { CommentItem } from '../components/Comments.jsx';
import { Guidance } from '../components/Guidance.jsx';
import InstallBanner from '../components/InstallBanner.jsx';

function Stat({ label, value, sub }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-surface p-4">
      <p className="text-xs text-ink-2">{label}</p>
      <p className="mt-1 text-2xl font-semibold tracking-tight">{value}</p>
      {sub && <p className="mt-0.5 text-xs text-ink-2">{sub}</p>}
    </div>
  );
}

function LastActive({ student }) {
  const h = hoursSince(student?.lastActiveAt);
  const tone = h < 24 ? 'good' : h < 72 ? 'warn' : 'bad';
  return (
    <Badge tone={tone} icon={Clock}>
      Last active {timeAgo(student?.lastActiveAt)}
    </Badge>
  );
}

function PaceBadge({ s }) {
  if (s.doneLectures >= s.totalLectures) return <Badge tone="good" icon={Check}>Lectures complete</Badge>;
  if (s.pace === 0) return <Badge tone="bad" icon={CircleAlert}>No lectures in 14 days</Badge>;
  if (s.onTrack === true) return <Badge tone="good" icon={TrendingUp}>On track</Badge>;
  if (s.onTrack === false) return <Badge tone="warn" icon={TrendingDown}>Behind target</Badge>;
  return null;
}

function SubjectCard({ s }) {
  const subj = SUBJECT[s.subject];
  return (
    <Link to={`/syllabus?s=${s.subject}`} className="block rounded-2xl border border-white/10 bg-surface p-4 transition-colors hover:bg-surface-2">
      <div className="flex items-center justify-between gap-2">
        <SubjectLabel id={s.subject} className="font-semibold" />
        <span className="text-2xl font-semibold tracking-tight">{s.chaptersComplete}/{s.chapters} core</span>
      </div>

      <div className="mt-3 space-y-1.5">
        <div className="flex justify-between text-xs text-ink-2">
          <span>Lectures</span>
          <span className="tabular text-ink">
            {s.doneLectures} / {s.totalLectures}
          </span>
        </div>
        <ProgressBar value={s.doneLectures} max={s.totalLectures} color={subj.color} label={`${subj.label} lectures`} />
      </div>

      <div className="mt-3 grid grid-cols-4 gap-2 text-center">
        {STAGES.map((st) => (
          <div key={st.id} className="rounded-lg bg-page px-1 py-1.5">
            <p className="tabular text-sm font-medium">
              {s.stagesDone[st.id]}
              <span className="text-ink-2">/{s.chapters}</span>
            </p>
            <p className="text-[10px] text-ink-2">{st.short}</p>
          </div>
        ))}
      </div>

      {s.currentChapter && (
        <p className="mt-3 text-xs text-ink-2">
          Now: <span className="text-ink">{s.currentChapter.name}</span>{' '}
          <span className="tabular">
            ({s.currentChapter.lecturesDone}/{s.currentChapter.totalLectures})
          </span>
        </p>
      )}

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3 text-xs text-ink-2">
        <span className="tabular">
          Pace <span className="text-ink">{s.pace}</span>/day
          {s.requiredPace !== null && s.doneLectures < s.totalLectures && (
            <>
              {' '}· needs <span className="text-ink">{s.requiredPace}</span>/day
            </>
          )}
          {s.projectedFinish && s.doneLectures < s.totalLectures && (
            <>
              {' '}· finish ≈ <span className="text-ink">{fmtLongDate(s.projectedFinish)}</span>
            </>
          )}
        </span>
        <PaceBadge s={s} />
      </div>
    </Link>
  );
}

export default function Dashboard() {
  const { isStudent } = useAuth();
  const { data, isLoading, error, refetch } = useDashboard();
  if (isLoading) return <Loading />;
  if (error) return <ErrorBox error={error} onRetry={refetch} />;

  const { today, student, streak, overall, subjects, backlog, heatmap, last7, recentComments, targetDate, daysToTarget } = data;
  const lecturesMet = SUBJECTS.filter((s) => today.lecturesBySubject[s.id] >= today.lecturesPerSubject).length;

  return (
    <div className="space-y-4">
      <InstallBanner />

      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1>{student ? `${student.name}'s progress` : 'Progress'}</h1>
          <p className="text-sm text-ink-2">{fmtDate(today.date, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
        </div>
        {student && <LastActive student={student} />}
      </div>

      {/* Headline numbers */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Lectures complete" value={`${overall.completion}%`} sub={`${overall.chapters} chapters`} />
        <Stat label="Lectures watched" value={overall.doneLectures} sub={`of ${overall.totalLectures}`} />
        <Stat
          label="Streak"
          value={
            <span className="inline-flex items-center gap-1.5">
              <Flame size={20} className={streak.current > 0 ? 'text-chemistry' : 'text-ink-2'} />
              {streak.current} {streak.current === 1 ? 'day' : 'days'}
            </span>
          }
          sub={`Best: ${streak.longest}`}
        />
        <Stat
          label="Target"
          value={daysToTarget === null ? '—' : daysToTarget >= 0 ? `${daysToTarget} days` : 'Passed'}
          sub={targetDate ? `by ${fmtLongDate(targetDate)}` : 'Set in Settings'}
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
      <Guidance/>
      {/* Today */}
      <Card
        title="Today"
        subtitle={`${today.lectures} lectures · ${today.practiceDone}/${today.practiceTarget} practice sessions${
          today.practiceMinutes ? ` · ${today.practiceMinutes} min` : ''
        }`}
        action={
          <Link to="/today" className="inline-flex items-center text-sm text-ink-2 hover:text-ink">
            {isStudent ? 'Log' : 'Open'} <ChevronRight size={16} />
          </Link>
        }
      >
        <div className="grid grid-cols-3 gap-2">
          {SUBJECTS.map((s) => {
            const n = today.lecturesBySubject[s.id];
            const met = n >= today.lecturesPerSubject;
            return (
              <div key={s.id} className="rounded-xl bg-page p-3">
                <SubjectLabel id={s.id} short className="text-xs text-ink-2" />
                <p className="mt-1 flex items-center gap-1.5 text-lg font-semibold">
                  <span className="tabular">
                    {n}/{today.lecturesPerSubject}
                  </span>
                  {met && <Check size={16} className="text-good-text" aria-label="Target met" />}
                </p>
              </div>
            );
          })}
        </div>
        <div className="mt-3 space-y-1.5">
          <div className="flex justify-between text-xs text-ink-2">
            <span>Practice sessions</span>
            <span className="tabular text-ink">
              {today.practiceDone} / {today.practiceTarget}
            </span>
          </div>
          <ProgressBar value={today.practiceDone} max={today.practiceTarget} label="Practice sessions today" />
        </div>
        <p className="mt-3 text-xs text-ink-2">
          Lecture target met in {lecturesMet} of 3 subjects.
        </p>
      </Card>

      </div>
      {/* Subjects */}
      <div className="grid gap-4 min-[1200px]:grid-cols-3">
        {subjects.map((s) => (
          <SubjectCard key={s.subject} s={s} />
        ))}
      </div>

      <div className="grid items-start gap-4 min-[900px]:grid-cols-2">
      {/* Activity */}
      <Card title="Activity" subtitle="Lectures + practice sessions per day">
        <Heatmap days={heatmap} />
      </Card>

      {/* Backlog */}
      <Card className="max-h-96 overflow-auto" title="Backlog" subtitle="Lectures finished · practice or short notes pending">
        {backlog.length === 0 ? (
          <p className="text-sm text-ink-2">Nothing pending. 👍</p>
        ) : (
          <ul className="divide-y divide-white/10">
            {backlog.map((b) => (
              <li key={b.id}>
                <Link to={`/chapter/${b.id}`} className="flex items-center justify-between gap-3 py-2.5">
                  <span className="min-w-0">
                    <span className="flex items-center gap-2 text-sm">
                      <Dot color={SUBJECT[b.subject].color} />
                      {b.name}
                    </span>
                    <span className="mt-0.5 block pl-[18px] text-xs text-ink-2">
                      Pending: <span className="text-warn">{b.pending.join(' · ')}</span>
                    </span>
                  </span>
                  <ChevronRight size={16} className="shrink-0 text-ink-2" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {/* Last 7 days */}
      <Card title="Last 7 days">
        <div className="-mx-1 overflow-x-auto">
          <table className="tabular w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-ink-2">
                <th className="px-1 pb-2 font-normal">Day</th>
                {SUBJECTS.map((s) => (
                  <th key={s.id} className="px-1 pb-2 text-center font-normal">
                    <SubjectLabel id={s.id} short />
                  </th>
                ))}
                <th className="px-1 pb-2 text-center font-normal">Practice</th>
                <th className="px-1 pb-2" />
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {last7.map((d) => (
                <tr key={d.date}>
                  <td className="px-1 py-2">
                    <Link to={`/day/${d.date}`} className="hover:underline">
                      {d.date === today.date ? 'Today' : fmtDate(d.date)}
                    </Link>
                  </td>
                  {SUBJECTS.map((s) => (
                    <td key={s.id} className={`px-1 py-2 text-center ${d.lecturesBySubject[s.id] ? '' : 'text-ink-2'}`}>
                      {d.lecturesBySubject[s.id]}
                    </td>
                  ))}
                  <td className={`px-1 py-2 text-center ${d.practiceDone ? '' : 'text-ink-2'}`}>
                    {d.practiceDone}
                    {d.practiceMinutes ? <span className="text-xs text-ink-2"> · {d.practiceMinutes}m</span> : null}
                  </td>
                  <td className="px-1 py-2 text-right">
                    {d.hasNote && <NotebookPen size={14} className="inline text-ink-2" aria-label="Has a day note" />}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Comments */}
      <Card
        title="Recent comments"
        action={<MessageSquare size={16} className="text-ink-2" />}
      >
        {recentComments.length === 0 ? (
          <p className="text-sm text-ink-2">No comments yet. Add one on any day or chapter.</p>
        ) : (
          <ul className="space-y-2">
            {recentComments.map((c) => (
              <li key={c.id}>
                <Link
                  to={c.targetType === 'day' ? `/day/${c.targetId}` : c.targetType === 'chapter' ? `/chapter/${c.targetId}` : '/'}
                  className="block"
                >
                  <CommentItem c={c} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
      </div>
    </div>
  );
}
