import { GraduationCap } from 'lucide-react';
import { Link } from 'react-router-dom';
import { cn } from '@/lib/cn';

export function BrandLogo({ to = '/', className }: { to?: string; className?: string }) {
  return (
    <Link
      to={to}
      className={cn(
        'inline-flex items-center gap-2.5 rounded-DEFAULT focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
        className,
      )}
    >
      <span className="inline-flex h-10 w-10 items-center justify-center rounded-DEFAULT bg-primary text-on-primary shadow-sm">
        <GraduationCap className="h-5 w-5" aria-hidden="true" />
      </span>
      <span className="font-display text-title-lg font-bold tracking-tight text-on-surface">
        LEARNQUEST
      </span>
    </Link>
  );
}
