import type { PipTone } from '@/types/common';
import type {
  TrackingDeskView,
  TrackingNextAction,
  TrackingPaymentStatus,
  TrackingTagValue,
} from '@/types/loadsmart-ops';

/**
 * The Tracking console (list + load page) as designed in "Tracking · Loadsmart Admin": a queue
 * card of views on the left, the loads table on the right, and on the load page a header, a
 * next-step banner, tabs and side cards.
 */

export type TrackingView = TrackingDeskView;

/** The stages a tracked load moves through — the sub-filters under My loads. */
export const TRACKING_STAGE_FILTERS = [
  { id: 'truck_assigned', label: 'Truck assigned' },
  { id: 'in_transit_loading', label: 'In transit for loading' },
  { id: 'reached_loading', label: 'Reached loading point' },
  { id: 'loaded', label: 'Loaded' },
  { id: 'in_transit_unloading', label: 'In transit for unloading' },
  { id: 'reached_unloading', label: 'Reached unloading point' },
  { id: 'delivered_ok', label: 'Delivered without issues' },
  { id: 'delivered_with_issues', label: 'Delivered with issues' },
] as const;

export type TrackingStageFilter = (typeof TRACKING_STAGE_FILTERS)[number]['id'];

/** The journey on the Trip tab, in order. Delivered is one step, with or without issues. */
export const TRACKING_JOURNEY_STEPS = [
  {
    id: 'truck_assigned',
    label: 'Truck assigned',
    how: 'Shipper accepts the load memo',
  },
  {
    id: 'in_transit_loading',
    label: 'In transit for loading',
    how: 'Driver taps Start trip or the truck moves. Or mark it after a driver call',
  },
  {
    id: 'reached_loading',
    label: 'Reached loading point',
    how: 'Truck enters the loading point geofence. Or mark it after a call',
  },
  {
    id: 'loaded',
    label: 'Loaded',
    how: 'Once the goods invoice and e-way bill are approved. The signed LR can follow',
  },
  {
    id: 'in_transit_unloading',
    label: 'In transit for unloading',
    how: 'Truck leaves the loading point. Needs the advance paid',
  },
  {
    id: 'reached_unloading',
    label: 'Reached unloading point',
    how: 'Truck enters the unloading point geofence. Or mark it after a call',
  },
] as const;

/** Statuses at or past delivery. */
export const DELIVERED_STATUSES = [
  'delivered_ok',
  'delivered_with_issues',
  'invoice_generated',
  'payment',
  'closed',
];

/** From the truck reaching the drop onwards. */
export const AT_DROP_OR_LATER = ['reached_unloading', ...DELIVERED_STATUSES];

/** From Loaded onwards. */
export const LOADED_OR_LATER = [
  'loaded',
  'in_transit_unloading',
  ...AT_DROP_OR_LATER,
];

/** Loaded and on the way to the drop: the ETA is to the unloading point. */
export const TO_DROP_STATUSES = [
  'loaded',
  'in_transit_unloading',
  'reached_unloading',
];

export const isDeliveredStatus = (status: string) =>
  DELIVERED_STATUSES.includes(status);

type Pill = { label: string; tone: PipTone };

/** The carrier advance as the Payment column shows it. Nothing raised shows nothing. */
export const PAYMENT_STATUS_PILL: Record<TrackingPaymentStatus, Pill> = {
  payment_requested: { label: 'Payment requested', tone: 'amber' },
  payment_approved: { label: 'Payment approved', tone: 'blue' },
  payment_done: { label: 'Payment done', tone: 'green' },
};

/** What feeds the truck's location right now (the Tracking column). */
export const TRACKING_TAG_PILL: Record<TrackingTagValue, Pill> = {
  gps_active: { label: 'GPS active', tone: 'green' },
  sim_active: { label: 'SIM active', tone: 'green' },
  consent_pending: { label: 'Consent pending', tone: 'amber' },
  fastag_only: { label: 'FASTag only', tone: 'blue' },
  no_tracking: { label: 'No tracking', tone: 'red' },
};

export const DELIVERY_TIMING_PILL: Record<'on_time' | 'delayed', Pill> = {
  on_time: { label: 'On time', tone: 'green' },
  delayed: { label: 'Delayed', tone: 'red' },
};

/** The one thing Tracking should do next on the load. */
export const NEXT_ACTION_LABELS: Record<TrackingNextAction, string> = {
  claim: 'Claim the load',
  start_trip: 'Start the trip',
  mark_reached_loading: 'Mark reached loading',
  collect_documents: 'Collect LR, invoice and e-way bill',
  raise_advance: 'Raise the advance',
  await_advance_approval: 'Advance with Super Admin',
  record_advance_payment: 'Record the advance payment',
  mark_in_transit_unloading: 'Mark in transit for unloading',
  mark_reached_unloading: 'Mark reached unloading',
  upload_pod: 'Upload the POD',
};

export const TRACKING_CONSOLE_COPY = {
  views: {
    new: 'New loads',
    mine: 'My loads',
    alerts: 'Alerts',
  },
  empty: {
    new: [
      'New loads is clear',
      'Loads land here when the shipper accepts the load memo.',
    ],
    mine: ['No claimed loads', 'Claim a load from New loads to start.'],
    alerts: [
      'No open alerts',
      'Delays, e-way bill expiry, SIM consent and route alerts show here.',
    ],
  },
  searchPlaceholder:
    'Search LR, load ID, truck, driver, shipper, carrier or city',
} as const;

/** Alert rules by the part before the source ("DELAY-GPS" → Delayed), as the design names them. */
export const ALERT_RULE_LABELS: Record<string, string> = {
  DELAY: 'Delayed',
  INACT: 'No tracking data',
  NIGHT: 'Night driving',
  HALT: 'Halt',
  DEV: 'Route deviation',
  OVER: 'Overspeed',
  CONSENT: 'Consent not given',
  EWAY: 'E-way bill expiry',
};

/** "Delayed" from "DELAY-GPS"; an unknown rule shows as it is. */
export function alertRuleLabel(ruleId: string): string {
  return ALERT_RULE_LABELS[ruleId.split('-')[0]] ?? ruleId;
}

export const ALERT_SEVERITY_PILL: Record<
  string,
  { label: string; tone: PipTone }
> = {
  critical: { label: 'Critical', tone: 'red' },
  high: { label: 'High', tone: 'red' },
  medium: { label: 'Medium', tone: 'amber' },
  warning: { label: 'Warning', tone: 'amber' },
  info: { label: 'Info', tone: 'muted' },
};
