import { CommonLoader } from '@/components/admin/ui/CommonLoader';
import { cn } from '@/lib/utils';
import type { CommonLoadingStateProps } from '@/types/components/admin';

// Wraps a subtree that isn't ready yet — while isLoading, renders a centered
// spinner in its place; once isLoading flips to false it returns `children`
// unchanged, so callers never need their own `if (isLoading) return ...`.
export function CommonLoadingState({
  isLoading,
  children,
  fullScreen = false,
  label = 'Loading',
  className,
}: CommonLoadingStateProps) {
  if (!isLoading) return children;

  return (
    <div
      className={cn(
        'flex items-center justify-center',
        fullScreen ? 'min-h-screen' : 'min-h-[240px]',
        className
      )}
    >
      <CommonLoader className="size-8" label={label} />
    </div>
  );
}
