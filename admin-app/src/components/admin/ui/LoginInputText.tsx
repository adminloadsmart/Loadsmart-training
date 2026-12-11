'use client';

import * as React from 'react';

import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import type { LoginInputTextProps } from '@/types/components/admin';

export const LoginInputText = React.forwardRef<
  HTMLInputElement,
  LoginInputTextProps
>(
  (
    {
      id: providedId,
      label,
      leadingIcon,
      leadingAddon,
      trailingElement,
      helperText,
      error,
      invalid,
      containerClassName,
      inputWrapperClassName,
      labelClassName,
      messageClassName,
      className,
      'aria-describedby': ariaDescribedBy,
      ...props
    },
    ref
  ) => {
    const generatedId = React.useId();
    const id = providedId ?? generatedId;
    const messageId = `${id}-message`;
    const message = error ?? helperText;
    const describedBy = [ariaDescribedBy, message ? messageId : undefined]
      .filter(Boolean)
      .join(' ');

    return (
      <div className={cn('space-y-1.5', containerClassName)}>
        {label && (
          <Label htmlFor={id} className={labelClassName}>
            {label}
          </Label>
        )}

        <div
          className={cn(
            'relative',
            leadingAddon && 'flex items-stretch gap-2',
            inputWrapperClassName
          )}
        >
          {leadingAddon ? (
            <span
              className={cn(
                'flex min-w-14 shrink-0 items-center justify-center rounded-lg border border-input bg-muted px-3 text-sm text-muted-foreground shadow-sm select-none',
                (error || invalid) && 'border-danger'
              )}
              aria-hidden="true"
            >
              {leadingAddon}
            </span>
          ) : null}
          <div className="relative min-w-0 flex-1">
            {leadingIcon && (
              <span className="pointer-events-none absolute top-1/2 left-3 z-10 flex -translate-y-1/2 text-muted-foreground [&_svg]:size-4">
                {leadingIcon}
              </span>
            )}
            <Input
              ref={ref}
              id={id}
              {...props}
              aria-invalid={error || invalid ? true : props['aria-invalid']}
              aria-describedby={describedBy || undefined}
              className={cn(
                'h-11 rounded-lg bg-surface text-sm focus-visible:ring-2 focus-visible:ring-ring/40',
                leadingIcon && 'pl-9',
                trailingElement && 'pr-10',
                (error || invalid) &&
                  'border-danger focus-visible:ring-danger/30',
                className
              )}
            />
            {trailingElement && (
              <span className="absolute top-1/2 right-2 z-10 flex -translate-y-1/2 items-center">
                {trailingElement}
              </span>
            )}
          </div>
        </div>

        {message && (
          <p
            id={messageId}
            role={error ? 'alert' : undefined}
            className={cn(
              'text-xs',
              error
                ? 'font-medium text-danger-foreground'
                : 'text-muted-foreground',
              messageClassName
            )}
          >
            {message}
          </p>
        )}
      </div>
    );
  }
);
LoginInputText.displayName = 'LoginInputText';
