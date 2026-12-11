import { CommonLoader } from '@/components/admin/ui/CommonLoader';
import { cn } from '@/lib/utils';
import type { TableLoadingStateProps } from '@/types/components/admin';

// Placeholder for a CommonDataTable that's still fetching its rows — sized
// to match a table's own footprint (bordered box, min-h-[400px]) so the page
// doesn't jump once real rows land. Render this and the table as mutually
// exclusive siblings (if/else), never the table with an empty array while
// loading — that flashes the table's own "no results" empty state first.
export function TableLoadingState({
  label = 'Loading',
  className,
}: TableLoadingStateProps) {
  return (
    <div
      className={cn(
        'flex min-h-[400px] items-center justify-center rounded-2xl border border-border bg-card shadow-sm',
        className
      )}
    >
      <CommonLoader className="size-8" label={label} />
    </div>
  );
}
