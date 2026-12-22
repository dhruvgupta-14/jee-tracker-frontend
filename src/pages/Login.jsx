import { useState } from 'react';
import { ArrowRight, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../lib/auth.jsx';
import { Button } from '../components/ui.jsx';

export default function Login() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [visible, setVisible] = useState(false);
  const [loading, setLoading] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email.trim(), password);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="grid min-h-dvh place-items-center bg-[radial-gradient(ellipse_at_top,#193049,transparent_65%)] p-4">
      <div className="grid w-full max-w-md overflow-hidden rounded-3xl border border-line bg-surface shadow-2xl md:max-w-4xl md:grid-cols-[0.95fr_1.05fr]">
        <div className="relative isolate flex flex-col justify-between overflow-hidden bg-[#122739] p-6 md:p-10">
          <div className="flex items-center gap-3 text-lg font-semibold tracking-tight">
            <img src="/logo.svg" alt="" className="size-10 rounded-xl shadow"/> JEE Tracker
          </div>
          <div className="hidden pb-44 md:block">
            <p className="eyebrow mb-3 mt-12 text-accent">Class 11</p>
            <p className="max-w-xs text-3xl font-semibold tracking-tight">Plan your next study session.</p>
          </div>
          <svg aria-hidden="true" className="absolute inset-x-0 bottom-0 -z-10 w-full translate-y-12 opacity-40 md:translate-y-0 md:opacity-100" viewBox="0 0 400 232" fill="none">
            <defs>
              <pattern id="grid" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="1" fill="#ffffff32"/></pattern>
              <linearGradient id="wash" x2="0" y2="1"><stop stopColor="#55ddbc" stopOpacity=".35"/><stop offset="1" stopColor="#55ddbc" stopOpacity="0"/></linearGradient>
            </defs>
            <path fill="url(#grid)" d="M0 0H400V232H0Z"/>
            <path d="M0 202 65 155 117 165 191 92 249 113 323 42 400 13V233H0" fill="url(#wash)"/>
            <path d="M0 202 65 155 117 165 191 92 249 113 323 42 400 13" stroke="#74e1c5" strokeWidth="3" strokeLinejoin="round"/>
            {[[65,155],[117,165],[191,92],[249,113],[323,42]].map(([cx,cy]) =>
              <circle key={cx} cx={cx} cy={cy} r="5" stroke="#74e1c5" fill="#122739" strokeWidth="3"/>)}
          </svg>
        </div>
        <form onSubmit={submit} className="login-form space-y-5 px-6 py-8 sm:p-10 md:py-16">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Welcome back</h1>
            <p className="mt-1 text-sm text-ink-2">Log in with your student or mentor account.</p>
          </div>
          <label className="block space-y-1.5">
            <span className="text-sm font-medium">Email</span>
            <input
              className="field"
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          <div className="space-y-1.5">
            <label htmlFor="password" className="text-sm font-medium">Password</label>
            <div className="relative">
            <input
              id="password" className="field pr-12"
              type={visible ? 'text' : 'password'}
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
              <button aria-label={visible ? 'Hide password' : 'Show password'} type="button"
                className="icon-button absolute right-1 top-1/2 -translate-y-1/2" onClick={() => setVisible(!visible)}>
                {visible ? <EyeOff size={17}/> : <Eye size={17}/>}
              </button>
            </div>
          </div>
          {error && <p className="text-sm text-[#f07a7b]">{error}</p>}
          <Button type="submit" className="w-full" loading={loading}>
            Log in <ArrowRight size={17}/>
          </Button>
          {loading && <p role="status" className="text-sm text-ink-2">Connecting… The first login may take up to a minute.</p>}
        </form>
      </div>
    </main>
  );
}
