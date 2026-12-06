const BASE = (import.meta.env.VITE_API_URL || 'http://localhost:4000').replace(/\/+$/, '').replace(/\/api$/, '');
const TOKEN_KEY = 'jee.token';
const USER_KEY = 'jee.user';

export const session = {
  token: () => localStorage.getItem(TOKEN_KEY),
  user: () => {
    try {
      return JSON.parse(localStorage.getItem(USER_KEY) || 'null');
    } catch {
      return null;
    }
  },
  save(token, user) {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  },
  saveUser(user) {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  },
  clear() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  },
};

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// ---- "Server is waking up" signal (free backend sleeps when idle) ----
let slowCount = 0;
const slowListeners = new Set();
const emitSlow = () => slowListeners.forEach((fn) => fn(slowCount > 0));
export function subscribeSlow(fn) {
  slowListeners.add(fn);
  return () => slowListeners.delete(fn);
}

let unauthorizedHandler = () => {};
export function onUnauthorized(fn) {
  unauthorizedHandler = fn;
}

export async function api(path, { method = 'GET', body } = {}) {
  const token = session.token();
  let markedSlow = false;
  const timer = setTimeout(() => {
    markedSlow = true;
    slowCount++;
    emitSlow();
  }, 3000);

  try {
    let res;
    try {
      res = await fetch(`${BASE}/api${path}`, {
        method,
        headers: {
          ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
    } catch {
      throw new ApiError(0, "Can't reach the server. Check your internet connection.");
    }
    let data = null;
    try {
      data = await res.json();
    } catch {
      /* empty body */
    }
    if (!res.ok) {
      if (res.status === 401 && token) unauthorizedHandler();
      throw new ApiError(res.status, data?.error || `Request failed (${res.status})`);
    }
    return data;
  } finally {
    clearTimeout(timer);
    if (markedSlow) {
      slowCount--;
      emitSlow();
    }
  }
}
