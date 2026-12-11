'use client';

import * as React from 'react';
import { Phone } from 'lucide-react';

import { useLoadPage } from '@/components/placement/load/LoadPageContext';
import {
  PlButton,
  PlCard,
  PL_MUTED,
  SegTabs,
} from '@/components/placement/ui/pl';
import {
  LOAD_POLL_MS,
  TIMELINE_FILTER_LABELS,
} from '@/data/placement-v2-content';
import { getApiErrorMessage } from '@/lib/api/getApiErrorMessage';
import { istDateTime } from '@/lib/placement/clocks';
import { cn } from '@/lib/utils';
import { useGetPlacementTimelineQuery } from '@/store/api/placementApi';
import type { TimelineEntry, TimelineFilter } from '@/types/placement-v2';
import { CommonSkeleton } from '@/components/admin/ui/CommonSkeleton';

const FILTERS = (Object.keys(TIMELINE_FILTER_LABELS) as TimelineFilter[]).map(
  (id) => ({ id, label: TIMELINE_FILTER_LABELS[id] })
);

/** The dot colour per kind, as the prototype: calls blue, WhatsApp teal, bids amber, shipper
 *  green, system grey. */
const DOTS: Record<TimelineEntry['category'], string> = {
  calls: 'bg-primary',
  whatsapp: 'bg-teal-700',
  bids: 'bg-amber-500',
  shipper: 'bg-green-600',
  system: 'bg-slate-300',
};

/** One entry: what happened in plain words, what it carried, then when (and who, when a person
 *  did it). */
function TimelineItem({ entry }: { entry: TimelineEntry }) {
  return (
    <>
      <div className="text-[13.5px] font-semibold">{entry.title}</div>
      {entry.detail ? (
        <div className="text-[12.5px] text-[#5C6779]">{entry.detail}</div>
      ) : null}
      <div className="text-[12.5px] text-[#64748B]">
        {istDateTime(entry.at)}
        {entry.by === 'auto' ? '' : ` · ${entry.by.name ?? 'Staff'}`}
      </div>
    </>
  );
}

/**
 * Timeline (ADM-PLC-015, handover prototype tabTimeline): one list of everything on the load,
 * newest first, filtered by All, Calls, WhatsApp, Bids, Shipper, System — each entry with when, and
 * who when a person did it. Log a call from here too.
 */
export function TimelineTab() {
  const { header, open } = useLoadPage();
  const [filter, setFilter] = React.useState<TimelineFilter>('all');
  const { data, isLoading, isError, error } = useGetPlacementTimelineQuery(
    { sourcingId: header.sourcingId, filter },
    { pollingInterval: LOAD_POLL_MS, skipPollingIfUnfocused: true }
  );
  const active = !['memo_accepted', 'lost', 'cancelled'].includes(
    header.status
  );

  return (
    <PlCard
      title="Timeline"
      actions={
        <>
          <SegTabs
            label="Filter timeline"
            items={FILTERS}
            value={filter}
            onChange={setFilter}
          />
          {header.canAct && active ? (
            <PlButton small onClick={() => open({ kind: 'log_call' })}>
              <Phone />
              Log a call
            </PlButton>
          ) : null}
        </>
      }
    >
      {isLoading ? (
        <TimelineSkeleton />
      ) : isError || !data ? (
        <p className={PL_MUTED}>{getApiErrorMessage(error)}</p>
      ) : data.entries.length ? (
        <ul className="m-0 mt-3.5 list-none p-0">
          {data.entries.map((entry, index) => (
            <li
              key={entry.id}
              className={cn(
                'relative pb-3.5 pl-6',
                index === data.entries.length - 1 && 'pb-0'
              )}
            >
              {index < data.entries.length - 1 ? (
                <span className="absolute bottom-0 left-[5px] top-4 w-0.5 bg-[#E8EDF4]" />
              ) : null}
              <span
                className={cn(
                  'absolute left-0 top-1 size-3 rounded-full shadow-[0_0_0_3px_#fff]',
                  DOTS[entry.category]
                )}
              />
              <TimelineItem entry={entry} />
            </li>
          ))}
        </ul>
      ) : (
        <p className={PL_MUTED}>Nothing in this filter.</p>
      )}
    </PlCard>
  );
}

/** Placeholder timeline entries while the timeline loads. */
function TimelineSkeleton() {
  return (
    <ul className="m-0 mt-3.5 list-none p-0" aria-label="Loading the timeline">
      {[0, 1, 2, 3, 4].map((index) => (
        <li key={index} className="flex gap-3 pb-4 last:pb-0">
          <CommonSkeleton className="mt-0.5 size-3 shrink-0 rounded-full" />
          <div className="flex flex-1 flex-col gap-2">
            <CommonSkeleton
              className={index % 2 ? 'h-3.5 w-[52%]' : 'h-3.5 w-[68%]'}
            />
            <CommonSkeleton className="h-2.5 w-28" />
          </div>
        </li>
      ))}
    </ul>
  );
}
