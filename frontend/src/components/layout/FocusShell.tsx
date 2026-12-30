import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ThemeToggle } from '@/components/ui';

export interface FocusShellProps {
  subtitle: string;
  title: string;
  backTo?: string;
  utilitySlot?: ReactNode;
  children: ReactNode;
}

/**
 * Distraction-free shell matching Stitch MCQ Practice & Flashcard Revision screens.
 */
export function FocusShell({
  subtitle,
  title,
  backTo = '/',
  utilitySlot,
  children,
}: FocusShellProps) {
  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      <header className="sticky top-0 z-20 h-16 bg-surface-container-lowest/95 backdrop-blur-sm border-b border-outline-variant px-4 sm:px-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            to={backTo}
            aria-label="Back to dashboard"
            className="inline-flex h-10 w-10 items-center justify-center rounded-DEFAULT text-on-surface hover:bg-surface-container transition-colors"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <div className="min-w-0">
            <p className="font-label text-label-md text-primary truncate">{subtitle}</p>
            <h1 className="font-display text-title-md sm:text-title-lg font-bold text-on-surface truncate">
              {title}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {utilitySlot}
          <ThemeToggle />
        </div>
      </header>

      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-gutter-lg">{children}</main>
    </div>
  );
}
