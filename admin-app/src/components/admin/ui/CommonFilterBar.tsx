'use client';

import { motion } from 'framer-motion';

import { cn } from '@/lib/utils';
import { getOrderedRevealMotion } from '@/lib/animations';
import type { CommonFilterBarProps } from '@/types/components/admin';

export function CommonFilterBar({
  children,
  className,
  revealOrder = 2,
  motionKey,
}: CommonFilterBarProps) {
  return (
    <motion.div
      key={motionKey}
      className={cn(
        'no-scrollbar flex items-center gap-3 overflow-x-auto rounded-2xl border border-border bg-card px-4 py-3 shadow-sm',
        className
      )}
      {...getOrderedRevealMotion(revealOrder)}
    >
      {children}
    </motion.div>
  );
}
