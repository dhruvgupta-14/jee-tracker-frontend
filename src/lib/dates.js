export const TZ = import.meta.env.VITE_TIMEZONE || 'Asia/Kolkata';

const clock = new Intl.DateTimeFormat('en-GB', {
  timeZone: TZ, hourCycle: 'h23', hour: '2-digit', minute: '2-digit', second: '2-digit',
});
export const clockTime = () => clock.format(new Date());

export function elapsedTime(start, now, startSecond = 0) {
  const seconds = time => {
    const [h, m, s = 0] = time.split(':').map(Number);
    return h * 3600 + m * 60 + s;
  };
  const elapsed = Math.max(0, seconds(now) - seconds(start) - startSecond);
  return [Math.floor(elapsed / 3600), Math.floor(elapsed / 60) % 60, elapsed % 60]
    .map(n => String(n).padStart(2, '0')).join(':');
}

export function todayStr() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

export function addDays(s, n) {
  const d = new Date(`${s}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function isDateStr(s) {
  return /^\d{4}-\d{2}-\d{2}$/.test(s || '') && !Number.isNaN(Date.parse(`${s}T00:00:00Z`)) && addDays(s, 0) === s;
}

/** 0 = Monday ... 6 = Sunday */
export function mondayIndex(s) {
  return (new Date(`${s}T00:00:00Z`).getUTCDay() + 6) % 7;
}

export function fmtDate(s, opts = { weekday: 'short', day: 'numeric', month: 'short' }) {
  if (!s) return '';
  return new Date(`${s}T00:00:00Z`).toLocaleDateString('en-IN', { ...opts, timeZone: 'UTC' });
}

export function fmtLongDate(s) {
  return fmtDate(s, { day: 'numeric', month: 'short', year: 'numeric' });
}

export function duration(minutes) {
  const hours = Math.floor(minutes / 60);
  return hours ? hours + 'h' + (minutes % 60 ? ' ' + minutes % 60 + 'm' : '') : minutes + 'm';
}

export function fmtTime(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', timeZone: TZ });
}

export function timeAgo(iso) {
  if (!iso) return 'never';
  const sec = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (sec < 60) return 'just now';
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min} min ago`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.floor(h / 24);
  return d === 1 ? 'yesterday' : `${d} days ago`;
}

export function hoursSince(iso) {
  if (!iso) return Infinity;
  return (Date.now() - new Date(iso).getTime()) / 3600000;
}
