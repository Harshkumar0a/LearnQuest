import { Outlet } from 'react-router-dom';
import { BrandLogo } from '@/components/common';
import { ThemeToggle } from '@/components/ui';

/**
 * Centered authentication layout matching Stitch Login, Signup & Forgot Password screens.
 */
export function AuthShell() {
  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface px-4 sm:px-6 py-6">
      <header className="w-full max-w-2xl mx-auto flex items-center justify-between">
        <BrandLogo to="/login" />
        <ThemeToggle />
      </header>

      <main className="flex-1 flex items-center justify-center py-10">
        <div className="w-full max-w-[440px]">
          <Outlet />
        </div>
      </main>

      <footer className="text-center font-body text-label-md text-on-surface-variant py-2">
        LEARNQUEST · Gamified Study Platform
      </footer>
    </div>
  );
}
