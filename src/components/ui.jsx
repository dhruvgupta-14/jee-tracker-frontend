import { useEffect, useState } from 'react';
import { Circle, CircleCheck, CircleDot, LoaderCircle, TriangleAlert } from 'lucide-react';
import { SUBJECT } from '../lib/constants.js';

export function Card({ title, subtitle, action, children, className = '' }) {
  return (
    <section className={`panel rounded-2xl border border-line bg-surface p-4 sm:p-5 ${className}`}>
      {(title || action) && (
        <div className="mb-3 flex items-start justify-between gap-3">
          <div className="min-w-0">
            {title && <h2 className="text-base font-semibold">{title}</h2>}
            {subtitle && <p className="mt-1 text-xs leading-relaxed text-ink-2">{subtitle}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function ProgressBar({ value, max = 100, color = 'var(--color-ink)', height = 8, label }) {
  const pct = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  return (
    <div
      className="w-full overflow-hidden rounded-full bg-line"
      style={{ height }}
      role="progressbar"
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
      title={label}
    >
      <div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${pct}%`, background: color }} />
    </div>
  );
}

export function Dot({ color, size = 10 }) {
  return <span className="inline-block shrink-0 rounded-full" style={{ width: size, height: size, background: color }} />;
}

export function SubjectLabel({ id, short = false, className = '' }) {
  const s = SUBJECT[id];
  if (!s) return null;
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <Dot color={s.color} />
      {short ? s.short : s.label}
    </span>
  );
}

const BUTTON = {
  primary: 'bg-accent text-page hover:bg-[#99efd9] disabled:bg-ink-2',
  ghost: 'border border-white/10 bg-transparent text-ink hover:bg-surface-2',
  subtle: 'bg-surface-2 text-ink hover:bg-line',
  danger: 'border border-bad/50 text-ink hover:bg-bad/20',
};

export function Button({ variant = 'primary', size = 'md', className = '', loading, children, ...props }) {
  const sz = size === 'sm' ? 'min-h-9 px-3 py-1.5 text-sm' : 'px-4 py-2.5 text-sm';
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${sz} ${BUTTON[variant]} ${className}`}
      {...props}
      disabled={loading || props.disabled}
    >
      {loading && <LoaderCircle size={16} className="animate-spin" />}
      {children}
    </button>
  );
}

export function Loading({ label = 'Loading…' }) {
  return (
    <div className="flex items-center justify-center gap-2 py-16 text-sm text-ink-2">
      <LoaderCircle size={18} className="animate-spin" /> {label}
    </div>
  );
}

export function ErrorBox({ error, onRetry }) {
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-bad/40 bg-bad/10 p-4 text-sm">
      <TriangleAlert size={18} className="mt-0.5 shrink-0 text-bad" />
      <div className="flex-1">
        <p>{error?.message || 'Something went wrong.'}</p>
        {onRetry && (
          <button className="mt-2 underline underline-offset-4" onClick={onRetry}>
            Try again
          </button>
        )}
      </div>
    </div>
  );
}

const TONE = {
  good: 'border-good/40 text-good-text',
  warn: 'border-warn/40 text-warn',
  bad: 'border-bad/50 text-[#f07a7b]',
  neutral: 'border-white/10 text-ink-2',
};

export function Badge({ tone = 'neutral', icon: Icon, children }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium ${TONE[tone]}`}>
      {Icon && <Icon size={12} />}
      {children}
    </span>
  );
}

export function StageIcon({ status, size = 16 }) {
  if (status === 'done') return <CircleCheck size={size} className="text-good-text" aria-label="Done" />;
  if (status === 'doing') return <CircleDot size={size} className="text-warn" aria-label="In progress" />;
  return <Circle size={size} className="text-ink-2/60" aria-label="Not started" />;
}

export function Segmented({ options, value, onChange, disabled }) {
  return (
    <div className="inline-flex w-full rounded-xl border border-line bg-surface p-1">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          disabled={disabled}
          aria-pressed={value === o.id}
          onClick={() => onChange(o.id)}
          className={`min-h-9 flex-1 rounded-lg px-1.5 py-1.5 text-xs font-medium sm:px-2 sm:text-sm transition-colors ${
            value === o.id ? 'bg-accent/15 text-accent shadow' : 'text-ink-2 hover:text-ink'
          } disabled:cursor-not-allowed`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Textarea with its own Save button; read-only for viewers. */
export function NoteEditor({ value, onSave, readOnly, placeholder, rows = 3, saving }) {
  const [text, setText] = useState(value || '');
  useEffect(() => setText(value || ''), [value]);
  const dirty = text !== (value || '');

  if (readOnly) {
    return value ? (
      <p className="whitespace-pre-wrap text-sm leading-relaxed">{value}</p>
    ) : (
      <p className="text-sm text-ink-2">Nothing written yet.</p>
    );
  }
  return (
    <div className="space-y-2">
      <textarea className="field min-h-20 text-sm" rows={rows} value={text} placeholder={placeholder} onChange={(e) => setText(e.target.value)} />
      {dirty && (
        <div className="flex justify-end gap-2">
          <Button variant="ghost" size="sm" onClick={() => setText(value || '')}>
            Cancel
          </Button>
          <Button size="sm" loading={saving} onClick={() => onSave(text)}>
            Save
          </Button>
        </div>
      )}
    </div>
  );
}

export function NumberInput({ value, onChange, min = 0, max, className = '', ...props }) {
  return (
    <input
      type="number"
      inputMode="numeric"
      className={`field tabular ${className}`}
      value={value}
      min={min}
      max={max}
      onChange={(e) => onChange(e.target.value === '' ? '' : Math.max(min, Number(e.target.value)))}
      {...props}
    />
  );
}
