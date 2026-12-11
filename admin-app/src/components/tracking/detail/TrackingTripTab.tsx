'use client';

import { TrackingPlate } from '@/components/tracking/ui/TrackingPlate';
import { TrackingCopyButton } from '@/components/tracking/ui/TrackingUi';
import {
  DELIVERED_STATUSES,
  TRACKING_JOURNEY_STEPS,
} from '@/data/tracking-console';
import { formatRupees, formatTrackingTime } from '@/lib/loadsmart-ops/format';
import { cn } from '@/lib/utils';
import type { TrackingLoadDetail } from '@/types/components/tracking';
import {
  DEFINITION_GRID_CLASSES,
  LAYOUT,
  PILL,
  SECTION_HEADING_CLASSES,
  TEXT,
  TIMELINE,
} from '@/data/console-ui';

const ORDER: readonly string[] = TRACKING_JOURNEY_STEPS.map((step) => step.id);

/** An address that opens in Google Maps. */
function MapLink({ address }: { address: string }) {
  if (address === '—') return <>—</>;
  return (
    <a
      className={TEXT.mapLink}
      href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`}
      target="_blank"
      rel="noopener noreferrer"
    >
      {address}
    </a>
  );
}

/** Trip: the journey so far (who moved each stage, and when) beside the load's details. */
export function TrackingTripTab({ detail }: { detail: TrackingLoadDetail }) {
  const { load } = detail;
  const delivered = DELIVERED_STATUSES.includes(load.rawStatus);
  const currentIndex = ORDER.indexOf(load.rawStatus);
  // The latest time the load entered each status.
  const entered = (status: string) =>
    [...detail.journey].reverse().find((step) => step.status === status);
  const deliveredStep =
    entered('delivered_with_issues') ?? entered('delivered_ok') ?? null;

  const driver = detail.contacts.find((c) => c.id === 'driver');

  return (
    <div className={LAYOUT.tripGrid}>
      <div>
        <h3 className={SECTION_HEADING_CLASSES}>Journey</h3>
        <ul className={cn(TIMELINE.base, TIMELINE.journey)}>
          {TRACKING_JOURNEY_STEPS.map((step, index) => {
            const event = entered(step.id);
            const done = Boolean(event) || delivered || index < currentIndex;
            const now = !delivered && index === currentIndex;
            return (
              <li key={step.id} data-done={done} data-now={now}>
                <span
                  className={cn(
                    TIMELINE.dot,
                    done && (now ? TIMELINE.dotBlue : TIMELINE.dotOk)
                  )}
                />
                <div data-slot="title" className={TIMELINE.title}>
                  {step.label}
                  {now ? (
                    <span
                      className={cn(
                        PILL.base,
                        PILL.blue,
                        PILL.noDot,
                        '!ml-[6px]'
                      )}
                    >
                      Now
                    </span>
                  ) : null}
                </div>
                <div className={TIMELINE.meta}>
                  {event
                    ? `${event.by ?? 'System'} · ${formatTrackingTime(event.at)}`
                    : done
                      ? 'Done'
                      : step.how}
                </div>
              </li>
            );
          })}
          <li data-done={delivered}>
            <span
              className={cn(
                TIMELINE.dot,
                delivered &&
                  (load.rawStatus === 'delivered_with_issues'
                    ? TIMELINE.dotBad
                    : TIMELINE.dotOk)
              )}
            />
            <div data-slot="title" className={TIMELINE.title}>
              {load.rawStatus === 'delivered_with_issues'
                ? 'Delivered with issues'
                : delivered
                  ? 'Delivered without issues'
                  : 'Delivered'}
            </div>
            <div className={TIMELINE.meta}>
              {deliveredStep
                ? `${deliveredStep.by ?? 'System'} · ${formatTrackingTime(deliveredStep.at)}`
                : 'Upload the POD image and record with or without issues'}
            </div>
          </li>
        </ul>
      </div>

      <div>
        <h3 className={SECTION_HEADING_CLASSES}>Load details</h3>
        <dl className={DEFINITION_GRID_CLASSES}>
          <dt>Pickup</dt>
          <dd>
            <MapLink address={detail.loadingPoint} />
            {detail.loadingPoint !== '—' ? (
              <TrackingCopyButton
                text={detail.loadingPoint}
                label="pickup address"
              />
            ) : null}
          </dd>
          <dt>Drop</dt>
          <dd>
            <MapLink address={detail.dropPoint} />
            {detail.dropPoint !== '—' ? (
              <TrackingCopyButton
                text={detail.dropPoint}
                label="drop address"
              />
            ) : null}
          </dd>
          <dt>Reporting</dt>
          <dd>{detail.pickupWindow}</dd>
          {detail.promisedText ? (
            <>
              <dt>Delivery</dt>
              <dd>{detail.promisedText}</dd>
            </>
          ) : null}
          <dt>Goods</dt>
          <dd>{detail.goods || '—'}</dd>
          <dt>Truck</dt>
          <dd>
            {load.vehicleNo !== '—' ? (
              <TrackingPlate number={load.vehicleNo} />
            ) : (
              '—'
            )}
          </dd>
          <dt>Driver</dt>
          <dd>
            {[driver?.name !== '—' ? driver?.name : null, driver?.phone]
              .filter(Boolean)
              .join(' · ') || '—'}
          </dd>
          <dt>Carrier</dt>
          <dd>{load.broker}</dd>
          <dt>Agreed carrier freight</dt>
          <dd className={TEXT.numeric}>{formatRupees(load.freight || null)}</dd>
          {load.shipperFreight != null ? (
            <>
              <dt>Shipper rate</dt>
              <dd className={TEXT.numeric}>
                {formatRupees(load.shipperFreight)}
              </dd>
            </>
          ) : null}
        </dl>
      </div>
    </div>
  );
}
