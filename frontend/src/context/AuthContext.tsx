'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import api from '@/lib/api';

interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  bio?: string;
  profile_image?: string;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; message?: string }>;
  signup: (data: { name: string; email: string; password: string }) => Promise<{ success: boolean; message?: string }>;
  logout: () => void;
  setUser: (user: User | null) => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const stored = localStorage.getItem('evently_user');
    const token = localStorage.getItem('evently_token');
    if (stored && token) {
      setUser(JSON.parse(stored));
    }
    setLoading(false);
  }, []);

  const login = async (email: string, password: string) => {
    try {
      const { data } = await api.post('/users/login', { email, password });
      localStorage.setItem('evently_token', data.token);
      localStorage.setItem('evently_user', JSON.stringify(data.data));
      setUser(data.data);
      return { success: true };
    } catch (err: any) {
      return { success: false, message: err.response?.data?.detail || 'Login failed' };
    }
  };

  const signup = async (userData: { name: string; email: string; password: string }) => {
    try {
      const { data } = await api.post('/users/signup', userData);
      localStorage.setItem('evently_token', data.token);
      localStorage.setItem('evently_user', JSON.stringify(data.data));
      setUser(data.data);
      return { success: true };
    } catch (err: any) {
      return { success: false, message: err.response?.data?.detail || 'Signup failed' };
    }
  };

  const logout = () => {
    localStorage.removeItem('evently_token');
    localStorage.removeItem('evently_user');
    setUser(null);
    window.location.href = '/';
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, signup, logout, setUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
