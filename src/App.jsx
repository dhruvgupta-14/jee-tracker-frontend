import { Navigate, Route, Routes } from 'react-router';
import { useAuth } from './lib/auth.jsx';
import Layout from './components/Layout.jsx';
import Login from './pages/Login.jsx';
import Day from './pages/Day.jsx';
import Syllabus from './pages/Syllabus.jsx';
import ChapterPage from './pages/Chapter.jsx';
import History from './pages/History.jsx';
import Baseline from './pages/Baseline.jsx';
import Analytics from './pages/Analytics.jsx';
import { WeeklyReview } from './components/Guidance.jsx';
import Tasks from './components/Tasks.jsx';
import Schedule from './pages/Schedule.jsx';
import Settings from './pages/Settings.jsx';

export default function App() {
  const { user } = useAuth();
  if (!user) return <Login />;
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Navigate replace to="/today" />} />
        <Route path="home" element={<Navigate replace to="/today" />} />
        <Route path="analytics" element={<Analytics />} />
        <Route path="review" element={<WeeklyReview />} />
        <Route path="tasks" element={<Tasks full />} />
        <Route path="schedule" element={<Schedule />} />
        <Route path="today" element={<Day />} />
        <Route path="day/:date" element={<Day />} />
        <Route path="syllabus" element={<Syllabus />} />
        <Route path="chapter/:id" element={<ChapterPage />} />
        <Route path="analytics/history" element={<History />} />
        <Route path="history" element={<Navigate replace to="/analytics/history" />} />
        <Route path="baseline" element={<Baseline />} />
        <Route path="settings" element={<Settings />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
