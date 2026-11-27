import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { api, dataOf } from '../lib/api';
const AuthContext = createContext(null);
export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => { try { return JSON.parse(localStorage.getItem('cpr_user')); } catch { return null; } });
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('cpr_token')));
  useEffect(() => { const expired = () => { setUser(null); setLoading(false); }; window.addEventListener('auth:expired', expired); const token = localStorage.getItem('cpr_token'); if (token) api.get('/auth/me').then(r => { const u = dataOf(r); setUser(prev => ({ ...prev, ...u })); localStorage.setItem('cpr_user', JSON.stringify({ ...JSON.parse(localStorage.getItem('cpr_user') || '{}'), ...u })); }).catch(expired).finally(() => setLoading(false)); return () => window.removeEventListener('auth:expired', expired); }, []);
  const establish = (payload) => { localStorage.setItem('cpr_token', payload.token); localStorage.setItem('cpr_user', JSON.stringify(payload.user)); setUser(payload.user); };
  const login = async (body) => establish(dataOf(await api.post('/auth/login', body)));
  const register = async (body) => establish(dataOf(await api.post('/auth/register', body)));
  const logout = () => { localStorage.removeItem('cpr_token'); localStorage.removeItem('cpr_user'); setUser(null); };
  const value = useMemo(() => ({ user, loading, login, register, logout, isAdmin: user?.role === 'admin', canManage: ['admin','staff'].includes(user?.role) }), [user, loading]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export const useAuth = () => useContext(AuthContext);
