'use client';

import { cn } from '@/lib/utils';
import type { CommonChoiceCardsProps } from '@/types/components/admin';

/** Single-select option cards (radio group) with a label and description. */
export function CommonChoiceCards<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  className,
}: CommonChoiceCardsProps<T>) {
  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className={cn('grid grid-cols-1 gap-2.5 sm:grid-cols-3', className)}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(option.value)}
            className={cn(
              'flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              selected
                ? 'border-primary bg-primary/5'
                : 'border-border bg-card hover:bg-muted'
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                'mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border',
                selected ? 'border-primary' : 'border-muted-foreground/40'
              )}
            >
              {selected ? (
                <span className="size-2 rounded-full bg-primary" />
              ) : null}
            </span>
            <span className="min-w-0">
              <b className="block text-[13px] font-semibold text-foreground">
                {option.label}
              </b>
              {option.description ? (
                <span className="mt-0.5 block text-[11.5px] text-muted-foreground">
                  {option.description}
                </span>
              ) : null}
            </span>
          </button>
        );
      })}
    </div>
  );
}
