import { useEffect } from 'react';
import { useLocation } from 'wouter';
import { useAuth } from '@/components/auth-provider';

export default function NotFound() {
  const { isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();

  useEffect(() => {
    // If not authenticated and hitting a 404, send to login
    if (!isAuthenticated) {
      setLocation('/login');
    }
  }, [isAuthenticated, setLocation]);

  if (!isAuthenticated) return null;

  return (
    <div className="flex-1 flex flex-col items-center justify-center min-h-[60vh] p-8 text-center">
      <div className="text-9xl font-bold font-heading text-primary/20 select-none">404</div>
      <h2 className="text-2xl font-bold text-white mt-4 mb-2">Page not found</h2>
      <p className="text-muted-foreground mb-8 max-w-md">
        The channel or page you're looking for doesn't exist or has been moved.
      </p>
      <button 
        onClick={() => setLocation('/')}
        className="px-6 py-2.5 bg-secondary text-white font-medium rounded-lg hover:bg-secondary/80 transition-colors"
      >
        Return Home
      </button>
    </div>
  );
}