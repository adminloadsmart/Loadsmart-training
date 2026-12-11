import { cn } from '@/lib/utils';
import type { PostingStepperProps } from '@/types/components/post-as-shipper';

export function PostingStepper({ steps, activeId }: PostingStepperProps) {
  const activeIndex = steps.findIndex((step) => step.id === activeId);

  return (
    <ol className="flex flex-wrap items-center gap-y-2">
      {steps.map((step, index) => {
        const isActive = index === activeIndex;
        const isDone = index < activeIndex;
        return (
          <li
            key={step.id}
            className="flex items-center"
            aria-current={isActive ? 'step' : undefined}
          >
            <span
              className={cn(
                'flex size-5 items-center justify-center rounded-full border text-[11px] font-semibold',
                isActive || isDone
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border bg-card text-muted-foreground'
              )}
            >
              {index + 1}
            </span>
            <span
              className={cn(
                'ml-2 text-[12.5px]',
                isActive
                  ? 'font-semibold text-foreground'
                  : 'text-muted-foreground'
              )}
            >
              {step.label}
            </span>
            {index < steps.length - 1 ? (
              <span
                aria-hidden="true"
                className="mx-3 h-px w-8 bg-border sm:w-14"
              />
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
