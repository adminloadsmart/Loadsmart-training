'use client';

import * as React from 'react';

import { CommonSkeleton } from '@/components/admin/ui/CommonSkeleton';
import {
  AlertPill,
  CloseAlertDrawer,
} from '@/components/tracking/queue/TrackingAlertsTable';
import { formatTrackingTime } from '@/lib/loadsmart-ops/format';
import { useGetLoadTrackingAlertsQuery } from '@/store/api/loadsmartOpsApi';
import type { TrackingAlert } from '@/types/loadsmart-ops';

/** The load's open alerts as red strips under the header; each closes with a remark in the side
 *  drawer. Nothing shows while there is no open alert. */
export function TrackingAlertStrips({ loadId }: { loadId: string }) {
  const { data: alerts = [], isLoading } =
    useGetLoadTrackingAlertsQuery(loadId);
  const [closing, setClosing] = React.useState<TrackingAlert | null>(null);
  if (isLoading) {
    return (
      <div role="status">
        <span className="sr-only">Loading alerts</span>
        <CommonSkeleton className="h-[46px] w-full rounded-xl" />
      </div>
    );
  }
  if (!alerts.length) return null;
  return (
    <div className="flex flex-col gap-2">
      {alerts.map((alert) => (
        <div
          key={alert.id}
          className="flex flex-wrap items-center gap-3 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-2.5"
        >
          <AlertPill ruleId={alert.ruleId} />
          <p className="min-w-0 flex-1 text-[14px] text-[#991B1B]">
            {alert.title}
            <span className="text-[12px] text-[#B91C1C]/70">
              {' '}
              · {formatTrackingTime(alert.openedAt)}
            </span>
          </p>
          <button
            type="button"
            className="rounded-lg border border-border bg-white px-3 py-1.5 text-[13px] font-semibold hover:bg-muted"
            onClick={() => setClosing(alert)}
          >
            Close with remark
          </button>
        </div>
      ))}
      {closing ? (
        <CloseAlertDrawer alert={closing} onClose={() => setClosing(null)} />
      ) : null}
    </div>
  );
}
