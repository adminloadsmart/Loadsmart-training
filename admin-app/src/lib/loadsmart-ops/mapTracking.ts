import { stageIndexOf } from '@/data/tracking-content';
import type { PipTone } from '@/types/common';
import { initialsOf } from '@/lib/loadsmart-ops/format';
import type { TrackingLoad } from '@/types/components/tracking';
import type { AllLoadsItem, TrackingInboxItem } from '@/types/loadsmart-ops';

type StatusMeta = {
  label: string;
  tone: PipTone;
  /** Index into TRACKING_STAGES. */
  stageIndex: number;
};

const STATUS_META: Record<string, StatusMeta> = {
  created: {
    label: 'Created',
    tone: 'muted',
    stageIndex: stageIndexOf('posted'),
  },
  bids_received: {
    label: 'Bids received',
    tone: 'muted',
    stageIndex: stageIndexOf('bids'),
  },
  truck_assigned: {
    label: 'Truck assigned',
    tone: 'purple',
    stageIndex: stageIndexOf('assigned'),
  },
  in_transit_loading: {
    label: 'In transit for loading',
    tone: 'purple',
    stageIndex: stageIndexOf('transit-loading'),
  },
  reached_loading: {
    label: 'Reached loading point',
    tone: 'amber',
    stageIndex: stageIndexOf('reached-loading'),
  },
  loaded: {
    label: 'Loaded',
    tone: 'blue',
    stageIndex: stageIndexOf('loaded'),
  },
  in_transit_unloading: {
    label: 'In transit for unloading',
    tone: 'blue',
    stageIndex: stageIndexOf('transit'),
  },
  reached_unloading: {
    label: 'Reached unloading point',
    tone: 'purple',
    stageIndex: stageIndexOf('reached-unloading'),
  },
  delivered_ok: {
    label: 'Delivered without issues',
    tone: 'green',
    stageIndex: stageIndexOf('delivered'),
  },
  delivered_with_issues: {
    label: 'Delivered with issues',
    tone: 'red',
    stageIndex: stageIndexOf('delivered'),
  },
  invoice_generated: {
    label: 'Invoice generated',
    tone: 'green',
    stageIndex: stageIndexOf('settled'),
  },
  payment: {
    label: 'Payment',
    tone: 'green',
    stageIndex: stageIndexOf('settled'),
  },
  closed: {
    label: 'Closed',
    tone: 'muted',
    stageIndex: stageIndexOf('settled'),
  },
};

const FALLBACK_META: StatusMeta = {
  label: 'Unknown',
  tone: 'muted',
  stageIndex: 0,
};

/**
 * One inbox row for the Tracking list. The load panel maps through here too, with a plain
 * AllLoadsItem: the inbox-only fields (tracking tag, payment status, location) are then null.
 * @param ownerNames staff id -> full name, to show the desk owner's initials.
 */
export function mapTrackingItem(
  item: AllLoadsItem & Partial<TrackingInboxItem>,
  currentUserId: string | undefined,
  ownerNames: ReadonlyMap<string, string> = new Map()
): TrackingLoad {
  const meta = STATUS_META[item.movement.status] ?? FALLBACK_META;
  const owner = item.owners.tracking;

  return {
    id: item.loadId,
    loadNo: item.lrNumber ?? item.code,
    code: item.code,
    lrNumber: item.lrNumber ?? null,
    from: item.route.fromCity ?? '—',
    to: item.route.toCity ?? '—',
    // Not in the inbox response.
    fromState: '',
    toState: '',
    // The inbox list doesn't need the carrier check — only the load detail screen does, and it
    // overrides this with the real value from the load panel's `route`.
    isLoadsmartCarrier: false,
    rawStatus: item.movement.status,
    reportingAt: item.loadingAt,
    since: item.movement.since,
    advanceStatus: item.carrierAdvance ?? null,
    shipper: item.shipper.name ?? '—',
    broker: item.truck.carrier ?? '—',
    vehicleNo: item.truck.vehicleNumber ?? '—',
    vehicleSpec: item.truck.driverName ?? '',
    milestone: { label: meta.label, tone: meta.tone },
    stageIndex: meta.stageIndex,
    trackingTag: item.trackingTag ?? null,
    paymentStatus: item.paymentStatus ?? null,
    location: item.location ?? null,
    openAlerts: item.openAlerts ?? 0,
    nextAction: item.nextAction ?? null,
    // The inbox returns owner ids; the name comes from the staff list when it is readable.
    owner: owner
      ? ownerNames.has(owner)
        ? initialsOf(ownerNames.get(owner) as string)
        : '•'
      : null,
    isMine: Boolean(owner && owner === currentUserId),
    freight: item.money.carrierFreight ?? 0,
    shipperFreight: item.money.shipperFreight ?? null,
  };
}

/** A load status as the stage pill shows it ("In transit for unloading"). */
export function loadStageLabel(status: string): string {
  return STATUS_META[status]?.label ?? status.replace(/_/g, ' ');
}
