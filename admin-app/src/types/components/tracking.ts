import type { PipTone } from '@/types/common';
import type {
  ChargeAdminDecision,
  ChargeQueryThread,
  LoadPanelResponse,
  TrackingInboxItem,
  TrackingNextAction,
  TrackingPaymentStatus,
  TrackingTagValue,
} from '@/types/loadsmart-ops';

// ── Dashboard ─────────────────────────────────────────────────────────────

export type TrackingTone = { label: string; tone: PipTone };

export type TrackingLoad = {
  id: string;
  /** The main reference: the LR number once it exists, else the load code. */
  loadNo: string;
  /** The load code, shown under the LR number once there is one. */
  code: string;
  lrNumber: string | null;
  from: string;
  to: string;
  fromState: string;
  toState: string;
  shipper: string;
  broker: string;
  vehicleNo: string;
  vehicleSpec: string;
  milestone: TrackingTone;
  /** Index into TRACKING_STAGES of the current stage. */
  stageIndex: number;
  /** What feeds the truck's location right now (inbox only). */
  trackingTag: TrackingTagValue | null;
  /** Carrier advance as the Payment column shows it (inbox only). */
  paymentStatus: TrackingPaymentStatus | null;
  /** The drop, its promised delivery and whether the load is on time (inbox only). */
  location: TrackingInboxItem['location'] | null;
  openAlerts: number;
  nextAction: TrackingNextAction | null;
  /** Desk owner initials — null when the load is unclaimed. */
  owner: string | null;
  isMine: boolean;
  /** The carrier's rate (what Loadsmart pays the truck). */
  freight: number;
  /** The shipper's rate (what the shipper pays Loadsmart) — null when this role can't see it. */
  shipperFreight?: number | null;
  /** True when Loadsmart itself carries this load (not an external transporter/fleet owner) —
   *  only such a load gets the manual "truck started?" control; others get their own live
   *  tracking instead. */
  isLoadsmartCarrier: boolean;
  /** When the truck reports at the loading point (ISO), as posted. */
  reportingAt?: string | null;
  /** When the load entered its current status (ISO), from the inbox. */
  since?: string | null;
  /** Carrier advance as the inbox reports it: not_raised, raised, approved, paid, … */
  advanceStatus?: string | null;
  /** The backend's own status string. `stageIndex` buckets several statuses on one step (e.g.
   *  "truck_assigned" and "in_transit_loading" both land on step 4), so the exact status is
   *  needed to choose between "Start the trip" and the on-the-way/reached-loading card. */
  rawStatus: string;
};

export type TrackingOwnerAvatarProps = {
  initials: string;
  className?: string;
};

// ── Load detail ───────────────────────────────────────────────────────────

export type TrackingDetailTab =
  'trip' | 'documents' | 'charges' | 'pod' | 'calls' | 'activity';

/** Who uploaded the copy on file — the shipper's copy takes precedence. */
export type TrackingDocumentSource = 'shipper' | 'tracking';

export type TrackingDocument = {
  id: 'invoice' | 'eway' | 'lr' | 'slip';
  label: string;
  source: TrackingDocumentSource | null;
  file: string | null;
  approved: boolean;
  /** The copy on file was rejected in review — a shipper copy can then be
   *  replaced by Tracking's own. */
  rejected?: boolean;
  /** The backend document id, once something is on file (needed to review it). */
  docId?: string;
};

export type PodSource = 'driver-app' | 'whatsapp';

/** Review state of a driver-app POD (team uploads skip review). */
export type PodReview = 'pending' | 'approved' | 'rejected';

export type TrackingPod = {
  source: PodSource;
  front: string | null;
  back: string | null;
  /** Document-register ids for the uploaded sides, so the tab can look up each side's signed
   *  download link and storage key on demand (same lazy fetch as the Documents tab's "View"),
   *  without asking the user to re-upload a POD that's already on file. */
  frontDocId: string | null;
  backDocId: string | null;
  receivedAt: string;
  /** The POD decision already on file, from the load's own podStatus — not local UI state, so a
   *  remount (tab switch, reload) doesn't re-offer a decision that's already been made. */
  review: PodReview;
} | null;

export type DeliveryOutcome = 'clean' | 'issues';

export type DeliveryIssue = 'damage' | 'shortage' | 'pilferage';

export type MilestoneStripProps = {
  stageIndex: number;
};

export type TrackingStage = {
  id: string;
  label: string;
};

export type TrackingStageMeta = {
  /** Time stamp for finished stages, or a hint for upcoming ones. */
  note?: string;
};

/** Who Tracking can call — the stakeholders assigned to the load. */
export type TrackingContactRole =
  | 'driver'
  | 'shipper'
  | 'broker'
  | 'shipper-sales'
  | 'trucker-sales'
  | 'placement'
  | 'loading-point'
  | 'unloading-point';

export type TrackingContact = {
  id: TrackingContactRole;
  role: string;
  name: string;
  phone: string;
  /** Teams that can self-claim the load show a claim action. */
  claimable?: boolean;
};

export type TrackingCallOutcome =
  'connected' | 'no_answer' | 'busy' | 'switched_off' | 'wrong_number';

export type TrackingCall = {
  id: string;
  outcome: TrackingCallOutcome;
  meta: string;
  note: string;
  location?: string;
  eta?: string;
};

export type LogCallValues = {
  contact: TrackingContactRole;
  outcome: TrackingCallOutcome;
  notes: string;
  updateLocation: boolean;
  city: string;
  eta: string;
};

export type PaymentRequestStatus =
  'requested' | 'on_hold' | 'approved' | 'paid' | 'rejected';

export type PaymentRequest = {
  id: string;
  title: string;
  amount: number;
  raisedAt: string;
  status: PaymentRequestStatus;
  utr?: string;
  /** Storage key of the payment proof, once Accounts attached one. A fresh link is fetched on
   *  open, since signed links expire after a few minutes. */
  proofFileKey?: string;
};

export type TrackingSignal = {
  id: string;
  label: string;
  value: string;
  tone: PipTone;
};

/** Charges go to the shipper first, then Super Admin, then get paid. */
export type TrackingCharge = {
  id: string;
  /** Charge head, e.g. "Loading". */
  label: string;
  note: string;
  amount: number;
  proof: string;
  proofMeta: string;
  shipperApproval: TrackingTone;
  approvalNote: string;
  /** Which payout carries it — "Advance", "Balance", … */
  paidWith: string;
  /** The same as a value, and whether a charge paid now has been paid. */
  payKind: 'now' | 'advance' | 'balance' | null;
  paid: boolean;
  invoice: { primary: string; secondary?: string };
  /** The backend status: raised, queried, pending_admin, approved, rejected. */
  status: string;
  /** Can be bundled into the advance request. */
  bundleable: boolean;
  /** Link to the proof file, when one was attached. */
  proofUrl?: string;
  /** The shipper's latest "Ask about it" question and Tracking's answer. */
  query: ChargeQueryThread | null;
  /** Super Admin's approval or rejection, once decided. */
  adminDecision: ChargeAdminDecision | null;
};

export type ChargeQueryDrawerProps = {
  detail: TrackingLoadDetail;
  /** The charge row that was clicked; the drawer reads its live copy from `detail`. */
  chargeId: string;
  onClose: () => void;
};

/** A loading document the advance gate waits on. */
export type TrackingCheck = {
  id: string;
  label: string;
  done: boolean;
};

export type TrackingDetention = {
  title: string;
  claim: string;
  note: string;
};

/** The carrier advance already raised on the load, as the backend worked it out. */
export type TrackingAdvance = {
  id: string;
  /** ADV-…, once raised under the numbering. */
  number: string | null;
  status: string;
  gross: number;
  tds: number;
  net: number;
  lines: { label: string; amount: number }[];
  /** Tracking's remarks to Super Admin. */
  requestNote: string | null;
};

/** One step the load went through (load_stage_history). */
export type TrackingJourneyStep = {
  status: string;
  at: string;
  by: string | null;
};

/** One line of the load's recent activity (the panel's latest events). */
export type TrackingActivity = {
  id: string;
  text: string;
  by: string;
  at: string;
};

export type TrackingLoadDetail = {
  /** Who on the Tracking desk owns the load; null while unclaimed. */
  trackingOwner: { id: string; name: string; isMe: boolean } | null;
  /** Every status the load entered, oldest first. */
  journey: TrackingJourneyStep[];
  activity: TrackingActivity[];
  ewayBillNumber: string | null;
  /** The e-way bill expires before the truck can reach the drop. */
  ewayAtRisk: boolean;
  /** Full drop address. */
  dropPoint: string;
  /** The street part of each address (what Edit load changes) and the rest of it. */
  pickupStreet: { street: string; rest: string };
  dropStreet: { street: string; rest: string };
  /** Where the location and the ETA came from: a GPS / SIM ping, or entered by Tracking. */
  locationSource: 'tracking' | 'call' | null;
  etaSource: 'tracking' | 'call' | null;
  /** The load's public tracking link, to share with the shipper or consignee. */
  publicLink: string | null;
  /** How the truck is followed, as far as the panel tells: GPS/SIM ping, SIM consent pending, … */
  trackingSource: TrackingTone;
  /** Null until an advance is raised (a rejected one is ignored). */
  advance: TrackingAdvance | null;
  load: TrackingLoad;
  lrNo: string;
  documents: TrackingDocument[];
  /** E-way bill expiry and drop ETA, ISO `YYYY-MM-DDTHH:mm`. */
  ewayExpiry: string;
  dropEta: string;
  pod: TrackingPod;
  truckChips: string[];
  detention: TrackingDetention | null;
  loadingPoint: string;
  /** "TMT Coils · 10 T · Bags": commodity, weight and packaging as posted. */
  goods: string;
  shipperContact: string;
  /** The shipper's point-of-contact phone, null when none is on file. */
  shipperPhone: string | null;
  pickupWindow: string;
  pickupNote: string;
  contacts: TrackingContact[];
  driverConsent: boolean;
  /** The driver's SIM-tracking consent as the telecom check reports it. */
  simConsentLabel: string;
  /** "Send consent link" — only on a SIM-tracked load (null otherwise, or when tracking is down).
   *  `blockedReason` explains a disabled button. */
  simConsentResend: {
    canResend: boolean;
    blockedReason: string | null;
    /** The link already went out once, so the button reads "Resend". */
    sent: boolean;
  } | null;
  /** The e-LR number once one is issued. */
  elrNumber: string | null;
  vehicleClass: string;
  rcStatus: string;
  /** Null until the first GPS/SIM fix arrives for the trip. */
  lastPing: string | null;
  lastPingNote: string;
  stageNotes: TrackingStageMeta[];
  nextGate?: { label: string; body: string; action: string };
  calls: TrackingCall[];
  currentLocation: {
    city: string;
    state: string;
    updatedAt: string;
    eta: string;
  };
  signals: TrackingSignal[];
  charges: TrackingCharge[];
  advanceChecks: TrackingCheck[];
  /** The driver's signed LR is on the load (an issued e-LR alone isn't): delivery needs it. */
  signedLrOnFile: boolean;
  /** The drop ETA against the promised delivery: late once the ETA (or now) is past it. Null when
   *  nothing was promised or the load is delivered. */
  deliveryTiming: 'late' | 'on_time' | null;
  /** The promised delivery, formatted; null when none. */
  promisedText: string | null;
  /** The loading slip the advance waits on. */
  slipState: 'missing' | 'pending' | 'approved';
  requests: PaymentRequest[];
};

export type TrackingDetailSectionProps = {
  detail: TrackingLoadDetail;
};

export type StageNavigatorProps = TrackingDetailSectionProps & {
  onRequestAdvance: () => void;
};

export type LoadSummaryPanelProps = TrackingDetailSectionProps & {
  onClaim: (team: string) => void;
  onResendConsent: () => void;
  resendingConsent: boolean;
};

export type ChargeApprovalActions = {
  /** Opens Super Admin's popup for the advance, or for a charge. */
  onApprove: (chargeId?: string) => void;
  onPayCharge: (chargeId: string) => void;
  canApprove: boolean;
};

export type ChargesAdvanceTabProps = ChargeApprovalActions &
  TrackingDetailSectionProps & {
    onRequestAdvance: () => void;
    /** Opens Record advance payment, once Super Admin approved the advance. */
    onRecordPayment: () => void;
    /** Opens a charge's shipper query drawer (row click in "Charges on this trip"). */
    onOpenCharge: (chargeId: string) => void;
  };

export type CallLogLocationTabProps = TrackingDetailSectionProps & {
  onUpdateLocation: () => void;
  onLogCall: () => void;
};

export type DocumentsTabProps = TrackingDetailSectionProps;

export type PodDeliveryTabProps = TrackingDetailSectionProps;

export type PaymentRequestCardProps = {
  request: PaymentRequest;
};

// ── Drawers ───────────────────────────────────────────────────────────────

export type TrackingDrawerKind =
  'advance' | 'location' | 'call' | 'edit' | 'upload' | 'reassign' | 'pay';

export type TrackingDrawerProps = {
  detail: TrackingLoadDetail;
  open: boolean;
  onClose: () => void;
};

export type VerificationSource = 'driver' | 'fastag' | 'receiver' | 'broker';

// ── Edit load ─────────────────────────────────────────────────────────────

export type TruckBody = 'open' | 'closed' | 'multi-axle';

export type ChargesTableProps = {
  /** Opens the charge's shipper query drawer. */
  onOpenCharge?: (chargeId: string) => void;
  charges: TrackingCharge[];
};

export type AdvanceComputationProps = TrackingDetailSectionProps & {
  /** Charges riding with the advance, already approved. */
  bundledCharges: number;
  onRaise: () => void;
};

export type AddChargeFormProps = {
  loadId: string;
};

export type ChargeFormValues = {
  type: string;
  amount: string;
  remark: string;
};

/** The Edit load form, pre-filled from the load panel. */
export type EditLoadValues = {
  pickupCity: string;
  pickupArea: string;
  dropCity: string;
  dropArea: string;
  /** `YYYY-MM-DDTHH:mm`. */
  pickupAt: string;
  /** `YYYY-MM-DD`. */
  deliveryDate: string;
  /** Empty when the load doesn't say which body it needs. */
  truckBody: TruckBody | '';
  receiverName: string;
  receiverPhone: string;
};

export type EditLoadField = keyof EditLoadValues;

export type EditLoadFormProps = {
  panel: LoadPanelResponse;
};

// ── UI config (src/data/tracking-ui.ts) ───────────────────────────────────

export type PodSide = 'front' | 'back';

export type EditLoadReviewCardProps = {
  initial: EditLoadValues;
  values: EditLoadValues;
  changed: EditLoadField[];
  saving: boolean;
  onSave: () => void;
  onDiscard: () => void;
};

export type EditLoadScreenProps = {
  loadId: string;
};

export type TrackingLoadDetailScreenProps = {
  loadId: string;
};

/** A paper in the Documents tab's table. */
export type TrackingDocumentId = TrackingDocument['id'];

/** Where a paper the load needs stands. */
export type DocumentGateState = 'approved' | 'pending' | 'missing';

/** A POD side already on file. */
export type PodFile = { fileKey: string; downloadUrl: string | null };
