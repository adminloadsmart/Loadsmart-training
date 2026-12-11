import { cn } from '@/lib/utils';
import type { ChipProps } from '@/types/components/post-load-form';

/** Pill used for recent customers, saved points, truck options and quick notes. */
export function Chip({ label, selected, onClick }: ChipProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        'inline-flex h-[30px] items-center rounded-full border px-[13px] text-[12.5px] transition-colors',
        selected
          ? 'border-[#2B5CE6] bg-[#EEF3FE] text-[#1E46B8]'
          : 'border-[#CBD5E1] bg-white text-foreground hover:bg-[#F8FAFC]'
      )}
    >
      {label}
    </button>
  );
}
