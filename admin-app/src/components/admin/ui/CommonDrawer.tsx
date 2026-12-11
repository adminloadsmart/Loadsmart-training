'use client';

import * as React from 'react';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import type { CommonDrawerProps } from '@/types/components/admin';

export function CommonDrawer({
  open,
  onClose,
  title,
  sub,
  children,
}: CommonDrawerProps) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="flex max-h-[85vh] w-[min(92vw,520px)] max-w-none flex-col gap-0 overflow-hidden p-0">
        <DialogHeader className="shrink-0 border-b border-border px-5 py-4 pr-12">
          <DialogTitle>{title}</DialogTitle>
          {sub ? <DialogDescription>{sub}</DialogDescription> : null}
        </DialogHeader>
        <div className="flex flex-1 flex-col gap-4 overflow-y-auto px-5 py-4">
          {children}
        </div>
      </DialogContent>
    </Dialog>
  );
}
