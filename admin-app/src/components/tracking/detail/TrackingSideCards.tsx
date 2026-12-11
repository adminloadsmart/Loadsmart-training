'use client';

import { AlertTriangle, ExternalLink, MapPin, RefreshCw } from 'lucide-react';

import { TrackingTag } from '@/components/tracking/ui/TrackingTag';
import {
  TrackingCard,
  TrackingCopyButton,
} from '@/components/tracking/ui/TrackingUi';
import { isDeliveredStatus, TO_DROP_STATUSES } from '@/data/tracking-console';
import { formatTrackingTime, groupPhone } from '@/lib/loadsmart-ops/format';
import type { TrackingLoadDetail } from '@/types/components/tracking';
import {
  ALERT,
  BUTTON,
  CONTACT_PHONE_CLASSES,
  KEY_VALUE_LIST_CLASSES,
  LAYOUT,
  LOCATION_BOX_CLASSES,
  PUBLIC_LINK_CLASSES,
  SIDE_LIST_CLASSES,
  TEXT,
} from '@/data/console-ui';
import { cn } from '@/lib/utils';

/** Location and ETA: the latest fix and where it came from, the ETA, the public tracking link,
 *  Update location and Refresh. */
export function TrackingLocationCard({
  detail,
  onLocation,
  onRefresh,
  refreshing,
}: {
  detail: TrackingLoadDetail;
  onLocation: () => void;
  onRefresh: () => void;
  refreshing: boolean;
}) {
  const { currentLocation, load } = detail;
  const delivered = isDeliveredStatus(load.rawStatus);
  const toDrop = TO_DROP_STATUSES.includes(load.rawStatus);
  const pingFrom = detail.simConsentResend ? 'SIM ping' : 'GPS ping';
  const locationFrom =
    detail.locationSource === 'call' ? 'Updated by Tracking' : pingFrom;
  const etaFrom =
    detail.etaSource === 'call'
      ? 'Entered by Tracking'
      : detail.etaSource === 'tracking'
        ? 'Recalculated'
        : null;
  return (
    <TrackingCard
      title="Location and ETA"
      action={
        <TrackingTag
          label={detail.trackingSource.label}
          tone={detail.trackingSource.tone}
        />
      }
    >
      {currentLocation.city !== '—' ? (
        <div className={LOCATION_BOX_CLASSES}>
          <div className={TEXT.strong}>{currentLocation.city}</div>
          <div className={TEXT.sub}>
            {currentLocation.updatedAt !== '—'
              ? `${locationFrom} · ${currentLocation.updatedAt}`
              : locationFrom}
          </div>
        </div>
      ) : (
        <div className={TEXT.sub}>
          No location yet. Call the driver and enter where the truck is.
        </div>
      )}
      <dl className={cn(KEY_VALUE_LIST_CLASSES, '!mt-[14px]')}>
        <dt>{toDrop ? 'ETA to the drop' : 'ETA to loading point'}</dt>
        <dd>
          {currentLocation.eta !== '—' ? (
            <>
              {currentLocation.eta}
              {etaFrom ? <div className={TEXT.sub}>{etaFrom}</div> : null}
            </>
          ) : (
            <span className={TEXT.warning}>Not entered</span>
          )}
        </dd>
        {detail.promisedText ? (
          <>
            <dt>Delivery</dt>
            <dd>{detail.promisedText}</dd>
          </>
        ) : null}
      </dl>
      {!delivered ? (
        <div className={cn(LAYOUT.buttonRow, '!mt-[14px]')}>
          <button
            type="button"
            className={cn(BUTTON.base, BUTTON.outline, BUTTON.small)}
            onClick={onLocation}
          >
            <MapPin />
            Update location
          </button>
          {/* Only a GPS / SIM position has an address to look up again. */}
          {detail.locationSource === 'tracking' ? (
            <button
              type="button"
              className={cn(BUTTON.base, BUTTON.ghost, BUTTON.small)}
              disabled={refreshing}
              onClick={onRefresh}
            >
              <RefreshCw className={refreshing ? 'animate-spin' : undefined} />
              Refresh address
            </button>
          ) : null}
        </div>
      ) : null}
      {detail.publicLink ? (
        <div className={PUBLIC_LINK_CLASSES}>
          <div className={LAYOUT.fill}>
            <div className={TEXT.caption}>Public tracking link</div>
            <div
              className={cn(
                TEXT.mono,
                'text-[12.5px] [overflow-wrap:anywhere]'
              )}
              title={detail.publicLink}
            >
              {detail.publicLink.replace(/^https?:\/\//, '')}
            </div>
          </div>
          <TrackingCopyButton
            text={detail.publicLink}
            label="public tracking link"
          />
          <a
            href={detail.publicLink}
            target="_blank"
            rel="noreferrer"
            className={cn(BUTTON.base, BUTTON.outline, BUTTON.small)}
          >
            <ExternalLink />
            Open
          </a>
        </div>
      ) : null}
    </TrackingCard>
  );
}

/** E-way bill: number, validity, and a warning when it runs out before the drop. */
export function TrackingEwayCard({ detail }: { detail: TrackingLoadDetail }) {
  if (!detail.ewayBillNumber && !detail.ewayExpiry) return null;
  const delivered = isDeliveredStatus(detail.load.rawStatus);
  return (
    <TrackingCard title="E-way bill">
      <dl className={KEY_VALUE_LIST_CLASSES}>
        <dt>Number</dt>
        <dd className={TEXT.mono}>{detail.ewayBillNumber ?? '—'}</dd>
        <dt>Valid till</dt>
        <dd>
          {detail.ewayExpiry ? formatTrackingTime(detail.ewayExpiry) : '—'}
        </dd>
      </dl>
      {detail.ewayAtRisk && !delivered ? (
        <div
          className={cn(ALERT.base, ALERT.red, '!mt-[12px] !mr-0 !mb-0 !ml-0')}
        >
          <AlertTriangle />
          <div>
            Expires before the truck can reach the drop. Ask the shipper to
            extend it.
          </div>
        </div>
      ) : null}
    </TrackingCard>
  );
}

// The Contacts card's rows, in the design's order.
const CONTACT_ORDER: { id: string; role: string }[] = [
  { id: 'driver', role: 'Driver' },
  { id: 'broker', role: 'Broker' },
  { id: 'shipper', role: 'Shipper' },
  { id: 'loading-point', role: 'Loading point' },
  { id: 'unloading-point', role: 'Unloading point' },
  { id: 'shipper-sales', role: 'Shipper sales' },
  { id: 'trucker-sales', role: 'Trucker sales' },
];

/** Contacts: everyone Tracking may need to call, each number with a copy button. */
export function TrackingContactsCard({
  detail,
}: {
  detail: TrackingLoadDetail;
}) {
  const rows = CONTACT_ORDER.map(({ id, role }) => {
    if (id === 'shipper') {
      return {
        id,
        role,
        name: detail.shipperContact,
        phone: detail.shipperPhone ?? '',
      };
    }
    const found = detail.contacts.find((contact) => contact.id === id);
    return { id, role, name: found?.name ?? '—', phone: found?.phone ?? '' };
  }).filter((row) => row.name !== '—' || row.phone);
  return (
    <TrackingCard title="Contacts" bodyClassName="pt-1.5">
      {rows.length ? (
        <ul className={cn(SIDE_LIST_CLASSES, '[&_li]:gap-2')}>
          {rows.map((row) => (
            <li key={row.id}>
              <div className={LAYOUT.fill}>
                <div className={TEXT.caption}>{row.role}</div>
                <div className={cn(TEXT.strong, '!text-[13.5px]')}>
                  {row.name === '—' ? 'Name not added' : row.name}
                </div>
              </div>
              {row.phone ? (
                <>
                  <span className={cn(TEXT.mono, CONTACT_PHONE_CLASSES)}>
                    {groupPhone(row.phone)}
                  </span>
                  <TrackingCopyButton
                    text={row.phone}
                    label={`${row.role.toLowerCase()} number`}
                  />
                </>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <div className={TEXT.sub}>No contacts on this load yet.</div>
      )}
    </TrackingCard>
  );
}
