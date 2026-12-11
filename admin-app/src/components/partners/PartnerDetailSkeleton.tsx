import {
  CommonSkeleton,
  CommonTableSkeleton,
} from '@/components/admin/ui/CommonSkeleton';
import { BackLink } from '@/components/partners/PartnerParts';
import { cn } from '@/lib/utils';

const CARD = 'rounded-2xl border border-border bg-card shadow-sm';

/** A Panel's title bar, with an optional action on the right. */
function PanelHeaderSkeleton({ aside = true }: { aside?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3 px-6 pt-5 pb-4">
      <CommonSkeleton className="h-5 w-40" />
      {aside ? <CommonSkeleton className="h-4 w-24" /> : null}
    </div>
  );
}

/** A Panel of KeyRows: label left, value right. */
export function KeyRowsPanelSkeleton({
  rows = 4,
  aside = true,
}: {
  rows?: number;
  aside?: boolean;
}) {
  const widths = ['w-[55%]', 'w-[35%]', 'w-[65%]', 'w-[45%]', 'w-[30%]'];
  return (
    <section className={CARD}>
      <PanelHeaderSkeleton aside={aside} />
      <div className="px-6 pb-6">
        {Array.from({ length: rows }, (_, i) => (
          <div
            key={i}
            className="grid grid-cols-[150px_1fr] items-center gap-4 border-t border-border py-4 first:border-t-0"
          >
            <CommonSkeleton className="h-3.5 w-24" />
            <CommonSkeleton
              className={cn('h-3.5', widths[i % widths.length])}
            />
          </div>
        ))}
      </div>
    </section>
  );
}

/** A Panel of dotted lines — an Activity feed. */
export function FeedPanelSkeleton({ rows = 6 }: { rows?: number }) {
  const widths = ['w-[85%]', 'w-[70%]', 'w-[90%]', 'w-[60%]'];
  return (
    <section className={cn(CARD, 'px-6 py-5')}>
      <CommonSkeleton className="h-3.5 w-20" />
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="mt-4 flex items-start gap-3">
          <CommonSkeleton className="mt-1 size-2.5 shrink-0 rounded-full" />
          <div className="flex-1">
            <CommonSkeleton
              className={cn('h-3.5', widths[i % widths.length])}
            />
            <CommonSkeleton className="mt-2 h-2.5 w-[35%]" />
          </div>
        </div>
      ))}
    </section>
  );
}

/**
 * Loading state for a partner's detail page (broker, fleet owner, shipper): the header, the 4 KPI
 * tiles, a table panel, then a two-column grid of panels — so nothing jumps when the data lands.
 */
export function PartnerDetailSkeleton({
  backHref,
  backLabel,
  tableColumns = 6,
  tableRows = 5,
  left = [{ rows: 2 }, { rows: 4 }, { rows: 5 }],
  right = [{ rows: 4 }, { rows: 2 }],
  feed = true,
}: {
  backHref: string;
  backLabel: string;
  tableColumns?: number;
  tableRows?: number;
  /** Key-row panels in the left column, top to bottom. */
  left?: { rows: number }[];
  /** Key-row panels in the right column, above the feed. */
  right?: { rows: number }[];
  feed?: boolean;
}) {
  return (
    <div className="flex flex-col gap-6" aria-busy="true">
      <span role="status" className="sr-only">
        Loading
      </span>
      <BackLink href={backHref} label={backLabel} />

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 items-start gap-4">
          <CommonSkeleton className="size-14 shrink-0 rounded-full" />
          <div className="flex flex-col gap-2.5 pt-1">
            <div className="flex items-center gap-3">
              <CommonSkeleton className="h-7 w-[260px] max-w-[50vw]" />
              <CommonSkeleton className="h-6 w-20 rounded-full" />
            </div>
            <CommonSkeleton className="h-4 w-[480px] max-w-[70vw]" />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {[32, 28, 40].map((w) => (
            <CommonSkeleton
              key={w}
              className="h-10 rounded-xl"
              style={{ width: `${w * 4}px` }}
            />
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className={cn(CARD, 'px-6 py-5')}>
            <CommonSkeleton className="h-3.5 w-24" />
            <CommonSkeleton className="mt-3 h-8 w-20" />
            <CommonSkeleton className="mt-3 h-3 w-36" />
          </div>
        ))}
      </div>

      <section className={cn(CARD, 'overflow-hidden')}>
        <PanelHeaderSkeleton />
        <div className="overflow-x-auto border-t border-border">
          <table className="w-full min-w-[820px]">
            <thead>
              <tr className="bg-head-table">
                {Array.from({ length: tableColumns }, (_, i) => (
                  <th key={i} className="px-6 py-4">
                    <CommonSkeleton className="h-3 w-16" />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <CommonTableSkeleton
                columns={tableColumns}
                rows={tableRows}
                twoLine={false}
                className="[&>td]:px-6 [&>td]:py-5"
              />
            </tbody>
          </table>
        </div>
      </section>

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[1fr_520px]">
        <div className="flex min-w-0 flex-col gap-6">
          {left.map((p, i) => (
            <KeyRowsPanelSkeleton key={i} rows={p.rows} />
          ))}
        </div>
        <div className="flex min-w-0 flex-col gap-6">
          {right.map((p, i) => (
            <KeyRowsPanelSkeleton key={i} rows={p.rows} />
          ))}
          {feed ? <FeedPanelSkeleton /> : null}
        </div>
      </div>
    </div>
  );
}
