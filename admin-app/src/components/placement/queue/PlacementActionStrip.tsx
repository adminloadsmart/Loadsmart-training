'use client';

import { ACTION_COUNT_CARDS } from '@/data/placement-v2-content';
import { cn } from '@/lib/utils';
import type { ActionCount } from '@/types/placement-v2';
import { CommonSkeleton } from '@/components/admin/ui/CommonSkeleton';

/**
 * The four action cards above the queue (prototype .qk-row): "Reporting within 4 h, no bid at the
 * shipper", "Bids or shipper prices waiting on you", "Memo expiring within 40 min", "Unclaimed
 * loads". Each filters the list; pressing it again clears the filter.
 */
export function PlacementActionStrip({
  counts,
  active,
  onSelect,
  isLoading,
}: {
  counts: Record<ActionCount, number> | undefined;
  active: ActionCount | null;
  onSelect: (next: ActionCount | null) => void;
  isLoading: boolean;
}) {
  return (
    <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
      {ACTION_COUNT_CARDS.map((card) => {
        const on = active === card.id;
        return (
          <button
            key={card.id}
            type="button"
            aria-pressed={on}
            onClick={() => onSelect(on ? null : card.id)}
            className={cn(
              'flex flex-col items-start gap-1 rounded-[15px] border bg-white px-4 py-3.5 text-left shadow-[0_1px_2px_rgba(17,24,39,0.05),0_6px_20px_-6px_rgba(30,58,138,0.08)] transition-colors',
              on
                ? 'border-primary shadow-[0_0_0_3px_#DBEAFE]'
                : 'border-[#E8EDF4] hover:border-[#BFD3F5]'
            )}
          >
            <span className="flex items-center gap-2 font-poppins text-[26px] font-bold leading-[1.1] tabular-nums text-foreground">
              <i className={cn('inline-block size-2 rounded-full', card.dot)} />
              {isLoading ? (
                <CommonSkeleton className="h-7 w-10" />
              ) : (
                (counts?.[card.id] ?? 0)
              )}
            </span>
            <span className="text-[12.5px] font-medium text-[#5C6779]">
              {card.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
