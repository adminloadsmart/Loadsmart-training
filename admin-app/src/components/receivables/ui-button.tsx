import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';

import { BUTTON } from '@/data/console-ui';
import { cn } from '@/lib/utils';

// The Tracking and Payables console button, under the names the Receivables screens use.
type Variant =
  'default' | 'outline' | 'ghost' | 'success' | 'destructive-outline';
type Size = 'default' | 'sm' | 'xs';

export const buttonVariants = ({
  variant = 'default',
  size = 'default',
}: { variant?: Variant; size?: Size } = {}) =>
  cn(
    BUTTON.base,
    (variant === 'default' || variant === 'success') && BUTTON.primary,
    variant === 'outline' && BUTTON.outline,
    variant === 'ghost' && BUTTON.ghost,
    variant === 'destructive-outline' && BUTTON.danger,
    // `sm` is the console's full button; `xs` its small one, for rows and cards.
    size === 'xs' && BUTTON.small
  );

export function Button({
  variant,
  size,
  asChild,
  className,
  ...props
}: React.ComponentProps<'button'> & {
  variant?: Variant;
  size?: Size;
  asChild?: boolean;
}) {
  const Component = asChild ? Slot : 'button';
  return (
    <Component
      type={asChild ? undefined : 'button'}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  );
}
