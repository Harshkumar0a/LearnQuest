import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { Skeleton } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';

/**
 * Strictly protects every private route with a verified Supabase Auth session.
 * Never allows access based on localStorage flags, usernames, or mock fallbacks.
 */
export function ProtectedRoute() {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface p-8">
        <div className="w-full max-w-md space-y-3" aria-busy="true" aria-label="Verifying session">
          <Skeleton className="h-10 w-2/3 mx-auto" />
          <Skeleton className="h-44 w-full rounded-lg" />
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return <Outlet />;
}
