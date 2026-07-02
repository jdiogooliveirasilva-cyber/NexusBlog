import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { setAuthTokenGetter, UserProfile } from '@workspace/api-client-react';

interface AuthContextType {
  user: UserProfile | null;
  accessToken: string | null;
  setUser: (user: UserProfile | null) => void;
  setAccessToken: (token: string | null) => void;
  logout: () => void;
  isAuthenticated: boolean;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [accessToken, setAccessTokenState] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Keep a ref so the getter closure always has the latest token
  const tokenRef = useRef<string | null>(null);

  // Wire the auth token getter once — custom-fetch will call this before every request
  useEffect(() => {
    setAuthTokenGetter(() => tokenRef.current);
    return () => setAuthTokenGetter(null);
  }, []);

  // On mount, try to restore session via refresh token (httpOnly cookie)
  useEffect(() => {
    async function tryRefresh() {
      try {
        const res = await fetch('/api/auth/refresh', {
          method: 'POST',
          credentials: 'include',
        });
        if (res.ok) {
          const data = await res.json();
          tokenRef.current = data.accessToken;
          setAccessTokenState(data.accessToken);
          setUser(data.user);
        }
      } catch {
        // No valid session — that's fine
      } finally {
        setIsLoading(false);
      }
    }
    tryRefresh();
  }, []);

  const setAccessToken = (token: string | null) => {
    tokenRef.current = token;
    setAccessTokenState(token);
  };

  const logout = async () => {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
      });
    } catch {
      // ignore
    }
    tokenRef.current = null;
    setAccessTokenState(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{
      user,
      accessToken,
      setUser,
      setAccessToken,
      logout,
      isAuthenticated: !!user,
      isLoading,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
