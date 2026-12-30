import { Navigate, Outlet } from 'react-router-dom';
import { Skeleton } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';

/**
 * Prevents already-authenticated users from landing back on /login or /signup
 * via direct URL or browser Back navigation.
 */
export function PublicOnlyRoute() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface p-8">
        <div className="w-full max-w-md space-y-3" aria-busy="true" aria-label="Checking session">
          <Skeleton className="h-10 w-2/3 mx-auto" />
          <Skeleton className="h-44 w-full rounded-lg" />
        </div>
      </div>
    );
  }

  if (user) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}
