'use client';

import { CommonButton } from '@/components/admin/ui/CommonButton';
import { ACTION_BAR_TONE_CLASSES } from '@/data/common/admin-ui';
import { cn } from '@/lib/utils';
import type { CommonActionBarProps } from '@/types/components/admin';

export function CommonActionBar({
  title,
  body,
  actions = [],
  tone = 'wait',
  className,
}: CommonActionBarProps) {
  return (
    <div
      className={cn(
        'flex flex-col gap-3 rounded-xl border border-border border-l-4 bg-card px-4 py-4 shadow-sm sm:flex-row sm:flex-wrap sm:items-center sm:px-5',
        ACTION_BAR_TONE_CLASSES[tone],
        className
      )}
    >
      <div className="min-w-0">
        <div className="text-[14.5px] font-bold text-foreground">{title}</div>
        {body ? (
          <p className="mt-1 text-[12.5px] text-muted-foreground">{body}</p>
        ) : null}
      </div>
      {actions.length ? (
        <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
          {actions.map((action, index) => (
            <CommonButton
              key={action.label}
              label={action.label}
              variant={action.variant ?? (index === 0 ? 'brand' : 'outline')}
              size="lg"
              disabled={action.disabled}
              onClick={action.onClick}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}
