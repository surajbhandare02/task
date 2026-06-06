import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { RootState } from '../store/index.js';
import { setCredentials, logout as reduxLogout } from '../store/authSlice.js';
import { authApi } from '../api/client.js';
import type { User } from '../types/index.js';

interface AuthContextValue {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, name: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const dispatch = useDispatch();
  const user = useSelector((state: RootState) => state.auth.user);
  const token = useSelector((state: RootState) => state.auth.token);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }

    authApi
      .me()
      .then(({ user }) => {
        dispatch(setCredentials({ user, token }));
      })
      .catch(() => {
        dispatch(reduxLogout());
      })
      .finally(() => setLoading(false));
  }, [token, dispatch]);

  useEffect(() => {
    const handleGlobalLogout = () => {
      dispatch(reduxLogout());
    };
    window.addEventListener('auth:logout', handleGlobalLogout);
    return () => {
      window.removeEventListener('auth:logout', handleGlobalLogout);
    };
  }, [dispatch]);

  const login = async (email: string, password: string) => {
    const { user, token } = await authApi.login(email, password);
    dispatch(setCredentials({ user, token }));
  };

  const register = async (email: string, password: string, name: string) => {
    const { user, token } = await authApi.register(email, password, name);
    dispatch(setCredentials({ user, token }));
  };

  const logout = async () => {
    try {
      await authApi.logout();
    } catch (err) {
      console.error('Logout error:', err);
    } finally {
      dispatch(reduxLogout());
    }
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
