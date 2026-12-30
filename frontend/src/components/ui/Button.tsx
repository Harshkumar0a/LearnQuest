import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'amber';
type ButtonSize = 'sm' | 'md' | 'lg' | 'icon';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-primary text-on-primary hover:bg-primary-container btn-tactile border border-transparent',
  secondary:
    'bg-surface-container-low text-on-surface border border-outline-variant hover:bg-surface-container',
  ghost:
    'bg-transparent text-on-surface-variant hover:bg-surface-container hover:text-on-surface border border-transparent',
  danger:
    'bg-error text-on-error hover:opacity-90 btn-tactile border border-transparent',
  amber:
    'bg-secondary-container text-on-secondary-container hover:opacity-95 btn-tactile border border-transparent',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'h-9 px-3.5 text-label-md rounded-DEFAULT',
  md: 'h-11 px-4 text-label-lg rounded-DEFAULT',
  lg: 'h-12 px-6 text-label-lg rounded-DEFAULT',
  icon: 'h-10 w-10 rounded-DEFAULT p-0',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', leftIcon, rightIcon, children, type = 'button', ...props }, ref) => {
    return (
      <button
        ref={ref}
        type={type}
        className={cn(
          'lq-btn inline-flex items-center justify-center gap-2 font-label transition-all duration-state-change',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface',
          'disabled:opacity-50 disabled:pointer-events-none select-none whitespace-nowrap',
          variantClasses[variant],
          sizeClasses[size],
          className,
        )}
        {...props}
      >
        {leftIcon ? <span className="shrink-0">{leftIcon}</span> : null}
        {children}
        {rightIcon ? <span className="shrink-0">{rightIcon}</span> : null}
      </button>
    );
  },
);

Button.displayName = 'Button';
