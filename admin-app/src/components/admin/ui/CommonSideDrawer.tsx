'use client';

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/admin/ui/Sheet';
import { SIDE_DRAWER_WIDTH_CLASSES } from '@/data/common/admin-ui';
import { cn } from '@/lib/utils';
import type { CommonSideDrawerProps } from '@/types/components/admin';

/** Right-side detail drawer with a standard header and scrolling body. */
export function CommonSideDrawer({
  open,
  onClose,
  title,
  badge,
  subtitle,
  description,
  children,
  footer,
  className,
}: CommonSideDrawerProps) {
  return (
    <Sheet open={open} onOpenChange={(next) => !next && onClose()}>
      <SheetContent
        className={cn(
          SIDE_DRAWER_WIDTH_CLASSES,
          footer ? 'overflow-hidden' : 'overflow-y-auto',
          className
        )}
      >
        <SheetHeader className="gap-1.5 border-b-0 px-5 pb-5 pt-5">
          <div className="flex items-center gap-3">
            <SheetTitle className="font-poppins text-[22px] font-bold">
              {title}
            </SheetTitle>
            {badge}
          </div>
          {subtitle ? (
            <p className="text-[13px] font-medium text-foreground">
              {subtitle}
            </p>
          ) : null}
          {description ? (
            <SheetDescription>{description}</SheetDescription>
          ) : (
            <SheetDescription className="sr-only">{title}</SheetDescription>
          )}
        </SheetHeader>
        {footer ? (
          <>
            <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
            <div className="flex shrink-0 flex-wrap items-center gap-2 border-t border-border bg-card px-5 py-3.5">
              {footer}
            </div>
          </>
        ) : (
          children
        )}
      </SheetContent>
    </Sheet>
  );
}
