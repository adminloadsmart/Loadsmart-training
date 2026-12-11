'use client';

import type * as React from 'react';
import { BellRing, ChevronRight } from 'lucide-react';

import { CommonButton } from '@/components/admin/ui/CommonButton';
import { Pip } from '@/components/admin/ui/Pip';
import { TrackingOwnerAvatar } from '@/components/tracking/ui/TrackingOwnerAvatar';
import { TrackingPlate } from '@/components/tracking/ui/TrackingPlate';
import {
  DELIVERED_STATUSES,
  DELIVERY_TIMING_PILL,
  NEXT_ACTION_LABELS,
  PAYMENT_STATUS_PILL,
  TRACKING_TAG_PILL,
} from '@/data/tracking-console';
import { formatDateTime } from '@/lib/loadsmart-ops/format';
import type { TrackingLoad } from '@/types/components/tracking';

const BEFORE_LOADING = [
  'truck_assigned',
  'in_transit_loading',
  'reached_loading',
];

const PILL_CLASSES = 'px-2.5 py-1 text-[11.5px]';

/** One load in the Tracking list: reference, route, truck and tracking source, stage, drop and
 *  promised delivery, the advance, and what to do next. */
export function TrackingTableRow({
  row,
  showOwner,
  onOpen,
  onClaim,
}: {
  row: TrackingLoad;
  /** Super Admin sees every claimed load: show who on the desk has it. */
  showOwner: boolean;
  onOpen: () => void;
  onClaim: () => void;
}) {
  const payment = row.paymentStatus
    ? PAYMENT_STATUS_PILL[row.paymentStatus]
    : null;
  const tag = row.trackingTag ? TRACKING_TAG_PILL[row.trackingTag] : null;
  const timing = row.location?.timing
    ? DELIVERY_TIMING_PILL[row.location.timing]
    : null;
  const stop = (fn: () => void) => (event: React.MouseEvent) => {
    event.stopPropagation();
    fn();
  };
  const cell = 'border-b border-border px-3.5 py-3 text-left align-top';
  const sub = 'text-[12px] text-muted-foreground';

  return (
    <tr
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(event) => {
        if (event.key === 'Enter') onOpen();
      }}
      className="cursor-pointer transition-colors hover:bg-primary/5 focus-visible:bg-primary/5 focus-visible:outline-none"
    >
      <td className={cell}>
        <div className="flex items-center gap-1.5 font-poppins text-[13.5px] font-semibold">
          {row.loadNo}
          {row.openAlerts ? (
            <span
              title={`${row.openAlerts} open ${row.openAlerts === 1 ? 'alert' : 'alerts'}`}
              className="inline-flex items-center gap-0.5 text-[11px] font-bold text-red-600"
            >
              <BellRing className="size-3.5" aria-hidden="true" />
              {row.openAlerts}
            </span>
          ) : null}
        </div>
        {row.lrNumber ? <div className={sub}>{row.code}</div> : null}
        {row.owner ? (
          showOwner ? (
            <div className={`mt-1 flex items-center gap-1.5 ${sub}`}>
              <TrackingOwnerAvatar
                initials={row.owner}
                className="size-5 text-[9px]"
              />
              Claimed
            </div>
          ) : null
        ) : (
          <div className={`mt-1 ${sub}`}>Not claimed</div>
        )}
      </td>
      <td className={cell}>
        <div
          className="truncate text-[13.5px] font-semibold"
          title={row.shipper}
        >
          {row.shipper}
        </div>
        <div className={sub}>
          {row.from} → {row.to}
        </div>
      </td>
      <td className={cell}>
        {row.vehicleNo !== '—' ? (
          <TrackingPlate number={row.vehicleNo} />
        ) : (
          <span className={sub}>No truck yet</span>
        )}
        <div className={`mt-1 ${sub}`}>{row.broker}</div>
        {tag ? (
          <Pip
            label={tag.label}
            tone={tag.tone}
            highContrast
            className={`mt-1 ${PILL_CLASSES}`}
          />
        ) : null}
      </td>
      <td className={cell}>
        <Pip
          label={row.milestone.label}
          tone={row.milestone.tone}
          highContrast
          className={PILL_CLASSES}
        />
        <div className={`mt-1.5 ${sub}`}>
          {BEFORE_LOADING.includes(row.rawStatus)
            ? `Reporting ${formatDateTime(row.reportingAt)}`
            : DELIVERED_STATUSES.includes(row.rawStatus)
              ? `Delivered ${formatDateTime(row.since)}`
              : `Since ${formatDateTime(row.since)}`}
        </div>
      </td>
      <td className={cell}>
        <div className="text-[13px] font-medium">
          {row.location?.destination ?? row.to}
        </div>
        {row.location?.deliverByAt ? (
          <div className={sub}>
            Deliver by {formatDateTime(row.location.deliverByAt)}
          </div>
        ) : null}
        {row.location?.appointment ? (
          <div className={sub}>
            Appointment {row.location.appointment.date}
            {row.location.appointment.slot
              ? ` · ${row.location.appointment.slot}`
              : ''}
          </div>
        ) : null}
        {timing ? (
          <Pip
            label={timing.label}
            tone={timing.tone}
            highContrast
            className={`mt-1 ${PILL_CLASSES}`}
          />
        ) : null}
      </td>
      <td className={cell}>
        {payment ? (
          <Pip
            label={payment.label}
            tone={payment.tone}
            highContrast
            className={PILL_CLASSES}
          />
        ) : (
          <span className={sub}>No payment yet</span>
        )}
      </td>
      <td className={cell}>
        {row.owner ? (
          <div className="flex items-start gap-1">
            {row.nextAction ? (
              <span className="text-[12px] font-medium leading-snug text-primary">
                {NEXT_ACTION_LABELS[row.nextAction]}
              </span>
            ) : (
              <span className={sub}>Open load</span>
            )}
            <ChevronRight
              className="mt-px size-4 shrink-0 text-border"
              aria-hidden="true"
            />
          </div>
        ) : (
          <CommonButton label="Claim" size="sm" onClick={stop(onClaim)} />
        )}
      </td>
    </tr>
  );
}
