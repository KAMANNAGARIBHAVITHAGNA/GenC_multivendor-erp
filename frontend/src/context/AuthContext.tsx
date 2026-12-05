import React, { createContext, useContext, useState, useEffect } from 'react';
import { UserInfo, authApi } from '@/api/auth.api';

interface AuthContextType {
  user: UserInfo | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserInfo | null>(() => {
    const cached = localStorage.getItem('genc_user');
    if (cached) {
      try {
        return JSON.parse(cached);
      } catch {
        return null;
      }
    }
    return null;
  });

  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    const validateAuthOnMount = async () => {
      const token = localStorage.getItem('genc_access_token');
      if (!token) {
        setUser(null);
        setIsLoading(false);
        return;
      }

      try {
        // Validate and rotate token with server via httpOnly refresh cookie
        const res = await authApi.refresh();
        if (res?.data?.accessToken) {
          localStorage.setItem('genc_access_token', res.data.accessToken);
        }
      } catch {
        // If refresh fails (expired cookie/revoked session), clear invalid cache
        localStorage.removeItem('genc_access_token');
        localStorage.removeItem('genc_user');
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    };

    validateAuthOnMount();

    // Listen for automatic logout events triggered by 401s in axios interceptor
    const handleLogoutEvent = () => {
      setUser(null);
    };

    window.addEventListener('genc_logout', handleLogoutEvent);
    return () => window.removeEventListener('genc_logout', handleLogoutEvent);
  }, []);

  const login = async (email: string, password: string) => {
    const res = await authApi.login({ email, password });
    if (res?.data) {
      const { accessToken, user: userData } = res.data;
      localStorage.setItem('genc_access_token', accessToken);
      localStorage.setItem('genc_user', JSON.stringify(userData));
      setUser(userData);
    }
  };

  const logout = async () => {
    try {
      await authApi.logout();
    } finally {
      setUser(null);
      localStorage.removeItem('genc_access_token');
      localStorage.removeItem('genc_user');
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};
