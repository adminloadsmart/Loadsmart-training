'use client';

import * as React from 'react';
import {
  AlertTriangle,
  Camera,
  Check,
  Clock,
  FileText,
  Inbox,
  IndianRupee,
  Phone,
  Route,
  Truck,
  Upload,
  User,
} from 'lucide-react';

import {
  MarkStageDrawer,
  type ManualStage,
} from '@/components/tracking/drawers/MarkStageDrawer';
import { TrackingButton } from '@/components/tracking/ui/TrackingDrawer';
import { formatRupees, formatTrackingTime } from '@/lib/loadsmart-ops/format';
import { cn } from '@/lib/utils';
import type {
  TrackingDetailTab,
  TrackingLoadDetail,
} from '@/types/components/tracking';
import { LAYOUT, NEXT_STEP } from '@/data/console-ui';

type Tone = 'blue' | 'amber' | 'red' | 'green';

/** The design's next-step box (.next, with the amber / red / green tones). */
function Banner({
  tone,
  icon,
  title,
  text,
  children,
}: {
  tone: Tone;
  icon: React.ReactNode;
  title: string;
  text?: string;
  children?: React.ReactNode;
}) {
  return (
    <section
      aria-label="Next step"
      className={cn(NEXT_STEP.base, NEXT_STEP[tone])}
    >
      <div data-slot="icon">{icon}</div>
      <div className={NEXT_STEP.text}>
        <h2>{title}</h2>
        {text ? <p>{text}</p> : null}
      </div>
      {children ? <div className={LAYOUT.buttonRow}>{children}</div> : null}
    </section>
  );
}

const MARK_LABELS: Record<ManualStage, string> = {
  in_transit_loading: 'Mark in transit for loading',
  reached_loading: 'Mark reached loading point',
  in_transit_unloading: 'Mark in transit for unloading',
  reached_unloading: 'Mark reached unloading point',
};

/** A "Mark …" button: opens the confirm modal, or sits disabled with the reason as its tooltip
 *  (on a wrapper, since a disabled button shows no tooltip). */
function MarkButton({
  to,
  blocked,
  outline = false,
  onMark,
}: {
  to: ManualStage;
  blocked?: string | null;
  outline?: boolean;
  onMark: (to: ManualStage) => void;
}) {
  return (
    <span title={blocked ?? undefined}>
      <TrackingButton
        variant={outline ? 'outline' : 'default'}
        label={MARK_LABELS[to]}
        disabled={Boolean(blocked)}
        onClick={() => onMark(to)}
      />
    </span>
  );
}

/**
 * "What to do next" for the load, worked out from its stage, papers and advance — the banner under
 * the header in the Tracking design. Each button opens the drawer or tab that does it.
 */
export function TrackingNextStep({
  detail,
  onClaim,
  onTab,
  onUpload,
  onUploadPod,
  onAdvance,
  onPay,
  onApprove,
  onLocation,
  onCall,
  canManage = false,
}: {
  detail: TrackingLoadDetail;
  onClaim: () => void;
  onTab: (tab: TrackingDetailTab) => void;
  /** Opens the Documents tab with the upload drawer open. */
  onUpload: () => void;
  /** Opens the POD tab with the Upload POD drawer open. */
  onUploadPod: () => void;
  onAdvance: () => void;
  /** Opens the Record advance payment drawer. */
  onPay: () => void;
  onApprove: () => void;
  onLocation: () => void;
  onCall: () => void;
  /** Super Admin: works the load even when someone else owns it. */
  canManage?: boolean;
}) {
  const [marking, setMarking] = React.useState<ManualStage | null>(null);
  const banner = nextStepBanner({
    detail,
    onClaim,
    onTab,
    onUpload,
    onUploadPod,
    onAdvance,
    onPay,
    onApprove,
    onLocation,
    onCall,
    onMark: setMarking,
    canManage,
  });
  return (
    <>
      {banner}
      {marking ? (
        <MarkStageDrawer
          loadId={detail.load.id}
          reference={detail.elrNumber ?? detail.load.loadNo}
          fromLabel={detail.load.milestone.label}
          to={marking}
          onClose={() => setMarking(null)}
        />
      ) : null}
    </>
  );
}

function nextStepBanner({
  detail,
  onClaim,
  onTab,
  onUpload,
  onUploadPod,
  onAdvance,
  onPay,
  onLocation,
  onCall,
  onMark,
  onApprove,
  canManage,
}: {
  detail: TrackingLoadDetail;
  onClaim: () => void;
  onTab: (tab: TrackingDetailTab) => void;
  onUpload: () => void;
  onUploadPod: () => void;
  onAdvance: () => void;
  onPay: () => void;
  onApprove: () => void;
  onLocation: () => void;
  onCall: () => void;
  onMark: (to: ManualStage) => void;
  canManage: boolean;
}): React.ReactNode {
  const { load, trackingOwner, advance, currentLocation } = detail;
  const advanceName = `Advance${advance?.number ? ` ${advance.number}` : ''}`;
  // Super Admin's own step comes first, whatever the load's stage.
  if (canManage && advance && ['raised', 'on_hold'].includes(advance.status)) {
    return (
      <Banner
        tone="amber"
        icon={<IndianRupee />}
        title={`${advanceName} for ${formatRupees(advance.gross)}`}
        text={`Waiting for your approval. Net transfer after TDS is ${formatRupees(advance.net)}.`}
      >
        <TrackingButton
          variant="outline"
          label="Open charges and advance"
          onClick={() => onTab('charges')}
        />
        <TrackingButton label="Approve advance" onClick={onApprove} />
      </Banner>
    );
  }
  const toApprove = detail.charges.filter(
    (charge) => charge.status === 'pending_admin'
  ).length;
  if (canManage && toApprove) {
    return (
      <Banner
        tone="amber"
        icon={<IndianRupee />}
        title={`${toApprove} ${toApprove === 1 ? 'charge' : 'charges'} waiting for your approval`}
      >
        <TrackingButton
          label="Review charges"
          onClick={() => onTab('charges')}
        />
      </Banner>
    );
  }
  const eta = currentLocation.eta !== '—' ? currentLocation.eta : null;

  if (!trackingOwner) {
    return (
      <Banner
        tone="blue"
        icon={<Inbox />}
        title="Claim this load to start"
        text="Once claimed, it moves to your My loads and nobody else in Tracking works it."
      >
        <TrackingButton label="Claim load" onClick={onClaim} />
      </Banner>
    );
  }
  if (
    !trackingOwner.isMe &&
    !canManage &&
    !['delivered_ok', 'delivered_with_issues'].includes(load.rawStatus)
  ) {
    return (
      <Banner
        tone="blue"
        icon={<User />}
        title={`${trackingOwner.name} is working this load`}
        text={load.milestone.label}
      />
    );
  }

  switch (load.rawStatus) {
    case 'truck_assigned':
      return eta ? (
        <Banner
          tone="blue"
          icon={<Truck />}
          title="Waiting for the truck to start"
          text={`ETA to the loading point ${eta}. The stage moves on its own when the driver taps Start trip or the truck moves 3 km.`}
        >
          <MarkButton to="in_transit_loading" outline onMark={onMark} />
        </Banner>
      ) : (
        <Banner
          tone="amber"
          icon={<Phone />}
          title="Call the driver for his location and ETA"
          text="Ask where he is now and when he will reach the loading point. The ETA you enter shows on the shipper portal."
        >
          <TrackingButton
            variant="outline"
            label={
              <>
                <Phone />
                Log a call
              </>
            }
            onClick={onCall}
          />
          <TrackingButton label="Enter location and ETA" onClick={onLocation} />
          <MarkButton to="in_transit_loading" outline onMark={onMark} />
        </Banner>
      );
    case 'in_transit_loading':
      return (
        <Banner
          tone="blue"
          icon={<Truck />}
          title="On the way to the loading point"
          text={`${currentLocation.city !== '—' ? `${currentLocation.city}. ` : ''}ETA ${eta ?? 'not entered'}. Moves on its own on entering the loading point geofence.`}
        >
          <TrackingButton
            variant="outline"
            label="Update location"
            onClick={onLocation}
          />
          <MarkButton to="reached_loading" onMark={onMark} />
        </Banner>
      );
    case 'reached_loading': {
      const missing = detail.advanceChecks.filter((check) => !check.done);
      return missing.length ? (
        <Banner
          tone="amber"
          icon={<FileText />}
          title="Collect the loading documents"
          text={`Still needed to mark Loaded: ${missing
            .map((check) => check.label.replace(/ approved$/, '').toLowerCase())
            .join(', ')}.`}
        >
          <TrackingButton
            variant="outline"
            label="Open documents"
            onClick={() => onTab('documents')}
          />
          <TrackingButton
            label={
              <>
                <Upload />
                Upload document
              </>
            }
            onClick={onUpload}
          />
        </Banner>
      ) : (
        <Banner
          tone="green"
          icon={<Check />}
          title="Loading documents are approved"
          text="The load moves to Loaded next. The advance can be raised once it is loaded."
        >
          <TrackingButton
            variant="outline"
            label="Open documents"
            onClick={() => onTab('documents')}
          />
        </Banner>
      );
    }
    case 'loaded':
      if (!advance || advance.status === 'rejected') {
        // The advance is raised only on an approved loading slip.
        if (detail.slipState !== 'approved') {
          const pending = detail.slipState === 'pending';
          return (
            <Banner
              tone="amber"
              icon={<IndianRupee />}
              title="Raise the broker advance"
              text={
                pending
                  ? 'The loading slip is waiting for review. Approve it to raise the advance.'
                  : 'Upload the loading slip first. The advance is raised only on an approved slip.'
              }
            >
              {pending ? (
                <TrackingButton
                  label="Review loading slip"
                  onClick={() => onTab('documents')}
                />
              ) : (
                <TrackingButton
                  label={
                    <>
                      <Upload />
                      Upload loading slip
                    </>
                  }
                  onClick={onUpload}
                />
              )}
            </Banner>
          );
        }
        return (
          <Banner
            tone="blue"
            icon={<IndianRupee />}
            title="Raise the broker advance"
            text={`Agreed carrier freight ${formatRupees(load.freight || null)}. The truck leaves the loading point only after the advance is paid.`}
          >
            <TrackingButton label="Raise advance request" onClick={onAdvance} />
          </Banner>
        );
      }
      // The backend calls a requested advance `raised`.
      if (
        advance.status === 'raised' ||
        advance.status === 'requested' ||
        advance.status === 'on_hold'
      ) {
        return (
          <Banner
            tone="amber"
            icon={<Clock />}
            title={`${advanceName} is waiting for Super Admin`}
            text={`${formatRupees(advance.gross)} requested. Net transfer after TDS ${formatRupees(advance.net)}.`}
          >
            <TrackingButton
              variant="outline"
              label="Open charges and advance"
              onClick={() => onTab('charges')}
            />
          </Banner>
        );
      }
      if (advance.status === 'approved') {
        return (
          <Banner
            tone="blue"
            icon={<IndianRupee />}
            title={`${advanceName} approved. Follow up with accounts`}
            text={
              trackingOwner.isMe
                ? `Net transfer ${formatRupees(advance.net)} after TDS. Record the payment once accounts send the UTR.`
                : `Net transfer ${formatRupees(advance.net)} after TDS. ${trackingOwner.name} records the payment.`
            }
          >
            <TrackingButton
              variant="outline"
              label="Open charges and advance"
              onClick={() => onTab('charges')}
            />
            {trackingOwner.isMe ? (
              <TrackingButton label="Record payment" onClick={onPay} />
            ) : null}
          </Banner>
        );
      }
      if (advance.status !== 'paid') {
        return (
          <Banner
            tone="amber"
            icon={<Clock />}
            title="Advance not paid yet"
            text="The truck leaves the loading point only after the advance is paid."
          >
            <MarkButton
              to="in_transit_unloading"
              blocked="Record the advance payment first"
              onMark={onMark}
            />
          </Banner>
        );
      }
      return (
        <Banner
          tone="green"
          icon={<Check />}
          title="Advance paid. Waiting for the truck to leave"
          text="Mark it once the truck leaves; tracking also moves it when the truck leaves the loading point."
        >
          <MarkButton to="in_transit_unloading" onMark={onMark} />
        </Banner>
      );
    case 'in_transit_unloading': {
      const late = detail.deliveryTiming === 'late';
      const timing = [
        `ETA ${eta ?? 'not entered'}`,
        detail.promisedText ? `Promised ${detail.promisedText}` : null,
      ]
        .filter(Boolean)
        .join(' · ');
      return (
        <Banner
          tone={late ? 'red' : 'blue'}
          icon={late ? <AlertTriangle /> : <Route />}
          title={late ? 'Running late to the drop' : 'On the way to the drop'}
          text={
            late
              ? `${timing}. Call the driver and tell the shipper the new time.`
              : `${timing}. Moves on its own on entering the unloading point geofence.`
          }
        >
          {late ? (
            <TrackingButton
              variant="outline"
              label={
                <>
                  <Phone />
                  Log a call
                </>
              }
              onClick={onCall}
            />
          ) : null}
          <MarkButton to="reached_unloading" outline onMark={onMark} />
        </Banner>
      );
    }
    case 'reached_unloading':
      // Delivery needs the signed LR: a truck released without one gets it before the POD.
      if (!detail.signedLrOnFile)
        return (
          <Banner
            tone="amber"
            icon={<FileText />}
            title="Get the signed LR before the POD"
            text="The load can't be marked delivered without the signed LR. Ask the driver to send it, or upload it here."
          >
            <TrackingButton
              variant="outline"
              label="Open documents"
              onClick={() => onTab('documents')}
            />
            <TrackingButton
              label={
                <>
                  <Upload />
                  Upload document
                </>
              }
              onClick={onUpload}
            />
          </Banner>
        );
      return (
        <Banner
          tone="blue"
          icon={<Camera />}
          title="Upload the POD image"
          text="Take the POD front and back from the driver and record whether it was delivered with or without issues."
        >
          <TrackingButton
            label={
              <>
                <Upload />
                Upload POD
              </>
            }
            onClick={onUploadPod}
          />
        </Banner>
      );
    case 'delivered_with_issues':
      return (
        <Banner
          tone="red"
          icon={<AlertTriangle />}
          title="Delivered with issues"
          text="Ticket raised to Customer Support. They handle the issue with the shipper. Charges can still be added."
        />
      );
    default: {
      const delivered = detail.journey.find(
        (step) => step.status === 'delivered_ok'
      );
      return (
        <Banner
          tone="green"
          icon={<Check />}
          title={
            load.rawStatus === 'delivered_ok'
              ? 'Delivered without issues'
              : load.milestone.label
          }
          text={`Sent to Payables and Receivables${
            delivered ? ` on ${formatTrackingTime(delivered.at)}` : ''
          }. Charges can still be added.`}
        />
      );
    }
  }
}
