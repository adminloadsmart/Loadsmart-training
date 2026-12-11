import { cn } from '@/lib/utils';
import type { CommonInfoItemProps } from '@/types/components/admin';

/** Small uppercase label over a value, with an optional muted sub-line. */
export function CommonInfoItem({
  label,
  value,
  sub,
  subClassName,
  className,
}: CommonInfoItemProps) {
  return (
    <div className={cn('min-w-0', className)}>
      <div className="text-[11px] font-bold uppercase tracking-[0.06em] text-muted-foreground">
        {label}
      </div>
      <div className="mt-1 text-[13.5px] font-semibold text-foreground">
        {value}
      </div>
      {sub ? (
        <div
          className={cn(
            'mt-0.5 text-[11.5px] text-muted-foreground',
            subClassName
          )}
        >
          {sub}
        </div>
      ) : null}
    </div>
  );
}
