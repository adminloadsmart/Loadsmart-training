'use client';

import { CommonSkeleton } from '@/components/admin/ui/CommonSkeleton';
import { TrackingEmpty } from '@/components/tracking/ui/TrackingUi';
import type { TrackingLoadDetail } from '@/types/components/tracking';
import { ACTIVITY_LIST, TEXT } from '@/data/console-ui';

const ROW_WIDTHS = ['w-[62%]', 'w-[48%]', 'w-[70%]', 'w-[54%]'];

/** Activity: what happened on the load, newest first: the load panel's latest events, and the
 *  alerts the system closed. */
export function TrackingActivityTab({
  detail,
  loading = false,
}: {
  detail: TrackingLoadDetail;
  /** The closed alerts are still loading: rows show as skeletons. */
  loading?: boolean;
}) {
  if (loading) {
    return (
      <ul className={ACTIVITY_LIST.base} role="status">
        <span className="sr-only">Loading activity</span>
        {ROW_WIDTHS.map((width) => (
          <li key={width}>
            <div className="flex-1">
              <CommonSkeleton className={`h-3.5 ${width}`} />
              <CommonSkeleton className="mt-2 h-2.5 w-[18%]" />
            </div>
            <CommonSkeleton className="h-3 w-20" />
          </li>
        ))}
      </ul>
    );
  }
  if (!detail.activity.length) {
    return <TrackingEmpty title="No activity recorded yet" />;
  }
  return (
    <ul className={ACTIVITY_LIST.base}>
      {detail.activity.map((item) => (
        <li key={item.id}>
          <div>
            <div>{item.text}</div>
            <div className={TEXT.sub}>{item.by}</div>
          </div>
          <span className={ACTIVITY_LIST.when}>{item.at}</span>
        </li>
      ))}
    </ul>
  );
}
