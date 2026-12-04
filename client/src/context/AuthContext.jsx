import { createContext, useContext, useEffect, useState } from 'react';
import api from '../lib/api.js';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true); // true while we check a saved token

  // On page load: if a token is saved, ask the server who we are
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) return setLoading(false);
    api.get('/auth/me')
      .then((res) => setUser(res.data.user))
      .catch(() => localStorage.removeItem('token'))
      .finally(() => setLoading(false));
  }, []);

  const saveSession = (data) => {
    localStorage.setItem('token', data.token);
    setUser(data.user);
    return data.user;
  };

  // role is the choice made on the login screen: customer, agent, branch_admin or super_admin
  const login = async (email, password, role, organization) => saveSession((await api.post('/auth/login', { email, password, role, organization })).data);
  const register = async (form) => saveSession((await api.post('/auth/register', form)).data);
  const registerInstitute = async (form) => saveSession((await api.post('/auth/register-institute', form)).data);
  const logout = () => { localStorage.removeItem('token'); setUser(null); };

  return <AuthContext.Provider value={{ user, loading, login, register, registerInstitute, logout }}>{children}</AuthContext.Provider>;
}
