import { cn } from '@/lib/cn';

export interface ProgressBarProps {
  value: number;
  max?: number;
  variant?: 'primary' | 'amber' | 'success';
  size?: 'sm' | 'md';
  trackClassName?: string;
  className?: string;
  label?: string;
}

const fillClasses = {
  primary: 'bg-primary',
  amber: 'bg-secondary-container',
  success: 'bg-success',
};

export function ProgressBar({
  value,
  max = 100,
  variant = 'primary',
  size = 'md',
  trackClassName,
  className,
  label,
}: ProgressBarProps) {
  const safeMax = max <= 0 ? 100 : max;
  const clamped = Math.max(0, Math.min(100, Math.round((value / safeMax) * 100)));

  return (
    <div
      className={cn(
        'w-full overflow-hidden rounded-full bg-surface-container-highest',
        size === 'sm' ? 'h-1.5' : 'h-2.5',
        trackClassName,
        className,
      )}
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
    >
      <div
        className={cn(
          'h-full rounded-full transition-all duration-surface-enter ease-surface-enter',
          fillClasses[variant],
        )}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}
