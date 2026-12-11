'use client';

import { Input } from '@/components/admin/ui/Input';
import { Label } from '@/components/admin/ui/Label';
import { cn } from '@/lib/utils';
import type { CommonInputTextProps } from '@/types/components/admin';

export function CommonInputText({
  id,
  label,
  wrapperClassName,
  labelClassName,
  error,
  className,
  required = false,
  leadingIcon,
  leadingAddon,
  trailingIcon,
  ...props
}: CommonInputTextProps) {
  // Check if required is explicitly passed or defined inside props
  const isRequired = required;

  return (
    <div className={cn('flex w-full flex-col gap-1.5', wrapperClassName)}>
      <Label
        htmlFor={id}
        className={cn('flex items-center gap-1', labelClassName)}
      >
        <span>{label}</span>
        {isRequired && (
          <span className="text-destructive font-bold" aria-hidden="true">
            *
          </span>
        )}
      </Label>
      <div className={cn(leadingAddon && 'flex items-stretch gap-2')}>
        {leadingAddon ? (
          <span
            className={cn(
              'flex min-w-14 shrink-0 items-center justify-center rounded-xl border border-input bg-muted px-3 text-sm text-muted-foreground shadow-sm select-none',
              error && 'border-destructive'
            )}
            aria-hidden="true"
          >
            {leadingAddon}
          </span>
        ) : null}
        <div className={cn('relative', leadingAddon && 'min-w-0 flex-1')}>
          {leadingIcon ? (
            <span className="pointer-events-none absolute left-3 top-1/2 z-10 flex -translate-y-1/2 text-muted-foreground">
              {leadingIcon}
            </span>
          ) : null}
          <Input
            id={id}
            required={isRequired}
            className={cn(
              error && 'border-destructive focus-visible:ring-destructive',
              leadingIcon && 'pl-9',
              trailingIcon && 'pr-12',
              className
            )}
            aria-invalid={!!error}
            {...props}
          />
          {trailingIcon ? (
            <span className="pointer-events-none absolute right-3 top-1/2 z-10 flex -translate-y-1/2 text-[11.5px] font-semibold text-muted-foreground">
              {trailingIcon}
            </span>
          ) : null}
        </div>
      </div>
      {error ? (
        <span className="text-[11.5px] font-medium text-destructive">
          {error}
        </span>
      ) : null}
    </div>
  );
}
