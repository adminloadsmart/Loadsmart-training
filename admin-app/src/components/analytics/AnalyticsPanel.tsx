import { cn } from '@/lib/utils';
import type { AnalyticsPanelProps } from '@/types/components/analytics';

export function AnalyticsPanel({
  title,
  subtitle,
  children,
  className,
}: AnalyticsPanelProps) {
  return (
    <section
      className={cn(
        'flex flex-col rounded-2xl border border-border bg-card shadow-sm',
        className
      )}
    >
      {title || subtitle ? (
        <header className="flex flex-wrap items-center justify-between gap-2 px-6 pb-3 pt-5">
          {title ? (
            <h3 className="font-poppins text-[15px] font-bold text-foreground">
              {title}
            </h3>
          ) : null}
          {subtitle ? (
            <span className="text-[12px] font-medium text-muted-foreground">
              {subtitle}
            </span>
          ) : null}
        </header>
      ) : (
        <div className="pt-6" />
      )}
      {children}
    </section>
  );
}
