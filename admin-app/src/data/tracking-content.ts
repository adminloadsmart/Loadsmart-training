import type { TrackingStage } from '@/types/components/tracking';

export const TRACKING_PAGE = {
  title: 'Tracking',
  crumb: 'From the accepted load memo to the POD image',
} as const;

export const TRACKING_PAGE_SIZE = 7;

// The eleven milestone gates every tracked load passes through, in order. Look a stage up by id
// (stageIndexOf), never by number — the list grows.
export const TRACKING_STAGES: TrackingStage[] = [
  { id: 'posted', label: 'Created' },
  { id: 'bids', label: 'Bids received' },
  { id: 'confirmed', label: 'Rate & truck confirmed' },
  { id: 'assigned', label: 'Truck assigned' },
  // "Start the trip": the truck is on its way to the loading point (in_transit_loading).
  { id: 'transit-loading', label: 'In transit for loading' },
  { id: 'reached-loading', label: 'Reached loading point' },
  { id: 'loaded', label: 'Loaded' },
  { id: 'transit', label: 'In transit for unloading' },
  { id: 'reached-unloading', label: 'Reached unloading point' },
  { id: 'delivered', label: 'Delivered' },
  { id: 'settled', label: 'Closed' },
];

/** The shipper's name for the load's own status where one admin step covers several of the
 *  shipper's: Delivered (with / without issues) and Closed (Invoice generated, Payment). */
const STATUS_STEP_LABELS: Record<string, string> = {
  delivered_ok: 'Delivered without issues',
  delivered_with_issues: 'Delivered with issues',
  invoice_generated: 'Invoice generated',
  payment: 'Payment',
};

/** A step's name as the shipper sees it: the load's current step takes the shipper's name for
 *  its exact status. */
export function trackingStageLabel(
  index: number,
  currentIndex: number,
  rawStatus: string
): string {
  const stage = TRACKING_STAGES[index];
  if (!stage) return '';
  if (index === currentIndex)
    return STATUS_STEP_LABELS[rawStatus] ?? stage.label;
  return stage.label;
}

/** A stage's index in TRACKING_STAGES, by its id. */
export const stageIndexOf = (id: TrackingStage['id']) =>
  TRACKING_STAGES.findIndex((stage) => stage.id === id);
