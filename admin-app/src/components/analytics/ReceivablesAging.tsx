import { cn } from '@/lib/utils';
import type { ReceivablesAgingProps } from '@/types/components/analytics';

export function ReceivablesAging({ buckets }: ReceivablesAgingProps) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-muted">
        {buckets.map((bucket) => (
          <div
            key={bucket.id}
            className={bucket.colorClassName}
            style={{ width: `${bucket.percent}%` }}
          />
        ))}
      </div>
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[11.5px] text-muted-foreground">
        {buckets.map((bucket) => (
          <li key={bucket.id} className="flex items-center gap-1.5">
            <span
              className={cn('size-2 rounded-full', bucket.colorClassName)}
            />
            {bucket.label} · {bucket.percent}%
          </li>
        ))}
      </ul>
    </div>
  );
}
