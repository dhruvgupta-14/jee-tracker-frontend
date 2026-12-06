import { useEffect, useState } from 'react';
import { Download, X } from 'lucide-react';
import { canInstall, isStandalone, promptInstall, subscribeInstall } from '../lib/install.js';

const DISMISS_KEY = 'jee.installDismissed';

/** Shows an "Install app" button on Android Chrome when the app isn't installed yet. */
export default function InstallBanner({ always = false }) {
  const [available, setAvailable] = useState(canInstall());
  const [dismissed, setDismissed] = useState(() => localStorage.getItem(DISMISS_KEY) === '1');
  useEffect(() => subscribeInstall(setAvailable), []);

  if (isStandalone() || !available || (dismissed && !always)) return null;
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-surface p-3">
      <Download size={18} className="shrink-0 text-ink-2" />
      <p className="flex-1 text-sm">Install the app on this phone for one-tap access.</p>
      <button onClick={promptInstall} className="rounded-lg bg-ink px-3 py-1.5 text-sm font-medium text-page">
        Install
      </button>
      {!always && (
        <button
          onClick={() => {
            localStorage.setItem(DISMISS_KEY, '1');
            setDismissed(true);
          }}
          className="text-ink-2"
          aria-label="Dismiss"
        >
          <X size={16} />
        </button>
      )}
    </div>
  );
}
