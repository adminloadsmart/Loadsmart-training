'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';
import { Ic } from '@/components/payables/ui/ApUi';
import {
  LAYOUT,
  LOCKED_NOTE_CLASSES,
  STATEMENT,
  TEXT,
} from '@/data/console-ui';

export function Lock({ children }: { children: React.ReactNode }) {
  return (
    <span className={LOCKED_NOTE_CLASSES}>
      <Ic n="lock" />
      {children}
    </span>
  );
}

export function Row({
  label,
  sub,
  amount,
  negative,
  actions,
}: {
  label: React.ReactNode;
  sub?: React.ReactNode;
  amount: React.ReactNode;
  negative?: boolean;
  actions?: React.ReactNode;
}) {
  return (
    <div className={STATEMENT.row}>
      <div className={LAYOUT.fill}>
        {label}
        {sub ? <div className={cn(TEXT.sub, STATEMENT.note)}>{sub}</div> : null}
      </div>
      {actions}
      <div className={cn(STATEMENT.amount, negative && STATEMENT.negative)}>
        {amount}
      </div>
    </div>
  );
}
