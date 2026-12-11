import { Pip } from '@/components/admin/ui/Pip';
import { CommonSkeleton } from '@/components/admin/ui/CommonSkeleton';
import { cn } from '@/lib/utils';
import type { CommonMetricCardProps } from '@/types/components/admin';

/**
 * KPI card with a status tag, a headline number with an inline note and a
 * label/value footer — e.g. the Tracking desk's queue counters.
 */
export function CommonMetricCard({
  label,
  tag,
  value,
  valueClassName,
  note,
  noteClassName,
  footerLabel,
  footerValue,
  footerValueClassName,
  isLoading = false,
  className,
}: CommonMetricCardProps) {
  return (
    <div
      className={cn(
        'flex flex-col rounded-2xl border border-border bg-card px-5 py-4 shadow-sm',
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <span className="text-[11.5px] font-bold uppercase leading-[1.35] tracking-[0.06em] text-muted-foreground">
          {label}
        </span>
        {tag ? (
          <Pip
            label={tag.label}
            tone={tag.tone}
            dot={false}
            highContrast
            className="rounded-md px-2 py-1 text-[10.5px]"
          />
        ) : null}
      </div>
      {isLoading ? (
        <div className="mt-3 flex h-7 items-center" role="status">
          <CommonSkeleton className="h-6 w-16" />
          <span className="sr-only">Loading {label}</span>
        </div>
      ) : (
        <div className="mt-3 flex items-baseline gap-2">
          <span
            className={cn(
              'font-poppins text-[28px] font-bold leading-none tabular-nums text-foreground',
              valueClassName
            )}
          >
            {value}
          </span>
          {note ? (
            <span
              className={cn(
                'text-[12px] font-medium text-muted-foreground',
                noteClassName
              )}
            >
              {note}
            </span>
          ) : null}
        </div>
      )}
      {(footerLabel || footerValue) && !isLoading ? (
        <div className="mt-auto flex items-end justify-between gap-3 pt-4 text-[12px]">
          <span className="text-muted-foreground">{footerLabel}</span>
          <span
            className={cn(
              'shrink-0 text-right font-semibold text-foreground',
              footerValueClassName
            )}
          >
            {footerValue}
          </span>
        </div>
      ) : null}
    </div>
  );
}
