'use client';

import { X } from 'lucide-react';

import { FILTER_CHIP_LABELS } from '@/data/common/admin-ui';
import { cn } from '@/lib/utils';
import type { CommonFilterChipsProps } from '@/types/components/admin';

// Applied filters under a search bar, each removable on its own.
export function CommonFilterChips({
  chips,
  onRemove,
  onClearAll,
  className,
}: CommonFilterChipsProps) {
  if (chips.length === 0) return null;

  return (
    <div className={cn('flex flex-wrap items-center gap-2', className)}>
      <ul
        aria-label={FILTER_CHIP_LABELS.list}
        className="flex flex-wrap items-center gap-2"
      >
        {chips.map((chip) => (
          <li
            key={`${chip.fieldId}:${chip.value}`}
            className="flex items-center gap-1.5 whitespace-nowrap rounded-full bg-blue-50 px-2.5 py-1 text-[12px] font-semibold text-primary ring-1 ring-inset ring-blue-200"
          >
            {chip.label}
            <button
              type="button"
              onClick={() => onRemove(chip.fieldId, chip.value)}
              aria-label={FILTER_CHIP_LABELS.remove(chip.label)}
              className="flex rounded-full hover:opacity-70"
            >
              <X aria-hidden="true" className="size-3" strokeWidth={2.5} />
            </button>
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={onClearAll}
        className="text-[12px] font-semibold text-muted-foreground hover:text-foreground hover:underline"
      >
        {FILTER_CHIP_LABELS.clearAll}
      </button>
    </div>
  );
}
