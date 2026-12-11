import { CommonSkeleton } from '@/components/admin/ui/CommonSkeleton';
import { PlCard } from '@/components/placement/ui/pl';
import { LOAD_PAGE_TABS } from '@/types/placement-v2';

/** Placeholder for one load-page tab's body while its data loads. */
export function LoadTabSkeleton({
  label = 'Loading',
  rows = 4,
}: {
  label?: string;
  rows?: number;
}) {
  return (
    <PlCard bodyClassName="p-5">
      <span role="status" className="sr-only">
        {label}
      </span>
      <div className="flex items-center gap-3">
        <CommonSkeleton className="h-5 w-44" />
        <span className="flex-1" />
        <CommonSkeleton className="h-8 w-28 rounded-[10px]" />
      </div>
      <div className="mt-5 flex flex-col gap-4">
        {Array.from({ length: rows }, (_, index) => (
          <div key={index} className="flex items-center gap-4">
            <CommonSkeleton className="size-9 shrink-0 rounded-full" />
            <div className="flex flex-1 flex-col gap-2">
              <CommonSkeleton
                className={index % 2 ? 'h-3.5 w-[58%]' : 'h-3.5 w-[72%]'}
              />
              <CommonSkeleton
                className={index % 2 ? 'h-2.5 w-[36%]' : 'h-2.5 w-[44%]'}
              />
            </div>
            <CommonSkeleton className="h-4 w-20" />
          </div>
        ))}
      </div>
    </PlCard>
  );
}

/** Placeholder for the whole load page (header card, tabs, tab body) while the header loads. */
export function PlacementLoadSkeleton() {
  return (
    <div className="flex flex-col pb-16">
      <span role="status" className="sr-only">
        Loading the load
      </span>
      <CommonSkeleton className="mb-3.5 h-5 w-36" />

      <PlCard bodyClassName="p-5">
        <div className="flex flex-wrap items-start gap-4">
          <div className="flex flex-col gap-2.5">
            <CommonSkeleton className="h-7 w-56" />
            <CommonSkeleton className="h-3.5 w-80 max-w-full" />
          </div>
          <span className="flex-1" />
          <div className="flex gap-2.5">
            <CommonSkeleton className="h-9 w-28 rounded-[10px]" />
            <CommonSkeleton className="h-9 w-24 rounded-[10px]" />
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2.5">
          {[0, 1, 2].map((index) => (
            <CommonSkeleton key={index} className="h-12 w-40 rounded-xl" />
          ))}
        </div>
        <div className="mt-[18px] grid grid-cols-1 gap-[18px] border-t border-[#E8EDF4] pt-4 md:grid-cols-[1.2fr_1.2fr_1fr_1fr]">
          {[0, 1, 2, 3].map((index) => (
            <div key={index} className="flex flex-col gap-2">
              <CommonSkeleton className="h-2.5 w-16" />
              <CommonSkeleton className="h-3.5 w-[80%]" />
              <CommonSkeleton className="h-2.5 w-[50%]" />
            </div>
          ))}
        </div>
      </PlCard>

      <div className="mb-[18px] mt-[22px] flex gap-6 border-b border-[#E8EDF4] pb-3">
        {LOAD_PAGE_TABS.map((id) => (
          <CommonSkeleton key={id} className="h-4 w-24" />
        ))}
      </div>

      <LoadTabSkeleton rows={5} />
    </div>
  );
}
