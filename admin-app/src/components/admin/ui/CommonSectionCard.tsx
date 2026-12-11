import { cn } from '@/lib/utils';
import type { CommonSectionCardProps } from '@/types/components/admin';

/** White content card with an optional title / description / action header. */
export function CommonSectionCard({
  title,
  description,
  action,
  children,
  className,
  bodyClassName,
}: CommonSectionCardProps) {
  const hasHeader = title || description || action;

  return (
    <section
      className={cn(
        'rounded-2xl border border-border bg-card p-5 shadow-sm',
        className
      )}
    >
      {hasHeader ? (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            {title ? (
              <h3 className="font-poppins text-[14.5px] font-bold text-foreground">
                {title}
              </h3>
            ) : null}
            {description ? (
              <p className="mt-1 text-[12.5px] text-muted-foreground">
                {description}
              </p>
            ) : null}
          </div>
          {action ? <div className="shrink-0">{action}</div> : null}
        </div>
      ) : null}
      <div className={bodyClassName}>{children}</div>
    </section>
  );
}
