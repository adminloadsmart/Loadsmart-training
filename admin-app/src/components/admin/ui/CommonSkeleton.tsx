import { cn } from '@/lib/utils';
import type {
  CommonSkeletonProps,
  CommonTableSkeletonProps,
} from '@/types/components/admin';

// Varied bar widths so a skeleton table reads as text, not a grid of identical blocks.
const LINE_WIDTHS = ['w-[72%]', 'w-[58%]', 'w-[84%]', 'w-[64%]', 'w-[48%]'];
const SUBLINE_WIDTHS = ['w-[44%]', 'w-[36%]', 'w-[52%]', 'w-[40%]'];

/**
 * Base pulsing placeholder block. Size it with className (h-*, w-*); it takes
 * the theme's muted token so it works in light and dark.
 */
export function CommonSkeleton({ className, ...props }: CommonSkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={cn('animate-pulse rounded-md bg-muted', className)}
      {...props}
    />
  );
}

/**
 * Placeholder rows for a CommonDataTable's tbody while its rows are fetching.
 * Render it as the table's children so headers, column widths and the table's
 * height stay put when the real rows land.
 */
export function CommonTableSkeleton({
  columns,
  rows = 8,
  twoLine = true,
  label = 'Loading',
  className,
  cellClassName,
}: CommonTableSkeletonProps) {
  return (
    <>
      {Array.from({ length: rows }, (_, rowIndex) => (
        <tr key={rowIndex} className={cn('border-t border-border', className)}>
          {Array.from({ length: columns }, (_, colIndex) => {
            const seed = rowIndex + colIndex;
            return (
              <td
                key={colIndex}
                className={cn('px-4 py-3 align-top', cellClassName)}
              >
                <CommonSkeleton
                  className={cn(
                    'h-3.5',
                    LINE_WIDTHS[seed % LINE_WIDTHS.length]
                  )}
                />
                {twoLine ? (
                  <CommonSkeleton
                    className={cn(
                      'mt-2 h-2.5',
                      SUBLINE_WIDTHS[seed % SUBLINE_WIDTHS.length]
                    )}
                  />
                ) : null}
                {rowIndex === 0 && colIndex === 0 ? (
                  <span role="status" className="sr-only">
                    {label}
                  </span>
                ) : null}
              </td>
            );
          })}
        </tr>
      ))}
    </>
  );
}
