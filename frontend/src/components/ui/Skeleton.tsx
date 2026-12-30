import { cn } from '@/lib/cn';

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn('animate-pulse rounded-DEFAULT bg-surface-container-high', className)}
      aria-hidden="true"
    />
  );
}
