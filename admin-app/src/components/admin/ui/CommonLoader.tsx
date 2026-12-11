import { cn } from '@/lib/utils';
import type { CommonLoaderProps } from '@/types/components/admin';

// The app's one spinner primitive. For list/KPI placeholders use the skeletons
// in CommonSkeleton instead. Compose this into
// CommonLoadingState / TableLoadingState / a button's isLoading prop rather
// than placing it bare; those own the spacing/centering around it.
export function CommonLoader({
  className,
  label = 'Loading',
}: CommonLoaderProps) {
  return (
    <span role="status" className="inline-flex">
      <span
        aria-hidden="true"
        className={cn(
          'size-4 shrink-0 animate-spin rounded-full border-2 border-muted-foreground/25 border-t-primary [animation-duration:0.7s] [animation-timing-function:linear]',
          className
        )}
      />
      <span className="sr-only">{label}</span>
    </span>
  );
}
