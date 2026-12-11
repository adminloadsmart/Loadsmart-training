import * as React from 'react';

import { cn } from '@/lib/utils';

const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, type, onClick, ...props }, ref) => (
  <input
    ref={ref}
    type={type}
    onClick={(event) => {
      onClick?.(event);
      // Open the native picker when clicking anywhere on date/time inputs
      if (
        type &&
        ['date', 'datetime-local', 'time', 'month', 'week'].includes(type)
      ) {
        try {
          event.currentTarget.showPicker?.();
        } catch {
          // showPicker can throw if already open or unsupported
        }
      }
    }}
    className={cn(
      'flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm text-foreground shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 [&::-webkit-calendar-picker-indicator]:cursor-pointer',
      className
    )}
    {...props}
  />
));
Input.displayName = 'Input';

export { Input };
