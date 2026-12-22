import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router';
import { ChartLine, BookOpen, CalendarDays, House, LoaderCircle, Settings, SquareCheckBig } from 'lucide-react';
import { subscribeSlow } from '../lib/api.js';
import { useAuth } from '../lib/auth.jsx';

const NAV = [
  { to: '/home', label: 'Home', icon: House },
  { to: '/today', label: 'Today', icon: SquareCheckBig },
  { to: '/schedule', label: 'Schedule', icon: CalendarDays },
  { to: '/syllabus', label: 'Syllabus', icon: BookOpen },
  { to: '/analytics', label: 'Stats', icon: ChartLine },
];

function WakeBanner() {
  const [slow, setSlow] = useState(false);
  useEffect(() => subscribeSlow(setSlow), []);
  if (!slow) return null;
  return (
    <div className="flex items-center justify-center gap-2 bg-surface-2 px-4 py-2 text-xs text-ink-2">
      <LoaderCircle size={14} className="animate-spin" />
      Waking up the server… this can take up to a minute after it has been idle.
    </div>
  );
}

export default function Layout() {
  const { user, isStudent } = useAuth();
  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-20 border-b border-white/10 bg-page/90 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2.5">
            <img src="/logo.svg" alt="" className="h-7 w-7" />
            <span className="font-semibold tracking-tight">JEE Tracker</span>
          </div>
          <Link to="/settings" className="flex items-center gap-1 rounded-full border border-white/10 px-2.5 py-1 text-xs text-ink-2">
            {user?.name} · {isStudent ? 'Student' : 'Mentor'} <Settings size={14}/>
          </Link>
        </div>
        <WakeBanner />
      </header>

      <main className="mx-auto max-w-3xl px-4 pb-28 pt-4">
        <Outlet />
      </main>

      <nav className="pb-safe fixed inset-x-0 bottom-0 z-20 border-t border-white/10 bg-page/95 backdrop-blur">
        <div className="mx-auto grid max-w-3xl grid-cols-5">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium transition-colors ${
                  isActive ? 'text-ink' : 'text-ink-2 hover:text-ink'
                }`
              }
            >
              <Icon size={21} />
              {label}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
