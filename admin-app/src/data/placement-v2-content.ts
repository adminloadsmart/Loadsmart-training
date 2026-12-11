import type { PipTone } from '@/types/common';
import type {
  ActionCount,
  CallParty,
  ChecklistItem,
  ExtendReason,
  FloorApprovalKind,
  LoadPageTab,
  LostReason,
  NextStepAction,
  NotLowestReason,
  PlacementStatus,
  PlacementStep,
  QueueTab,
  QueueView,
  TimelineFilter,
  TruckCancelReason,
} from '@/types/placement-v2';

/** Placement console v2 — the work queue's words (handover prototype "Placement · Loadsmart
 *  Admin", ADM-PLC-001). */
export const PLACEMENT_QUEUE_PAGE = {
  title: 'Placement',
  subtitle: 'ADM-PLC-001 · work queue',
  searchPlaceholder: 'Load ID, reference, shipper, lane or truck',
  export: 'Export',
  footer:
    'Sorted by reporting time, soonest first. A red edge marks a load reporting within 4 hours with no Loadsmart bid at the shipper.',
  /** New loads and All loads list the newest load first. */
  footerNewest:
    'Newest loads first. A red edge marks a load reporting within 4 hours with no Loadsmart bid at the shipper.',
  emptyTitle: 'Nothing here',
  emptyNew: 'Every posted load has an owner.',
  emptyMine: 'Claim a load from New loads to start working it.',
} as const;

/** The four action cards above the queue: each filters the list. Dot colours as the prototype. */
export const ACTION_COUNT_CARDS: {
  id: ActionCount;
  label: string;
  dot: string;
}[] = [
  {
    id: 'reporting_soon_no_bid',
    label: 'Reporting within 4 h, no bid at the shipper',
    dot: 'bg-red-700',
  },
  {
    id: 'waiting_on_you',
    label: 'Bids or shipper prices waiting on you',
    dot: 'bg-primary',
  },
  {
    id: 'memo_expiring',
    label: 'Memo expiring within 40 min',
    dot: 'bg-warning',
  },
  { id: 'unclaimed', label: 'Unclaimed loads', dot: 'bg-slate-300' },
];

/** New loads · My loads · All loads (Super Admin has no My loads). */
export const QUEUE_VIEW_LABELS: Record<QueueView, string> = {
  new: 'New loads',
  mine: 'My loads',
  all: 'All loads',
};

/** My loads filters, in the prototype's order ("Active" first). */
export const QUEUE_TAB_LABELS: Record<QueueTab, string> = {
  all_active: 'Active',
  to_send: 'Bids to send',
  collecting_bids: 'Collecting bids',
  with_shipper: 'With shipper',
  truck_and_driver: 'Truck and driver',
  memo_sent: 'Memo sent',
  no_broker_matched: 'No broker matched',
  memo_accepted: 'Memo accepted',
  lost: 'Lost',
};

export const PLACEMENT_QUEUE_HEADERS = [
  'Load · owner',
  'Created',
  'Lane and truck',
  'Reports · bids close',
  'Price',
  'Bids · WhatsApp',
  'Status · next step',
] as const;

/** Status pills, as the prototype colours them. */
export const PLACEMENT_STATUS_PIPS: Record<
  PlacementStatus,
  { label: string; tone: PipTone }
> = {
  to_send: { label: 'To send', tone: 'blue' },
  no_broker_matched: { label: 'No broker matched', tone: 'red' },
  collecting_bids: { label: 'Collecting bids', tone: 'blue' },
  with_shipper: { label: 'With shipper', tone: 'amber' },
  shipper_negotiating: { label: 'Shipper negotiating', tone: 'amber' },
  floor_approval_pending: { label: 'Floor approval pending', tone: 'amber' },
  truck_and_driver: { label: 'Truck and driver', tone: 'blue' },
  memo_sent: { label: 'Memo sent', tone: 'blue' },
  memo_expired: { label: 'Memo expired', tone: 'red' },
  memo_accepted: { label: 'Memo accepted', tone: 'green' },
  lost: { label: 'Lost', tone: 'muted' },
  cancelled: { label: 'Cancelled', tone: 'muted' },
};

/** The next-step button under the status (a waiting state is plain text). */
export const NEXT_STEP_LABELS: Record<NextStepAction, string> = {
  send_rate_request: 'Send rate request',
  search_brokers: 'Search brokers',
  send_to_shipper: 'Send to shipper',
  call_brokers: 'Call brokers',
  review_bids: 'Review bids',
  call_shipper: 'Call shipper',
  await_approval: 'Waiting for Super Admin',
  remind_broker: 'Remind broker',
  enter_driver: 'Enter driver',
  send_memo: 'Send load memo',
  await_shipper: 'Waiting for shipper',
};

/** Polling instead of a socket (decision 10): the queue every 15 s, the bell every 30 s. */
export const QUEUE_POLL_MS = 15_000;
export const ALERTS_POLL_MS = 30_000;
export const QUEUE_PAGE_SIZE = 10;

// --- The load page (ADM-PLC-010, Figma 1:4319) --------------------------------------------------

export const LOAD_TAB_LABELS: Record<LoadPageTab, string> = {
  brokers_and_bids: 'Brokers and bids',
  shipper_bid: 'Shipper bid',
  truck_and_driver: 'Truck and driver',
  load_memo: 'Load memo',
  timeline: 'Timeline',
};

export const STEP_LABELS: Record<PlacementStep, string> = {
  send_requirement: 'Send requirement',
  collect_bids: 'Collect bids',
  bid_with_shipper: 'Bid with shipper',
  truck_and_driver: 'Truck and driver',
  load_memo: 'Load memo',
  accepted: 'Accepted',
};

/** "Finished steps have a View link that opens that step's tab." */
export const STEP_TABS: Record<PlacementStep, LoadPageTab> = {
  send_requirement: 'brokers_and_bids',
  collect_bids: 'brokers_and_bids',
  bid_with_shipper: 'shipper_bid',
  truck_and_driver: 'truck_and_driver',
  load_memo: 'load_memo',
  accepted: 'timeline',
};

/** The outcomes each party's call can have (backend `outcomesFor`). */
export const CALL_OUTCOMES: Record<
  CallParty,
  readonly { id: string; label: string }[]
> = {
  broker: [
    { id: 'picked_up', label: 'Picked up' },
    { id: 'rate_agreed', label: 'Rate agreed' },
    { id: 'no_change', label: 'No change in rate' },
    { id: 'not_interested', label: 'Not interested' },
    { id: 'no_answer', label: 'No answer' },
    { id: 'busy', label: 'Busy' },
    { id: 'switched_off', label: 'Switched off' },
    { id: 'wrong_number', label: 'Wrong number' },
  ],
  shipper: [
    { id: 'revised_rate', label: 'Revised rate' },
    { id: 'accepted_our_bid', label: 'Accepted our bid' },
    { id: 'rejected_our_bid', label: 'Rejected our bid' },
    { id: 'no_change', label: 'No change' },
    { id: 'no_answer', label: 'No answer' },
  ],
  shipper_sales: [
    { id: 'picked_up', label: 'Picked up' },
    { id: 'no_answer', label: 'No answer' },
    { id: 'busy', label: 'Busy' },
  ],
  trucker_sales: [
    { id: 'picked_up', label: 'Picked up' },
    { id: 'no_answer', label: 'No answer' },
    { id: 'busy', label: 'Busy' },
  ],
  driver: [
    { id: 'picked_up', label: 'Picked up' },
    { id: 'no_answer', label: 'No answer' },
    { id: 'busy', label: 'Busy' },
  ],
};

/** "What was discussed: required unless the call was not picked up." */
export const NOT_PICKED_UP_OUTCOMES = [
  'no_answer',
  'busy',
  'switched_off',
  'wrong_number',
];

export const EXTEND_REASON_LABELS: Record<ExtendReason, string> = {
  shipper_asked_more_time: 'Shipper asked for more time',
  few_bids_on_lane: 'Few bids on this lane',
  brokers_confirming_trucks: 'Brokers confirming trucks',
  other: 'Other',
};

/** "Sending a broker who isn't the lowest (P1) needs a reason." */
export const NOT_LOWEST_REASON_LABELS: Record<NotLowestReason, string> = {
  truck_too_far: 'Lower bidder’s truck is too far',
  broker_denied_on_call: 'Lower bidder denied on call',
  poor_past_service: 'Poor past service',
  broker_not_reachable: 'Lower bidder not reachable',
  other: 'Other',
};

/** Polling while a load page is open: bids and WhatsApp reads arrive without a refresh. */
export const LOAD_POLL_MS = 15_000;

// --- Shipper bid (ADM-PLC-012) ------------------------------------------------------------------

export const FLOOR_KIND_LABELS: Record<FloorApprovalKind, string> = {
  send_bid: "Send Loadsmart's bid",
  shipper_price: "Accept the shipper's price",
  call_rate: 'Rate agreed on a call',
};

// --- Truck and driver (ADM-PLC-013) -------------------------------------------------------------

export const CHECKLIST_LABELS: Record<ChecklistItem, string> = {
  rate_agreed: 'Rate agreed with the shipper',
  truck_cleared: 'Truck cleared on Vahan',
  dl_verified: 'DL verified on Sarathi',
  driver_entered: 'Driver name and mobile entered',
};

export const TRUCK_CANCEL_REASON_LABELS: Record<TruckCancelReason, string> = {
  truck_broke_down: 'Truck broke down before loading',
  driver_refused: 'Driver refused the trip',
  broker_gave_truck_elsewhere: 'Broker gave the truck elsewhere',
  truck_cant_reach: "Truck can't reach on time",
  other: 'Other',
};

// --- Mark lost (ADM-PLC-027) --------------------------------------------------------------------

export const LOST_REASON_LABELS: Record<LostReason, string> = {
  no_truck_before_close: 'No truck found before bidding closed',
  placed_with_own_transporter: "Placed with the shipper's own transporter",
  shipper_price_too_low: "Shipper's price too low for this lane",
  shipper_cancelled: 'Shipper cancelled the load',
  other: 'Other',
};

// --- Timeline (ADM-PLC-015) ---------------------------------------------------------------------

export const TIMELINE_FILTER_LABELS: Record<TimelineFilter, string> = {
  all: 'All',
  calls: 'Calls',
  whatsapp: 'WhatsApp',
  bids: 'Bids',
  shipper: 'Shipper',
  system: 'System',
};
