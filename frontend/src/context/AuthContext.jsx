// Keeps the logged-in user for the whole app.
import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import api, { setCsrf } from '../api/client';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const { i18n } = useTranslation();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const applySession = useCallback((data) => {
    setUser(data.user);
    if (data.csrfToken) setCsrf(data.csrfToken);
    if (data.user && data.user.language) {
      i18n.changeLanguage(data.user.language);
      localStorage.setItem('lang', data.user.language);
    }
  }, [i18n]);

  // On every page load ask the backend: "who am I?" (the cookie answers)
  useEffect(() => {
    api.get('/auth/me')
      .then((res) => applySession(res.data))
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, [applySession]);

  const login = async (email, password) => { const d = (await api.post('/auth/login', { email, password })).data; applySession(d); return d.user; };
  const register = async (form) => { const d = (await api.post('/auth/register', form)).data; applySession(d); return d.user; };
  const onboard = async (role, language) => {
    const res = await api.patch('/auth/onboarding', { role, language });
    setUser(res.data.user);
    i18n.changeLanguage(language);
    localStorage.setItem('lang', language);
  };
  const logout = async () => {
    await api.post('/auth/logout');
    setUser(null);
    setCsrf(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, onboard, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
