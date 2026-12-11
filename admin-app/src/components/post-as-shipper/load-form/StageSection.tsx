import { Check } from 'lucide-react';

import { cn } from '@/lib/utils';
import type { StageSectionProps } from '@/types/components/post-load-form';

/**
 * One stage of the post-load sheet: a numbered marker on a rail at the left
 * (green with a tick once the stage is complete) and the section on the right.
 */
export function StageSection({
  stage,
  label,
  description,
  required,
  done,
  last,
  children,
}: StageSectionProps) {
  return (
    <section className="relative border-t border-border py-7 pl-[76px] pr-7 first:border-t-0">
      <span
        aria-hidden="true"
        className={cn(
          'absolute left-[24px] top-7 z-10 flex size-8 items-center justify-center rounded-full border text-[13px] font-semibold',
          done
            ? 'border-success bg-success/10 text-success'
            : 'border-border bg-card text-foreground'
        )}
      >
        {done ? <Check className="size-4" /> : (stage ?? '+')}
      </span>
      {!last ? (
        <span
          aria-hidden="true"
          className={cn(
            'absolute bottom-0 left-[39px] top-[60px] w-px',
            done ? 'bg-success/60' : 'bg-border'
          )}
        />
      ) : null}
      <h3 className="font-poppins text-[20px] font-semibold text-foreground">
        {label}
        {required ? (
          <span className="ml-1 text-destructive" aria-hidden="true">
            *
          </span>
        ) : null}
      </h3>
      {description ? (
        <p className="mt-1 text-[13px] text-muted-foreground">{description}</p>
      ) : null}
      <div className="mt-5 flex flex-col gap-5">{children}</div>
    </section>
  );
}
