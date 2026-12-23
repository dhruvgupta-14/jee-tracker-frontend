import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import { ArrowLeft, Check, Undo2 } from 'lucide-react';
import { useAuth } from '../lib/auth.jsx';
import { setChapterNote, setLecture, setStage, useApiMutation, useChapter } from '../lib/queries.js';
import { BRANCH_LABEL, STAGE_STATUS, STAGES, SUBJECT } from '../lib/constants.js';
import { fmtLongDate, todayStr } from '../lib/dates.js';
import { Button, Card, ErrorBox, Loading, NoteEditor, NumberInput, ProgressBar, Segmented, StageIcon, SubjectLabel } from '../components/ui.jsx';
import ExamLog from '../components/ExamLog.jsx';
import Comments from '../components/Comments.jsx';

function StageRow({ ch, stage, canEdit }) {
  const st = ch.stages[stage.id];
  const save = useApiMutation(setStage);
  const [done, setDone] = useState(st.doneCount || '');
  const [total, setTotal] = useState(st.totalCount || '');
  useEffect(() => {
    setDone(st.doneCount || '');
    setTotal(st.totalCount || '');
  }, [st.doneCount, st.totalCount]);
  const countsDirty = Number(done || 0) !== st.doneCount || Number(total || 0) !== st.totalCount;
  if (stage.id === 'sheet' && ch.practiceSets?.length) {
    return <div className="space-y-2 py-3 text-sm">
      <div className="flex justify-between"><span>Assigned practice · {st.doneCount}/{st.totalCount}</span>
        <Link className="underline" to="/tasks">Manage tasks</Link></div>
      {ch.practiceSets.map(set => <p className="flex items-center gap-2" key={set.id}>
        <StageIcon status={set.status}/>{set.title}</p>)}
      <p className="text-xs text-ink-2">Your assigned sets determine practice completion while they are listed.</p>
    </div>;
  }
  const statusLabel = STAGE_STATUS.find((s) => s.id === st.status)?.label;

  return (
    <div className="space-y-2 py-3 first:pt-0 last:pb-0">
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-2 text-sm font-medium">
          <StageIcon status={st.status} />
          {stage.label}
        </span>
        <span className="tabular text-xs text-ink-2">
          {stage.counts && st.totalCount > 0 && `${st.doneCount}/${st.totalCount} Qs · `}
          {statusLabel}
        </span>
      </div>
      {canEdit && (
        <>
          <Segmented
            options={STAGE_STATUS}
            value={st.status}
            disabled={save.isPending}
            onChange={(status) => save.mutate({ chapterId: ch.id, stage: stage.id, status })}
          />
          {stage.counts && (
            <div className="flex items-end gap-2">
              <label className="flex-1 space-y-1">
                <span className="text-[11px] text-ink-2">Questions done</span>
                <NumberInput className="text-sm" value={done} onChange={setDone} />
              </label>
              <label className="flex-1 space-y-1">
                <span className="text-[11px] text-ink-2">Total questions</span>
                <NumberInput className="text-sm" value={total} onChange={setTotal} />
              </label>
              <Button
                size="sm"
                variant={countsDirty ? 'primary' : 'subtle'}
                disabled={!countsDirty}
                loading={save.isPending}
                className="h-[42px]"
                onClick={() =>
                  save.mutate({ chapterId: ch.id, stage: stage.id, doneCount: Number(done) || 0, totalCount: Number(total) || 0 })
                }
              >
                Save
              </Button>
            </div>
          )}
        </>
      )}
      {stage.counts && st.totalCount > 0 && (
        <ProgressBar value={st.doneCount} max={st.totalCount} height={5} label={`${stage.label} questions`} />
      )}
      {save.error && <p className="text-xs text-[#f07a7b]">{save.error.message}</p>}
    </div>
  );
}

export default function ChapterPage() {
  const { id } = useParams();
  const { canEdit } = useAuth();
  const { data: ch, isLoading, error, refetch } = useChapter(id);
  const [params] = useSearchParams();
  const [sel, setSel] = useState(() => Number(params.get('lecture')) || null);
  const [watchedOn, setWatchedOn] = useState(todayStr);
  const lec = useApiMutation(setLecture);
  const note = useApiMutation(setChapterNote);

  if (isLoading) return <Loading />;
  if (error) return <ErrorBox error={error} onRetry={refetch} />;

  const subj = SUBJECT[ch.subject];
  const next = ch.lectures.find((l) => !l.done)?.no;
  const selected = sel ? ch.lectures.find((l) => l.no === sel) : null;
  const notedLectures = ch.lectures.filter((l) => l.note);

  return (
    <div className="space-y-4">
      <Link to={`/syllabus?s=${ch.subject}`} className="inline-flex items-center gap-1.5 text-sm text-ink-2 hover:text-ink">
        <ArrowLeft size={16} /> {subj.label}
      </Link>

      <div>
        <p className="text-xs text-ink-2">
          <SubjectLabel id={ch.subject} />
          {ch.branch && ` · ${BRANCH_LABEL[ch.branch]}`} · Class {ch.classLevel}
          {ch.ongoing && ' · Ongoing'}
        </p>
        <h1 className="mt-1 text-xl font-semibold tracking-tight">{ch.name}</h1>
        <div className="mt-3 flex items-center gap-3">
          <ProgressBar value={ch.score} max={100} color={subj.color} label="Chapter completion" />
          <span className="tabular shrink-0 text-sm font-semibold">{ch.score}%</span>
        </div>
        <p className="mt-1 text-xs text-ink-2">Lectures watched · {ch.coreComplete ? 'Core complete' : 'Core requires lectures, practice and short notes'}</p>
      </div>

      <div className="grid items-start gap-4 min-[940px]:grid-cols-2">
      <div className="space-y-4">
      {/* Lectures */}
      <Card
        title="Lectures"
        subtitle={`${ch.lecturesDone} of ${ch.totalLectures} watched · tap a number for details & notes`}
        action={
          canEdit && next ? (
            <Button size="sm" loading={lec.isPending} onClick={() => lec.mutate({ chapterId: ch.id, no: next, done: true, date: todayStr() })}>
              <Check size={15} /> L{next} done
            </Button>
          ) : null
        }
      >
        <div className="grid grid-cols-5 gap-2 min-[390px]:grid-cols-6 sm:grid-cols-8 min-[940px]:grid-cols-6 xl:grid-cols-8">
          {ch.lectures.map((l) => (
            <button
              key={l.no}
              type="button"
              onClick={() => setSel(sel === l.no ? null : l.no)}
              aria-label={`Lecture ${l.no}${l.done ? ', done' : ''}${l.note ? ', has note' : ''}`}
              className={`tabular relative flex aspect-square items-center justify-center rounded-xl text-sm font-medium transition-colors ${
                l.done ? 'text-page font-semibold' : 'bg-page text-ink-2 hover:text-ink'
              }`}
              style={{
                background: l.done ? subj.color : undefined,
                outline: sel === l.no ? '2px solid var(--color-ink)' : 'none',
                outlineOffset: 2,
              }}
            >
              {l.no}
              {l.note && <span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-ink" />}
            </button>
          ))}
        </div>

        {selected && (
          <div className="mt-4 space-y-3 rounded-xl bg-page p-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-sm font-medium">Lecture {selected.no}</p>
                <p className="text-xs text-ink-2">
                  {!selected.done ? 'Not watched yet' : selected.doneOn ? `Watched on ${fmtLongDate(selected.doneOn)}` : 'Watched · date unknown'}
                </p>
              </div>
              {canEdit && (
                <Button
                  size="sm"
                  disabled={!selected.done && !watchedOn}
                  variant={selected.done ? 'ghost' : 'primary'}
                  loading={lec.isPending}
                  onClick={() =>
                    lec.mutate({ chapterId: ch.id, no: selected.no, done: !selected.done, date: selected.done ? todayStr() : watchedOn })
                  }
                >
                  {selected.done ? (
                    <>
                      <Undo2 size={14} /> Mark not done
                    </>
                  ) : (
                    <>
                      <Check size={14} /> Mark done
                    </>
                  )}
                </Button>
              )}
            </div>
            {canEdit && !selected.done && <label className="flex flex-wrap items-center gap-2 text-sm text-ink-2">
              Watched on
              <input type="date" className="field max-w-48" value={watchedOn} max={todayStr()}
                onChange={e => setWatchedOn(e.target.value)}/>
            </label>}
            <NoteEditor key={selected.no}
              value={selected.note}
              readOnly={!canEdit}
              saving={lec.isPending}
              rows={2}
              placeholder="Note for this lecture (doubts, key points…)"
              onSave={(text) => lec.mutate({ chapterId: ch.id, no: selected.no, note: text })}
            />
          </div>
        )}
        {lec.error && <p className="mt-2 text-xs text-[#f07a7b]">{lec.error.message}</p>}
      </Card>

      {/* Stages */}
      <Card title="Chapter milestones" subtitle={ch.lecturesDone === ch.totalLectures && ch.stages.shortNotes.status !== 'done' ? 'All lectures watched. Prepare your short notes.' : ''}>
        <div className="divide-y divide-white/10">
          {STAGES.map((s) => (
            <StageRow key={ch.id + s.id} ch={ch} stage={s} canEdit={canEdit} />
          ))}
        </div>
      </Card>

      </div>
      <div className="space-y-4">
      <ExamLog key={ch.id} chapter={ch}/>
      {/* Chapter note */}
      <Card title="Chapter notes" subtitle="Anything about this chapter: weak topics, formulas, doubts">
        <NoteEditor key={ch.id}
          value={ch.note}
          readOnly={!canEdit}
          saving={note.isPending}
          rows={4}
          onSave={(text) => note.mutate({ chapterId: ch.id, note: text })}
        />
      </Card>

      {notedLectures.length > 0 && (
        <Card title="Lecture notes">
          <ul className="space-y-2">
            {notedLectures.map((l) => (
              <li key={l.no} className="rounded-xl bg-page px-3 py-2.5 text-sm">
                <p className="mb-0.5 text-xs text-ink-2">Lecture {l.no}</p>
                <p className="whitespace-pre-wrap">{l.note}</p>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Comments key={'comments-' + ch.id} targetType="chapter" targetId={ch.id} />
      </div>
      </div>
    </div>
  );
}
