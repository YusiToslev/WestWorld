import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { api } from '../api/apiClient';
import type { LoginRequest, RegisterRequest, UserProfile } from '../types/auth';

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  isStaff: boolean;
  isAdmin: boolean;
  login: (credentials: LoginRequest) => Promise<UserProfile>;
  register: (formData: RegisterRequest) => Promise<UserProfile>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = async () => {
    try {
      const profile = await api.get<UserProfile>('/auth/me');
      setUser(profile);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void refreshUser();
  }, []);

  const login = async (credentials: LoginRequest): Promise<UserProfile> => {
    const profile = await api.post<UserProfile>('/auth/login', credentials);
    setUser(profile);
    return profile;
  };

  const register = async (formData: RegisterRequest): Promise<UserProfile> => {
    const profile = await api.post<UserProfile>('/auth/register', formData);
    setUser(profile);
    return profile;
  };

  const logout = async (): Promise<void> => {
    await api.post('/auth/logout');
    setUser(null);
  };

  const isStaff = user?.role === 'Administrator' || user?.role === 'Employee';
  const isAdmin = user?.role === 'Administrator';

  return (
    <AuthContext.Provider
      value={{ user, loading, isStaff, isAdmin, login, register, logout, refreshUser }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider.');
  }
  return context;
}