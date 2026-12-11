import * as React from 'react';

import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';

/** Textarea styled to match the admin Input (same border, radius, ring). */
export const CommonTextarea = React.forwardRef<
  HTMLTextAreaElement,
  React.ComponentProps<'textarea'>
>(({ className, ...props }, ref) => (
  <Textarea
    ref={ref}
    className={cn(
      'min-h-[76px] resize-none rounded-md bg-background text-sm text-foreground focus-visible:ring-2',
      className
    )}
    {...props}
  />
));
CommonTextarea.displayName = 'CommonTextarea';
