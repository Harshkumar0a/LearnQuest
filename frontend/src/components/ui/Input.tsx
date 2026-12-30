import { forwardRef, type InputHTMLAttributes, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  helperText?: string;
  error?: string;
  rightSlot?: ReactNode;
  labelAction?: ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, id, label, helperText, error, rightSlot, labelAction, ...props }, ref) => {
    const inputId = id ?? props.name;

    return (
      <div className="flex flex-col gap-1.5 w-full">
        {label ? (
          <div className="flex items-center justify-between gap-2">
            <label htmlFor={inputId} className="font-label text-label-lg text-on-surface">
              {label}
            </label>
            {labelAction}
          </div>
        ) : null}
        <div className="relative flex items-center">
          <input
            ref={ref}
            id={inputId}
            className={cn(
              'w-full h-11 rounded-DEFAULT border border-outline-variant bg-surface-container-low px-3.5',
              'font-body text-body-md text-on-surface placeholder:text-on-surface-variant/70',
              'focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-colors duration-state-change',
              rightSlot ? 'pr-11' : '',
              error ? 'border-error focus:ring-error' : '',
              className,
            )}
            {...props}
          />
          {rightSlot ? <div className="absolute right-2 flex items-center">{rightSlot}</div> : null}
        </div>
        {error ? (
          <p className="text-label-md text-error font-body">{error}</p>
        ) : helperText ? (
          <p className="text-label-md text-on-surface-variant font-body">{helperText}</p>
        ) : null}
      </div>
    );
  },
);

Input.displayName = 'Input';
