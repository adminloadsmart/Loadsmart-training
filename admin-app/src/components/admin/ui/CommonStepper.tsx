import * as React from 'react';
import { Check } from 'lucide-react';

import { cn } from '@/lib/utils';
import type { CommonStepperProps } from '@/types/components/admin';

/** Compact horizontal numbered stepper, e.g. an approval workflow path. */
export function CommonStepper({
  steps,
  activeIndex,
  className,
}: CommonStepperProps) {
  return (
    <ol className={cn('flex items-center gap-2', className)}>
      {steps.map((step, index) => {
        const done = index < activeIndex;
        const active = index === activeIndex;
        return (
          <React.Fragment key={step.id}>
            <li className="flex shrink-0 items-center gap-1.5">
              <span
                className={cn(
                  'flex size-5 items-center justify-center rounded-full text-[10.5px] font-bold',
                  done && 'bg-success text-success-foreground',
                  active && 'bg-primary text-primary-foreground',
                  !done && !active && 'bg-muted text-muted-foreground'
                )}
              >
                {done ? (
                  <Check className="size-3" strokeWidth={3} />
                ) : (
                  index + 1
                )}
              </span>
              <span
                className={cn(
                  'whitespace-nowrap text-[12px] font-semibold',
                  active ? 'text-foreground' : 'text-muted-foreground'
                )}
              >
                {step.label}
              </span>
            </li>
            {index < steps.length - 1 ? (
              <li
                aria-hidden="true"
                className={cn(
                  'h-px min-w-3 flex-1',
                  done ? 'bg-success' : 'bg-border'
                )}
              />
            ) : null}
          </React.Fragment>
        );
      })}
    </ol>
  );
}
