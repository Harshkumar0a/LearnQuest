import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/cn';

type CardVariant = 'elevated' | 'tonal' | 'interactive' | 'hero';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: CardVariant;
  padding?: 'none' | 'sm' | 'md' | 'lg';
  children: ReactNode;
}

const variantClasses: Record<CardVariant, string> = {
  elevated:
    'bg-surface-container-lowest border border-outline-variant shadow-[0_1px_2px_rgba(24,28,28,0.04)]',
  tonal: 'bg-surface-container-low border border-outline-variant',
  interactive:
    'bg-surface-container-lowest border border-outline-variant shadow-[0_1px_2px_rgba(24,28,28,0.04)] hover:border-primary transition-colors duration-state-change cursor-pointer',
  hero: 'bg-primary text-on-primary border border-transparent shadow-sm',
};

const paddingClasses = {
  none: 'p-0',
  sm: 'p-gutter-md',
  md: 'p-gutter-lg',
  lg: 'p-gutter-xl',
};

export function Card({ variant = 'elevated', padding = 'md', className, children, ...props }: CardProps) {
  return (
    <div className={cn('lq-card rounded-lg', variantClasses[variant], paddingClasses[padding], className)} {...props}>
      {children}
    </div>
  );
}
