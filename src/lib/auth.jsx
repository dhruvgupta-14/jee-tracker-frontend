import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { api, onUnauthorized, session } from './api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const qc = useQueryClient();
  const [user, setUser] = useState(() => (session.token() ? session.user() : null));

  const logout = useCallback(() => {
    session.clear();
    setUser(null);
    qc.clear();
  }, [qc]);

  useEffect(() => {
    onUnauthorized(logout);
  }, [logout]);

  // Refresh the stored user once on start (name/role may have changed).
  useEffect(() => {
    if (!session.token()) return;
    api('/auth/me')
      .then(({ user: u }) => {
        session.saveUser(u);
        setUser(u);
      })
      .catch(() => {});
  }, []);

  const login = useCallback(async (email, password) => {
    const { token, user: u } = await api('/auth/login', { method: 'POST', body: { email, password } });
    session.save(token, u);
    setUser(u);
  }, []);

  const value = useMemo(
    () => ({ user, isStudent: user?.role === 'student', isMentor: user?.role === 'viewer', canEdit: Boolean(user), login, logout }),
    [user, login, logout],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
