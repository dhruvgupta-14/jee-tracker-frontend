import { useState } from 'react';
import { useAuth } from '../lib/auth.jsx';
import { Button } from '../components/ui.jsx';

export default function Login() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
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
    <div className="flex min-h-dvh items-center justify-center px-5">
      <form onSubmit={submit} className="w-full max-w-sm space-y-5">
        <div className="flex flex-col items-center gap-3 text-center">
          <img src="/logo.svg" alt="" className="h-14 w-14" />
          <div>
            <h1 className="text-xl font-semibold">JEE Prep Tracker</h1>
            <p className="mt-1 text-sm text-ink-2">Log in to continue</p>
          </div>
        </div>

        <div className="space-y-3 rounded-2xl border border-white/10 bg-surface p-5">
          <label className="block space-y-1.5">
            <span className="text-xs text-ink-2">Email</span>
            <input
              className="field"
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-xs text-ink-2">Password</span>
            <input
              className="field"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          {error && <p className="text-sm text-[#f07a7b]">{error}</p>}
          <Button type="submit" className="w-full" loading={loading}>
            Log in
          </Button>
        </div>
        <p className="text-center text-xs text-ink-2">
          The first login after a while can take up to a minute while the free server wakes up.
        </p>
      </form>
    </div>
  );
}
