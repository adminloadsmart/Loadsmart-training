'use client';

import { CommonSkeleton } from '@/components/admin/ui/CommonSkeleton';
import { cn } from '@/lib/utils';
import type { CommonTabsProps } from '@/types/components/admin';

const VARIANT_CLASSES = {
  pill: {
    root: 'rounded-2xl gap-1 bg-background border border-border p-1.5',
    item: 'rounded-xl px-3.5 py-2',
    active:
      'bg-card text-foreground shadow-[0_1px_3px_rgba(15,23,42,0.12)] ring-1 ring-border',
    idle: 'text-muted-foreground hover:text-foreground',
  },
  underline: {
    root: 'gap-5 border-b border-border',
    item: '-mb-px border-b-2 px-0.5 pb-2.5 pt-1',
    active: 'border-primary text-primary',
    idle: 'border-transparent text-muted-foreground hover:text-foreground',
  },
  chips: {
    root: 'flex-wrap gap-2',
    item: 'rounded-full px-3 py-1.5 text-[12.5px] font-medium ring-1 ring-inset',
    active: 'bg-blue-50 font-semibold text-primary ring-blue-300',
    idle: 'bg-muted text-foreground/80 ring-transparent hover:text-foreground',
  },
} as const;

export function CommonTabs<T extends string>({
  items,
  activeId,
  onSelect,
  variant = 'pill',
  isLoading = false,
  className,
}: CommonTabsProps<T>) {
  const styles = VARIANT_CLASSES[variant];

  return (
    <div className={cn('flex shrink-0 items-center', styles.root, className)}>
      {items.map((item) => {
        const active = item.id === activeId;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelect(item.id)}
            title={item.title}
            aria-pressed={active}
            className={cn(
              'flex shrink-0 items-center gap-2 whitespace-nowrap text-[13px] font-semibold transition-all',
              styles.item,
              active ? styles.active : styles.idle
            )}
          >
            {item.label}
            {isLoading && item.count !== undefined ? (
              <CommonSkeleton className="h-4 w-5 rounded-full" />
            ) : typeof item.count === 'number' ? (
              <span
                className={cn(
                  'rounded-full px-1.5 py-0.5 text-[10.5px] font-bold leading-none',
                  active
                    ? variant === 'pill'
                      ? 'bg-blue-50 text-primary'
                      : 'bg-primary text-primary-foreground'
                    : variant === 'chips'
                      ? 'bg-transparent px-0.5 text-muted-foreground'
                      : 'bg-muted text-muted-foreground'
                )}
              >
                {item.count}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
