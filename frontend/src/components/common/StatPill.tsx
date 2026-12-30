import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface StatPillProps {
  icon: ReactNode;
  value: string;
  tone?: 'amber' | 'teal';
  className?: string;
}

export function StatPill({ icon, value, tone = 'teal', className }: StatPillProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 font-mono text-label-md border whitespace-nowrap',
        tone === 'amber'
          ? 'bg-secondary-container/15 text-on-surface border-secondary-container/30'
          : 'bg-surface-variant/70 text-on-surface border-outline-variant/60',
        className,
      )}
    >
      <span className={cn('shrink-0', tone === 'amber' ? 'text-secondary' : 'text-primary')}>
        {icon}
      </span>
      <span>{value}</span>
    </span>
  );
}
