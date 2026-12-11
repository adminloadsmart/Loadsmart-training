import { cn } from '@/lib/utils';
import type { SegmentedProps } from '@/types/components/post-load-form';

/** Segmented toggle (Set a target / Ask for quotes, Yes / No, ...). */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
}: SegmentedProps<T>) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className="inline-flex w-fit gap-1 rounded-xl border border-border bg-background p-1"
    >
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          aria-pressed={value === option.id}
          onClick={() => onChange(option.id)}
          className={cn(
            'rounded-lg px-3.5 py-1.5 text-[12.5px] font-semibold transition-colors',
            value === option.id
              ? 'bg-card text-foreground shadow-sm ring-1 ring-border'
              : 'text-muted-foreground hover:text-foreground'
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
