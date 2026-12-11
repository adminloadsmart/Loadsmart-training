import { stageIndexOf } from '@/data/tracking-content';
import type {
  DeliveryIssue,
  DeliveryOutcome,
  EditLoadField,
  PaymentRequestStatus,
  TrackingCallOutcome,
  TrackingContactRole,
  TrackingDetailTab,
  TruckBody,
  VerificationSource,
} from '@/types/components/tracking';
import type { PipTone } from '@/types/common';
import type { ChargeReplyTag, ChargePaidWith } from '@/types/loadsmart-ops';

export const TRACKING_DETAIL_TABS = [
  { id: 'trip', label: 'Trip' },
  { id: 'documents', label: 'Documents' },
  { id: 'charges', label: 'Charges and advance' },
  { id: 'pod', label: 'POD and delivery' },
  { id: 'calls', label: 'Calls' },
  { id: 'activity', label: 'Activity' },
] as const satisfies ReadonlyArray<{ id: TrackingDetailTab; label: string }>;

export const DEFAULT_TRACKING_DETAIL_TAB: TrackingDetailTab = 'trip';

// Compact milestone strip under the load header — each entry points at the
// TRACKING_STAGES index it represents.
export const MILESTONE_STRIP = [
  {
    id: 'memo',
    label: 'Memo confirmed',
    stageIndex: stageIndexOf('confirmed'),
  },
  {
    id: 'transit-loading',
    label: 'In transit for loading',
    stageIndex: stageIndexOf('transit-loading'),
  },
  {
    id: 'reached-loading',
    label: 'Reached loading point',
    stageIndex: stageIndexOf('reached-loading'),
  },
  { id: 'loaded', label: 'Loaded', stageIndex: stageIndexOf('loaded') },
  {
    id: 'transit',
    label: 'In transit for unloading',
    stageIndex: stageIndexOf('transit'),
  },
  {
    id: 'reached-unloading',
    label: 'Reached unloading point',
    stageIndex: stageIndexOf('reached-unloading'),
  },
  {
    id: 'delivered',
    label: 'Delivered',
    stageIndex: stageIndexOf('delivered'),
  },
] as const;

// LoadSmart never pays the broker for a charge before the shipper approves.
// The counts under each step come from the load's own charges.
export const CHARGE_APPROVAL_PATH = [
  { id: 'raised', title: 'Tracking', body: 'Adds the charge' },
  { id: 'shipper', title: 'Shipper', body: 'Approves first' },
  { id: 'super-admin', title: 'Super Admin', body: 'Approves next' },
  {
    id: 'accounts',
    title: 'Accounts Payable',
    body: 'Pays with the advance or balance',
  },
] as const;

export const PAYMENT_REQUEST_STEPS = [
  { id: 'requested', label: 'Requested' },
  { id: 'approved', label: 'Approved' },
  { id: 'paid', label: 'Payment done' },
] as const;

export const PAYMENT_STATUS_PIPS: Record<
  PaymentRequestStatus,
  { label: string; tone: PipTone }
> = {
  requested: { label: 'With Super Admin', tone: 'amber' },
  on_hold: { label: 'On hold', tone: 'amber' },
  rejected: { label: 'Rejected', tone: 'red' },
  approved: { label: 'Approved · awaiting UTR', tone: 'blue' },
  paid: { label: 'Payment done', tone: 'green' },
};

export const CALL_CONTACT_OPTIONS = [
  { value: 'driver', label: 'Driver' },
  { value: 'shipper', label: 'Shipper' },
  { value: 'broker', label: 'Broker' },
  { value: 'shipper-sales', label: 'Shipper sales' },
  { value: 'trucker-sales', label: 'Trucker sales' },
] as const satisfies ReadonlyArray<{
  value: TrackingContactRole;
  label: string;
}>;

// The outcomes the backend records for a call.
export const CALL_OUTCOME_OPTIONS: ReadonlyArray<{
  value: TrackingCallOutcome;
  label: string;
  description: string;
}> = [
  { value: 'connected', label: 'Connected', description: 'Spoke to them' },
  {
    value: 'no_answer',
    label: 'No answer',
    description: 'Rang, nobody picked up',
  },
  { value: 'busy', label: 'Busy', description: 'Line was engaged' },
  {
    value: 'switched_off',
    label: 'Switched off',
    description: 'Phone was off',
  },
  {
    value: 'wrong_number',
    label: 'Wrong number',
    description: 'Reached someone else',
  },
];

export const CALL_NOTES_MAX = 280;

export const CHARGE_TABLE_HEADERS = [
  'Charge Head',
  'Amount',
  'Proof',
  'Approval',
  'Paid With',
  'On Invoice',
];

export const CHARGE_COLUMN_WIDTHS = [
  '150px',
  '90px',
  '150px',
  '160px',
  '110px',
  '120px',
] as const;

export const CHARGE_REMARK_MAX = 140;

// The heads the backend accepts on POST /ls-charges (TRANSPORTER_CHARGE_HEADS).
export const CHARGE_TYPE_OPTIONS = [
  { value: 'loading', label: 'Loading / Labour' },
  { value: 'loading_detention', label: 'Loading detention' },
  { value: 'tarpaulin', label: 'Tarpaulin' },
  { value: 'overloading', label: 'Overloading' },
  { value: 'parking', label: 'Parking' },
  { value: 'godown', label: 'Godown' },
  { value: 'unloading', label: 'Unloading' },
  { value: 'unloading_detention', label: 'Unloading detention' },
  { value: 'toll', label: 'Toll / Entry tax' },
  { value: 'other', label: 'Other (remark required)' },
];

/** The kinds of answer Tracking gives to a shipper's question (backend CHARGE_REPLY_TAGS). */
export const CHARGE_REPLY_TAG_OPTIONS: ReadonlyArray<{
  value: ChargeReplyTag;
  label: string;
}> = [
  { value: 'clarification', label: 'Clarification' },
  { value: 'proof_shared', label: 'Proof shared' },
  { value: 'amount_revised', label: 'Amount revised' },
  { value: 'other', label: 'Other' },
];

export const CHARGE_REPLY_MAX = 1000;

export const VERIFICATION_SOURCE_OPTIONS: ReadonlyArray<{
  value: VerificationSource;
  label: string;
  description: string;
}> = [
  { value: 'driver', label: 'Driver phone', description: 'Called the driver' },
  { value: 'fastag', label: 'FASTag', description: 'Matched a toll ping' },
  {
    value: 'receiver',
    label: 'Receiver / loading point',
    description: 'Receiver or loading point confirmed',
  },
  { value: 'broker', label: 'Broker update', description: 'Broker confirmed' },
];

export const TRUCK_BODY_OPTIONS: ReadonlyArray<{
  value: TruckBody;
  label: string;
  description: string;
}> = [
  { value: 'open', label: 'Open body', description: 'Tarpaulin cover' },
  { value: 'closed', label: 'Closed body', description: 'Container / box' },
  {
    value: 'multi-axle',
    label: 'Multi-axle',
    description: 'Heavy / long haul',
  },
];

export const CALL_OUTCOME_PIPS = {
  connected: { label: 'Connected', tone: 'green' },
  no_answer: { label: 'No answer', tone: 'red' },
  busy: { label: 'Busy', tone: 'amber' },
  switched_off: { label: 'Switched off', tone: 'red' },
  wrong_number: { label: 'Wrong number', tone: 'muted' },
} as const satisfies Record<string, { label: string; tone: PipTone }>;

export const DOCUMENT_SOURCE_PIPS = {
  shipper: { label: 'Shipper copy', tone: 'blue' },
  tracking: { label: 'Uploaded by Tracking', tone: 'teal' },
} as const satisfies Record<string, { label: string; tone: PipTone }>;

export const POD_SOURCE_LABELS = {
  'driver-app': 'Driver app',
  whatsapp: 'WhatsApp · uploaded by Tracking',
} as const;

export const DELIVERY_OUTCOME_OPTIONS: ReadonlyArray<{
  value: DeliveryOutcome;
  label: string;
  description: string;
}> = [
  {
    value: 'clean',
    label: 'Delivered without issues',
    description: 'POD is clean',
  },
  {
    value: 'issues',
    label: 'Delivered with issues',
    description: 'Damage or shortage on POD',
  },
];

export const DELIVERY_ISSUE_OPTIONS: ReadonlyArray<{
  value: DeliveryIssue;
  label: string;
}> = [
  { value: 'damage', label: 'Damage' },
  { value: 'shortage', label: 'Shortage' },
  { value: 'pilferage', label: 'Pilferage' },
];

// ── Edit load ─────────────────────────────────────────────────────────────

export const EDIT_LOAD_FIELD_LABELS: Record<EditLoadField, string> = {
  pickupCity: 'Pickup city',
  pickupArea: 'Pickup area',
  dropCity: 'Drop city',
  dropArea: 'Drop area',
  pickupAt: 'Pickup date and time',
  deliveryDate: 'Expected delivery date',
  truckBody: 'Truck type',
  receiverName: 'Receiver name',
  receiverPhone: 'Receiver mobile',
};

export const EDIT_LOAD_ROUTE_FIELDS: ReadonlyArray<{
  field: Exclude<EditLoadField, 'truckBody' | 'receiverName' | 'receiverPhone'>;
  type: 'text' | 'datetime-local' | 'date';
}> = [
  { field: 'pickupCity', type: 'text' },
  { field: 'pickupArea', type: 'text' },
  { field: 'dropCity', type: 'text' },
  { field: 'dropArea', type: 'text' },
  { field: 'pickupAt', type: 'datetime-local' },
  { field: 'deliveryDate', type: 'date' },
];

/**
 * Fields an admin can actually save: the drop receiver
 * (`PUT loadsmart-ops/loads/:id/unloading-details`) and the reporting time +
 * pickup / drop area (`PATCH loadsmart-ops/loads/:id/details`). Cities,
 * delivery date and truck type have no staff-side endpoint, so they are
 * reviewed here but not sent.
 */
export const EDIT_LOAD_SAVABLE_FIELDS: ReadonlySet<EditLoadField> = new Set([
  'pickupAt',
  'pickupArea',
  'dropArea',
  'receiverName',
  'receiverPhone',
]);

/** Still editable once a bid is accepted / a truck is on the load. */
export const EDIT_LOAD_UNLOCKED_AFTER_ACCEPT: ReadonlySet<EditLoadField> =
  new Set([
    'pickupAt',
    'pickupArea',
    'dropArea',
    'receiverName',
    'receiverPhone',
  ]);

export const EDIT_LOAD_COPY = {
  back: 'Back to load',
  flow: 'Loadsmart flow',
  open: 'No bids accepted yet, so you can edit everything.',
  locked:
    'A bid is accepted, so only the reporting time, the pickup/drop area and the drop receiver can change.',
  previewLocked: 'Preview: load with bids',
  previewOpen: 'Preview: load without bids',
  reviewTitle: 'Review changes',
  reviewEmpty:
    'No changes yet. Edit a field and the old and new values appear here.',
  truckHint:
    'Pick the body and axle type first. Tonnage and length options follow it.',
  receiverHint:
    'Who receives the goods at the drop. Allowed until the truck reaches the drop.',
} as const;

/** How the broker advance's pill reads at each status. */
export const ADVANCE_PILL: Record<
  string,
  { label: string; tone: 'muted' | 'amber' | 'blue' | 'green' | 'red' }
> = {
  requested: { label: 'Waiting for Super Admin', tone: 'amber' },
  raised: { label: 'Waiting for Super Admin', tone: 'amber' },
  on_hold: { label: 'On hold', tone: 'amber' },
  approved: { label: 'Approved, not paid', tone: 'blue' },
  paid: { label: 'Paid', tone: 'green' },
};

export const CHARGE_PAID_WITH_LABELS: Record<ChargePaidWith, string> = {
  now: 'Paid now (separately)',
  advance: 'With the advance',
  balance: 'With the balance',
};
