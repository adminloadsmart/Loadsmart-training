'use client';

import { motion } from 'framer-motion';
import { useCountUp, usePrefersReducedMotion } from '@/hooks/useCountUp';
import { getOrderedRevealMotion } from '@/lib/animations';
import { cn } from '@/lib/utils';
import type { CommonKpiTileProps } from '@/types/components/admin';

export function CommonKpiTile({
  value,
  label,
  trend,
  reveal = false,
  revealOrder = 0,
  className,
  accentClassName = 'bg-primary',
  valueClassName = 'text-foreground',
}: CommonKpiTileProps) {
  const reduced = usePrefersReducedMotion();
  const count = useCountUp(typeof value === 'number' ? value : 0, reduced);
  const displayValue = typeof value === 'number' ? count : value;

  return (
    <motion.div
      {...(reveal ? getOrderedRevealMotion(revealOrder) : {})}
      className={cn(
        'flex overflow-hidden rounded-2xl border border-border bg-card shadow-sm',
        className
      )}
    >
      {/* Left accent bar */}
      <div className={cn('w-1 shrink-0', accentClassName)} />

      <div className="flex-1 px-5 py-4">
        <div className="text-[11.5px] font-bold uppercase tracking-[0.06em] text-muted-foreground">
          {label}
        </div>
        <div
          className={cn(
            'mt-2 font-poppins text-[28px] font-bold leading-none tabular-nums',
            valueClassName
          )}
        >
          {displayValue}
        </div>
        {/* Always reserved, even when empty, so tiles without a trend line
            still match the height of tiles that have one. */}
        <p
          className={cn(
            'mt-2 text-[12px] text-muted-foreground',
            !trend && 'invisible'
          )}
        >
          {trend || ' '}
        </p>
      </div>
    </motion.div>
  );
}
