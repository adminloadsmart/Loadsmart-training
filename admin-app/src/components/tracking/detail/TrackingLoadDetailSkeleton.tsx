'use client';

import { CommonSkeleton } from '@/components/admin/ui/CommonSkeleton';
import {
  CARD,
  CONSOLE_ROOT_CLASSES,
  DETAIL_HEADER,
  LAYOUT,
  NEXT_STEP,
  TAB_BAR_CLASSES,
} from '@/data/console-ui';
import { cn } from '@/lib/utils';

/** The load page while it loads: the header card, the next-step banner, the tab card and the
 *  side cards as skeletons, laid out as the page itself. */
export function TrackingLoadDetailSkeleton() {
  return (
    <div className={CONSOLE_ROOT_CLASSES} role="status" aria-busy="true">
      <span className="sr-only">Loading the load</span>
      <CommonSkeleton className="mb-3 h-4 w-32" />

      <section className={cn(CARD.base, DETAIL_HEADER.base)}>
        <div className={cn(DETAIL_HEADER.idBlock, 'flex-1')}>
          <CommonSkeleton className="h-6 w-44" />
          <div className="mt-2.5 flex flex-wrap gap-3">
            <CommonSkeleton className="h-3.5 w-24" />
            <CommonSkeleton className="h-3.5 w-36" />
            <CommonSkeleton className="h-3.5 w-40" />
          </div>
          <div className="mt-3 flex gap-2">
            <CommonSkeleton className="h-6 w-28 rounded-full" />
            <CommonSkeleton className="h-6 w-24 rounded-full" />
            <CommonSkeleton className="h-6 w-28" />
          </div>
        </div>
        <div className="flex flex-col items-end gap-3">
          <CommonSkeleton className="h-9 w-40" />
          <div className="flex gap-2">
            <CommonSkeleton className="h-8 w-24" />
            <CommonSkeleton className="h-8 w-32" />
          </div>
        </div>
      </section>

      <section className={NEXT_STEP.base} aria-hidden="true">
        <CommonSkeleton className="size-9 rounded-full" />
        <div className={cn(NEXT_STEP.text, 'flex-1')}>
          <CommonSkeleton className="h-4 w-[40%]" />
          <CommonSkeleton className="mt-2 h-3 w-[65%]" />
        </div>
        <CommonSkeleton className="h-9 w-44" />
      </section>

      <div className={LAYOUT.detailGrid}>
        <div className={LAYOUT.column}>
          <section className={CARD.base}>
            <div className={TAB_BAR_CLASSES}>
              {['w-12', 'w-24', 'w-32', 'w-28', 'w-14', 'w-16'].map((width) => (
                <CommonSkeleton
                  key={width}
                  className={`mx-2 my-3 h-3.5 ${width}`}
                />
              ))}
            </div>
            <div className={cn(CARD.body, 'flex flex-col gap-4')}>
              {['w-[70%]', 'w-[55%]', 'w-[80%]', 'w-[45%]', 'w-[62%]'].map(
                (width) => (
                  <div key={width} className="flex items-center gap-4">
                    <CommonSkeleton className="h-3 w-28" />
                    <CommonSkeleton className={`h-3.5 ${width}`} />
                  </div>
                )
              )}
            </div>
          </section>
        </div>
        <div className={LAYOUT.column}>
          {[0, 1, 2].map((card) => (
            <section key={card} className={CARD.base}>
              <div className={cn(CARD.body, 'flex flex-col gap-2.5')}>
                <CommonSkeleton className="h-3 w-28" />
                <CommonSkeleton className="h-4 w-[70%]" />
                <CommonSkeleton className="h-3 w-[50%]" />
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
