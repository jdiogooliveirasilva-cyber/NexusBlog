import { ReactNode, useEffect } from 'react';
import { useAuth } from './auth-provider';
import { useLocation } from 'wouter';

export function ProtectedRoute({ children, requireOwner = false }: { children: ReactNode, requireOwner?: boolean }) {
  const { user, isLoading } = useAuth();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (!isLoading && !user) {
      setLocation('/login');
    } else if (!isLoading && user && requireOwner && user.role !== 'owner') {
      setLocation('/');
    }
  }, [user, isLoading, setLocation, requireOwner]);

  if (isLoading || !user) {
    return <div className="min-h-screen flex items-center justify-center"><div className="animate-pulse w-8 h-8 rounded-full bg-primary/50" /></div>;
  }

  if (requireOwner && user.role !== 'owner') {
    return null;
  }

  return <>{children}</>;
}