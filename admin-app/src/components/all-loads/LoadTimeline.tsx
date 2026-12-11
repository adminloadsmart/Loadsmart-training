import {
  TIMELINE_DOT_CLASSES,
  TIMELINE_LABEL_CLASSES,
} from '@/data/all-loads-detail';
import { cn } from '@/lib/utils';
import type { LoadTimelineProps } from '@/types/components/all-loads';

export function LoadTimeline({
  title,
  steps,
  dotClasses = TIMELINE_DOT_CLASSES,
  labelClasses = TIMELINE_LABEL_CLASSES,
}: LoadTimelineProps) {
  return (
    <div>
      <h4 className="text-[11.5px] font-bold uppercase tracking-[0.06em] text-muted-foreground">
        {title}
      </h4>
      <ol className="mt-4 flex flex-col">
        {steps.map((step, index) => (
          <li key={step.id} className="relative flex gap-3 pb-4 last:pb-0">
            {index < steps.length - 1 ? (
              <span
                aria-hidden="true"
                className="absolute left-[5px] top-4 h-full w-px bg-border"
              />
            ) : null}
            <span
              aria-hidden="true"
              className={cn(
                'relative z-10 mt-1 size-[11px] shrink-0 rounded-full',
                dotClasses[step.state]
              )}
            />
            <div>
              <div
                className={cn(
                  'text-[13px] font-semibold leading-tight',
                  labelClasses[step.state]
                )}
              >
                {step.label}
              </div>
              {step.detail ? (
                <div
                  className={cn(
                    'mt-1 text-[11.5px]',
                    step.state === 'overdue'
                      ? 'text-error'
                      : 'text-muted-foreground'
                  )}
                >
                  {step.detail}
                </div>
              ) : null}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
