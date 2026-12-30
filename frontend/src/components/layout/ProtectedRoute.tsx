import { Navigate, Outlet } from 'react-router-dom';
import { Skeleton } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';

/**
 * Protects private routes when live Supabase Auth is active.
 * In local mock mode (`isMockMode === true`), allows immediate dashboard access.
 */
export function ProtectedRoute() {
  const { user, loading, isMockMode } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface p-8">
        <div className="w-full max-w-md space-y-3">
          <Skeleton className="h-10 w-2/3 mx-auto" />
          <Skeleton className="h-44 w-full rounded-lg" />
        </div>
      </div>
    );
  }

  if (!isMockMode && !user) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}
