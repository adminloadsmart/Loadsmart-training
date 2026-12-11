'use client';

import { MapPin, Pencil, Phone, UserMinus, UserRoundCog } from 'lucide-react';

import { TrackingPlate } from '@/components/tracking/ui/TrackingPlate';
import { TrackingTag } from '@/components/tracking/ui/TrackingTag';
import { DELIVERED_STATUSES } from '@/data/tracking-console';
import { trackingStageLabel } from '@/data/tracking-content';
import { initialsOf } from '@/lib/loadsmart-ops/format';
import type { TrackingLoadDetail } from '@/types/components/tracking';
import { AVATAR, BUTTON, CARD, DETAIL_HEADER, LAYOUT } from '@/data/console-ui';
import { cn } from '@/lib/utils';

/** The load page's header card (.d-head): reference, route, stage and tracking tags, owner, actions. */
export function TrackingDetailHeader({
  detail,
  onClaim,
  onCall,
  onLocation,
  onEdit,
  canManageOwner,
  onReassign,
  onUnclaim,
  unclaiming,
}: {
  detail: TrackingLoadDetail;
  onClaim: () => void;
  onCall: () => void;
  onLocation: () => void;
  onEdit: () => void;
  /** The owner or Super Admin: may reassign the load or send it back to New loads. */
  canManageOwner: boolean;
  onReassign: () => void;
  onUnclaim: () => void;
  unclaiming: boolean;
}) {
  const { load, trackingOwner } = detail;
  const delivered = DELIVERED_STATUSES.includes(load.rawStatus);
  const stageTone =
    load.rawStatus === 'delivered_with_issues'
      ? 'red'
      : delivered
        ? 'green'
        : 'blue';

  return (
    <section className={cn(CARD.base, DETAIL_HEADER.base)}>
      <div className={DETAIL_HEADER.idBlock}>
        <h1>{detail.elrNumber ?? load.loadNo}</h1>
        <div className={DETAIL_HEADER.meta}>
          {detail.elrNumber ? <span>{load.loadNo}</span> : null}
          <span>
            <b>{load.shipper}</b>
          </span>
          <span>
            {load.from} → {load.to}
          </span>
          <span>Reporting {detail.pickupWindow}</span>
        </div>
        <div className={DETAIL_HEADER.tags}>
          <TrackingTag
            label={trackingStageLabel(
              load.stageIndex,
              load.stageIndex,
              load.rawStatus
            )}
            tone={stageTone}
          />
          <TrackingTag
            label={detail.trackingSource.label}
            tone={detail.trackingSource.tone}
          />
          {detail.deliveryTiming ? (
            <TrackingTag
              label={detail.deliveryTiming === 'late' ? 'Delayed' : 'On time'}
              tone={detail.deliveryTiming === 'late' ? 'red' : 'green'}
            />
          ) : null}
          {load.vehicleNo !== '—' ? (
            <TrackingPlate number={load.vehicleNo} />
          ) : null}
        </div>
      </div>
      <div className={LAYOUT.spacer} />
      <div className={DETAIL_HEADER.actions}>
        {trackingOwner ? (
          <div className={DETAIL_HEADER.owner}>
            <span className={cn(AVATAR.base, AVATAR.small)}>
              {initialsOf(trackingOwner.name)}
            </span>
            <div className="pr-[6px]">
              <div className={DETAIL_HEADER.ownerLabel}>Claimed by</div>
              <div className={DETAIL_HEADER.ownerName}>
                {trackingOwner.isMe
                  ? `${trackingOwner.name} (you)`
                  : trackingOwner.name}
              </div>
            </div>
          </div>
        ) : (
          <button
            type="button"
            className={cn(BUTTON.base, BUTTON.primary)}
            onClick={onClaim}
          >
            Claim load
          </button>
        )}
        <div className={LAYOUT.buttonRow}>
          {trackingOwner && canManageOwner && !delivered ? (
            <>
              <button
                type="button"
                className={cn(BUTTON.base, BUTTON.outline, BUTTON.small)}
                onClick={onReassign}
              >
                <UserRoundCog />
                Reassign
              </button>
              <button
                type="button"
                className={cn(BUTTON.base, BUTTON.outline, BUTTON.small)}
                disabled={unclaiming}
                onClick={onUnclaim}
              >
                <UserMinus />
                {unclaiming ? 'Unclaiming…' : 'Mark as unclaimed'}
              </button>
            </>
          ) : null}
          <button
            type="button"
            className={cn(BUTTON.base, BUTTON.outline, BUTTON.small)}
            onClick={onCall}
          >
            <Phone />
            Log a call
          </button>
          {!delivered ? (
            <>
              <button
                type="button"
                className={cn(BUTTON.base, BUTTON.outline, BUTTON.small)}
                onClick={onLocation}
              >
                <MapPin />
                Update location
              </button>
              <button
                type="button"
                className={cn(BUTTON.base, BUTTON.outline, BUTTON.small)}
                onClick={onEdit}
              >
                <Pencil />
                Edit load
              </button>
            </>
          ) : null}
        </div>
      </div>
    </section>
  );
}
