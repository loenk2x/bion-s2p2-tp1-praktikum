import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import * as authApi from '../api/auth';
import { setUnauthorizedHandler } from '../api/client';
import { getToken, setToken, clearToken } from '../utils/authStorage';
import { identifyUser, resetIdentity } from '../analytics';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // 'loading' selama token lama diverifikasi ke server. Route terproteksi
  // menunggu status ini supaya tidak sempat menendang user yang sebenarnya
  // masih login hanya karena pemeriksaan belum selesai.
  const [status, setStatus] = useState(getToken() ? 'loading' : 'anonymous');

  const logout = useCallback(() => {
    clearToken();
    setUser(null);
    setStatus('anonymous');
    resetIdentity();
  }, []);

  // Server menolak token (kedaluwarsa atau user sudah dihapus).
  useEffect(() => {
    setUnauthorizedHandler(() => {
      setUser(null);
      setStatus('anonymous');
      resetIdentity();
    });
    return () => setUnauthorizedHandler(null);
  }, []);

  // Pulihkan sesi setelah refresh halaman.
  useEffect(() => {
    if (!getToken()) return undefined;

    let cancelled = false;
    authApi
      .fetchMe()
      .then((me) => {
        if (cancelled) return;
        setUser(me);
        setStatus('authenticated');
        identifyUser(me.id);
      })
      .catch(() => {
        if (cancelled) return;
        clearToken();
        setUser(null);
        setStatus('anonymous');
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const applySession = useCallback((session) => {
    setToken(session.token);
    setUser(session.user);
    setStatus('authenticated');
    // Hanya id akun yang dikirim ke analytics - bukan nama atau email.
    identifyUser(session.user.id);
    return session.user;
  }, []);

  const login = useCallback(
    (credentials) => authApi.login(credentials).then(applySession),
    [applySession]
  );

  const register = useCallback(
    (data) => authApi.register(data).then(applySession),
    [applySession]
  );

  const value = useMemo(
    () => ({
      user,
      status,
      isAuthenticated: status === 'authenticated',
      isAdmin: user?.role === 'admin',
      login,
      register,
      logout,
    }),
    [user, status, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth harus dipakai di dalam AuthProvider');
  return context;
}

export default AuthContext;
