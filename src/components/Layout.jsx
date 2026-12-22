import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigationType } from 'react-router';
import {
  BookOpen, CalendarDays, ChartLine, ClipboardList, History, House,
  ListChecks, LoaderCircle, Settings, SquareCheckBig,
} from 'lucide-react';
import { ActiveTimer } from './FocusTimer.jsx';
import { subscribeSlow } from '../lib/api.js';
import { useAuth } from '../lib/auth.jsx';

const MAIN = [
  ['/home', 'Home', House],
  ['/today', 'Today', SquareCheckBig],
  ['/schedule', 'Schedule', CalendarDays],
  ['/syllabus', 'Syllabus', BookOpen],
  ['/analytics', 'Stats', ChartLine],
];
const MORE = [
  ['/tasks', 'All tasks', ListChecks],
  ['/review', 'Weekly review', ClipboardList],
  ['/history', 'History', History],
];

function Brand() {
  return <Link to="/" className="inline-flex items-center gap-2.5 font-semibold tracking-tight">
    <img src="/logo.svg" alt="" className="size-9 rounded-xl ring-1 ring-line" />
    JEE Tracker
  </Link>;
}

function Account({ user, isStudent }) {
  const role = isStudent ? 'Student' : 'Mentor';
  return <Link to="/settings" aria-label={user.name + ', ' + role + ' settings'}
    className="flex min-w-0 items-center gap-2 rounded-xl p-1.5 text-sm hover:bg-surface-2 lg:p-3">
    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-accent/15 font-semibold text-accent">
      {user.name?.slice(0, 1).toUpperCase()}
    </span>
    <span className="hidden min-w-0 flex-1 sm:block">
      <span className="block max-w-48 truncate font-medium">{user.name}</span>
      <span className="block text-xs text-ink-2">{role}</span>
    </span>
    <Settings size={17} className="shrink-0 text-ink-2"/>
  </Link>;
}

function Destinations({ links, mobile = false }) {
  const { pathname } = useLocation();
  const parent = { chapter: '/syllabus', baseline: '/syllabus', day: '/today',
    ...(mobile && { tasks: '/today', history: '/analytics', review: '/home' }) };
  return links.map(([to, name, Icon]) =>
    <NavLink key={to} to={to} className={({isActive}) =>
      'destination' + (isActive || parent[pathname.split('/')[1]] === to ? ' selected' : '')}>
      <Icon size={20} strokeWidth={1.8} />
      {mobile || name !== 'Stats' ? name : 'Analytics'}
    </NavLink>
  );
}

export default function Layout() {
  const auth = useAuth();
  const [slow, setSlow] = useState(false);
  const { pathname } = useLocation();
  const action = useNavigationType();
  useEffect(() => subscribeSlow(setSlow), []);
  useEffect(() => {
    if (action !== 'POP') window.scrollTo(0, 0);
  }, [pathname, action]);

  const expanded = ['/today','/schedule','/home','/analytics','/syllabus','/baseline','/review','/history'].includes(pathname)
    || pathname.startsWith('/day/') || pathname.startsWith('/chapter/');
  return (
    <div className="min-h-dvh lg:pl-56">
      <a href="#workspace" className="sr-only focus:not-sr-only">Skip to content</a>
      <aside className="fixed inset-y-0 left-0 hidden w-56 flex-col overflow-y-auto border-r border-line bg-surface/60 p-4 lg:flex">
        <div className="px-2 pb-9 pt-3"><Brand /></div>
        <nav aria-label="Workspace" className="space-y-1">
          <p className="eyebrow px-3 pb-2">Class 11</p>
          <Destinations links={MAIN} />
          <p className="eyebrow px-3 pb-2 pt-7">Study tools</p>
          <Destinations links={MORE} />
        </nav>
        <div className="mt-auto pt-6"><Account {...auth}/></div>
      </aside>
      <header className="mobile-top sticky top-0 z-20 flex items-center justify-between border-b border-line bg-page/95 px-4 pb-2 backdrop-blur lg:hidden">
        <Brand />
        <div className="flex items-center gap-2">
          <Link to="/tasks" className="icon-button" aria-label="All tasks"><ListChecks size={20}/></Link>
          <Account {...auth}/>
        </div>
      </header>
      {slow && <p role="status" className="flex items-center justify-center gap-2 bg-surface-2 px-4 py-2 text-xs text-ink-2">
        <LoaderCircle size={14} className="animate-spin" />Connecting to the tracker. This can take a minute.
      </p>}
      <main id="workspace" className={'workspace ' + (expanded ? 'max-w-[1250px]' : 'max-w-3xl')}>
        <ActiveTimer />
        <Outlet />
      </main>
      <nav aria-label="Mobile navigation" className="mobile-nav fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-surface/95 backdrop-blur-xl lg:hidden">
        <Destinations links={MAIN} mobile />
      </nav>
    </div>
  );
}
