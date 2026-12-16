import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const res = await api.get('/auth/me');
      setUser(res.data?.data?.user || null);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async (credentials) => {
    const res = await api.post('/auth/login', credentials);
    const loggedUser = res.data?.data?.user || null;
    setUser(loggedUser);
    return loggedUser;
  };

  const adminLogin = async (credentials) => {
    const res = await api.post('/auth/admin/login', credentials);
    const loggedUser = res.data?.data?.user || null;
    setUser(loggedUser);
    return loggedUser;
  };

  const register = async (payload) => {
    const res = await api.post('/auth/register', payload);
    const createdUser = res.data?.data?.user || null;
    setUser(createdUser);
    return res.data?.data;
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      setUser(null);
    }
  };

  const value = {
    user,
    loading,
    isAuthenticated: Boolean(user),
    isAdmin: user?.role === 'admin',
    login,
    adminLogin,
    register,
    logout,
    refreshUser,
    setUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
