import { CommonSkeleton } from '@/components/admin/ui/CommonSkeleton';
import {
  CARD,
  CONSOLE_ROOT_CLASSES,
  DETAIL_HEADER,
  LAYOUT,
  NEXT_STEP,
} from '@/data/console-ui';
import { cn } from '@/lib/utils';

/** The load page while it loads: the header, the next-step banner and the cards as skeletons,
 *  laid out as the page itself (as Tracking's load page does). */
export function ApLoadSkeleton() {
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
            <CommonSkeleton className="h-6 w-32 rounded-full" />
          </div>
        </div>
        <CommonSkeleton className="h-9 w-40" />
      </section>

      <section className={NEXT_STEP.base} aria-hidden="true">
        <CommonSkeleton className="size-9 rounded-full" />
        <div className={cn(NEXT_STEP.text, 'flex-1')}>
          <CommonSkeleton className="h-4 w-[40%]" />
          <CommonSkeleton className="mt-2 h-3 w-[65%]" />
        </div>
        <CommonSkeleton className="h-9 w-44" />
      </section>

      <div className={cn(LAYOUT.detailGrid, 'grid-cols-[minmax(0,1fr)_372px]')}>
        {[2, 3].map((cards, column) => (
          <div key={column} className={LAYOUT.column}>
            {Array.from({ length: cards }, (_, card) => (
              <section key={card} className={CARD.base}>
                <div className={cn(CARD.body, 'flex flex-col gap-3')}>
                  <CommonSkeleton className="h-3.5 w-32" />
                  <CommonSkeleton className="h-3.5 w-[70%]" />
                  <CommonSkeleton className="h-3.5 w-[55%]" />
                  <CommonSkeleton className="h-3 w-[45%]" />
                </div>
              </section>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
