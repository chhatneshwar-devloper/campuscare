import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [integrations, setIntegrations] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sessionMessage, setSessionMessage] = useState('');

  const fetchMe = useCallback(async () => {
    const token = localStorage.getItem('campuscare_token');
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const { data } = await api.get('/auth/me');
      setUser(data.user);
      setIntegrations(data.integrations || null);
    } catch {
      localStorage.removeItem('campuscare_token');
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMe();
    const handleExpired = () => {
      setUser(null);
      setSessionMessage('Your session expired. Please log in again.');
    };
    window.addEventListener('campuscare:session-expired', handleExpired);
    return () => window.removeEventListener('campuscare:session-expired', handleExpired);
  }, [fetchMe]);

  const login = async (email, password) => {
    setSessionMessage('');
    const { data } = await api.post('/auth/login', { email, password });
    localStorage.setItem('campuscare_token', data.token);
    setUser(data.user);
    await fetchMe();
    return data.user;
  };

  const registerStudent = async (payload) => {
    setSessionMessage('');
    const { data } = await api.post('/auth/register', payload);
    localStorage.setItem('campuscare_token', data.token);
    setUser(data.user);
    await fetchMe();
    return data.user;
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // ignore
    }
    localStorage.removeItem('campuscare_token');
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        integrations,
        loading,
        sessionMessage,
        setSessionMessage,
        login,
        registerStudent,
        logout,
        refreshUser: fetchMe,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
