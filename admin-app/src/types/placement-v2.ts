/**
 * Placement console v2 (spec 30 Nov 2026) — the shapes the backend returns for the work queue
 * (ADM-PLC-001), the load header and the staff alerts (ADM-PLC-002). Money is in trip totals,
 * dates are ISO strings.
 */

export const PLACEMENT_STATUSES = [
  'to_send',
  'no_broker_matched',
  'collecting_bids',
  'with_shipper',
  'shipper_negotiating',
  'floor_approval_pending',
  'truck_and_driver',
  'memo_sent',
  'memo_expired',
  'memo_accepted',
  'lost',
  'cancelled',
] as const;
export type PlacementStatus = (typeof PLACEMENT_STATUSES)[number];

export const QUEUE_TABS = [
  'all_active',
  'to_send',
  'collecting_bids',
  'with_shipper',
  'truck_and_driver',
  'memo_sent',
  'no_broker_matched',
  'memo_accepted',
  'lost',
] as const;
export type QueueTab = (typeof QUEUE_TABS)[number];

/** The queue's views (handover doc §3.1): New loads, My loads, All loads. */
export const QUEUE_VIEWS = ['new', 'mine', 'all'] as const;
export type QueueView = (typeof QUEUE_VIEWS)[number];

export const ACTION_COUNTS = [
  'reporting_soon_no_bid',
  'waiting_on_you',
  'memo_expiring',
  'unclaimed',
] as const;
export type ActionCount = (typeof ACTION_COUNTS)[number];

export type CountdownTone = 'normal' | 'amber' | 'red' | 'passed';
export type MarginTone = 'green' | 'amber' | 'red';

export type LoadPageTab =
  | 'brokers_and_bids'
  | 'shipper_bid'
  | 'truck_and_driver'
  | 'load_memo'
  | 'timeline';

export type NextStepAction =
  | 'send_rate_request'
  | 'search_brokers'
  | 'send_to_shipper'
  | 'call_brokers'
  | 'review_bids'
  | 'call_shipper'
  | 'await_approval'
  | 'remind_broker'
  | 'enter_driver'
  | 'send_memo'
  | 'await_shipper';

export interface NextStep {
  action: NextStepAction;
  tab: LoadPageTab;
  count?: number;
  passive?: boolean;
}

/** A margin, under the key the backend strips for teams without margin view. */
export interface MarginView {
  marginPercent: number;
  tone: MarginTone;
}

export interface PlacementQueueRow {
  sourcingId: string;
  loadId: string;
  loadCode: string;
  tenantId: string;
  shipperName: string | null;
  /** The shipper's own PO / SO reference. */
  shipperRef: string | null;
  owner: { id: string; name: string | null } | null;
  /** Truck cancelled after the memo; back to To send. */
  recreated: boolean;
  statusDetail: {
    memoExpiresAt: string | null;
    askedPrice: number | null;
    floorPrice: number | null;
  };
  postedAt: string | null;
  lane: { from: string | null; to: string | null; distanceKm: number | null };
  truck: {
    type: string | null;
    body: 'open' | 'closed' | null;
    lengthFt: number | null;
    tonnes: number | null;
  };
  ownTransporters: number;
  reportingAt: string | null;
  reportingTone: CountdownTone | null;
  biddingClosesAt: string | null;
  biddingTone: CountdownTone | null;
  biddingClosed: boolean;
  price: {
    shipperPrice: number | null;
    maxBuy: number | null;
    askForQuotes: boolean;
  };
  bids: {
    count: number;
    best: { rate: number; margin: MarginView | null } | null;
  };
  whatsapp: { sent: number; read: number; toCall: number };
  status: PlacementStatus;
  bucket: Exclude<QueueTab, 'all_active'>;
  nextStep: NextStep | null;
  atRisk: boolean;
  actionCounts: ActionCount[];
  memo: 'not_sent' | 'sent' | 'expired' | 'accepted';
  vehicleNumber: string | null;
}

export interface PlacementQueueResponse {
  actionCounts: Record<ActionCount, number>;
  tabCounts: Record<QueueTab, number>;
  viewCounts: Record<QueueView, number>;
  total: number;
  page: number;
  limit: number;
  items: PlacementQueueRow[];
}

export interface PlacementQueueArgs {
  view?: QueueView;
  tab?: QueueTab;
  action?: ActionCount;
  mine?: boolean;
  unclaimed?: boolean;
  reportingToday?: boolean;
  tenantId?: string;
  fromCity?: string;
  toCity?: string;
  q?: string;
  page?: number;
  limit?: number;
}

/** The staff inbox (the bell): one alert. `metadata` carries where it opens. */
export interface StaffAlert {
  id: string;
  type: string;
  title: string;
  body: string;
  loadId: string | null;
  metadata: {
    sourcingId?: string;
    tab?: LoadPageTab;
    action?: string;
    [key: string]: unknown;
  };
  readAt: string | null;
  createdAt: string;
}

export interface StaffAlertsResponse {
  unread: number;
  items: StaffAlert[];
}

// --- The load page (ADM-PLC-010) ------------------------------------------------------------

export const LOAD_PAGE_TABS = [
  'brokers_and_bids',
  'shipper_bid',
  'truck_and_driver',
  'load_memo',
  'timeline',
] as const satisfies readonly LoadPageTab[];

export type PlacementStep =
  | 'send_requirement'
  | 'collect_bids'
  | 'bid_with_shipper'
  | 'truck_and_driver'
  | 'load_memo'
  | 'accepted';
export type StepState = 'done' | 'current' | 'to_come' | 'failed';

export interface StaffContact {
  name: string | null;
  phone: string | null;
}

/** A margin as the backend sends it; `marginPercent` is missing for teams without margin view. */
export interface MarginReading {
  marginPercent?: number;
  tone: MarginTone;
}

export interface PlacementTruck {
  type: string | null;
  body: 'open' | 'closed' | null;
  lengthFt: number | null;
  tonnes: number | null;
}

export interface AddressParts {
  door: string | null;
  area: string | null;
  city: string | null;
  state: string | null;
  pin: string | null;
}

export type HeaderPricing =
  | {
      stage: 'sourcing';
      shipperPrice: number | null;
      targetBuy: number | null;
      maxBuy: number | null;
      bestBrokerBid: number | null;
      bestBrokerName: string | null;
      bestOwnTransporterBid: number | null;
      ownTransporterBids: number;
    }
  | {
      stage: 'with_shipper';
      shipperPrice: number | null;
      brokerRate: number | null;
      brokerName: string | null;
      loadsmartBid: number | null;
      bidVersion: number | null;
      margin: MarginReading | null;
      maxBuy: number | null;
    };

export interface MarginSettings {
  centralMarginPercent: number;
  marginFloorPercent: number;
}

/** `GET /placement/loads/:sourcingId/header` — everything above the tabs. */
export interface PlacementHeader {
  sourcingId: string;
  loadId: string;
  loadCode: string;
  status: PlacementStatus;
  bucket: Exclude<QueueTab, 'all_active'>;
  nextStep: NextStep | null;
  shipper: {
    tenantId: string;
    name: string | null;
    ref: string | null;
    customer: string | null;
    contact: StaffContact | null;
    sales: StaffContact | null;
  };
  owner: { id: string; name: string | null } | null;
  isOwner: boolean;
  /** Owner, or Super Admin on a claimed load (doc §3.2). */
  canAct: boolean;
  recreated: {
    at: string;
    reason: string | null;
    broker: string | null;
  } | null;
  lost: {
    reason: string | null;
    note: string | null;
    at: string | null;
    by: string | null;
  } | null;
  cancelled: { at: string; reason: string | null; by: string | null } | null;
  partner: {
    id: string;
    name: string;
    phone: string | null;
    truckerSales: StaffContact | null;
  } | null;
  driver: StaffContact | null;
  posted: {
    at: string | null;
    by: StaffContact | null;
    onBehalfBy: StaffContact | null;
    channel: string | null;
  };
  clocks: {
    reportingAt: string | null;
    reportingTone: CountdownTone | null;
    biddingClosesAt: string | null;
    biddingTone: CountdownTone | null;
    biddingClosed: boolean;
  };
  lane: { from: string | null; to: string | null };
  competing: { loadsmart: boolean; ownTransporters: number };
  requirement: {
    pickup: string | null;
    drop: string | null;
    pickupParts: AddressParts | null;
    dropParts: AddressParts | null;
    odc: boolean;
    note: string | null;
    distanceKm: number | null;
    truck: PlacementTruck;
    goods: string | null;
    weightTonnes: number | null;
    packaging: string | null;
    terms: {
      advancePercent: number | null;
      balancePaidBy: string | null;
      creditDays: number | null;
    };
  };
  stepper: {
    step: PlacementStep;
    state: StepState;
    summary: string;
    viewable: boolean;
  }[];
  pricing: HeaderPricing;
  settings: MarginSettings;
  actions: {
    claim: boolean;
    reassign: boolean;
    moveLoad: boolean;
    extendBidding: boolean;
    contacts: boolean;
    markLost: boolean;
    cancelLoad: boolean;
    truckCancelled: boolean;
  };
}

export type BrokerWhatsappStatus =
  | 'not_sent'
  | 'sent'
  | 'delivered'
  | 'read'
  | 'unread_call'
  | 'not_opted_in'
  | 'rejected'
  | 'failed';

export type BrokerFit = 'lane' | 'en_route' | 'truck_type';
export type BidSource = 'whatsapp' | 'call';
export type PartnerBidStatus = 'received' | 'sent' | 'won' | 'lost';

export interface BrokerBid {
  id: string;
  rate: number;
  source: BidSource;
  at: string;
  cutsUsed: number;
  cutsLeft: number;
  locked: boolean;
  kept: boolean;
  status: PartnerBidStatus;
  rank: number | null;
  vehicleNumber: string | null;
  truckVerified: boolean | null;
  /** cleared · failed (LS_N_0108 went to him) · pending; null without a truck. */
  /** cleared (Vahan), hand (verified by hand while Vahan was down), failed, or pending (Vahan
   *  couldn't be reached: verify by hand). */
  vahan: 'cleared' | 'hand' | 'failed' | 'pending' | null;
  truckAskedAt: string | null;
  margin: MarginReading | null;
}

/** The broker detail drawer's facts (ADM-PLC-026); "—" where none is kept. */
export interface BrokerDetailFacts {
  lanes: string[];
  truckTypes: string[];
  advancePercent: number | null;
  truckerSales: StaffContact | null;
  noteFromApproval: string | null;
  onboardedAt: string | null;
  memoRejections90: number | null;
  averageDelay: string | null;
}

/** One broker on the load: matched, added by hand, sent the request or bid. */
export interface BrokerTableRow {
  partnerId: string;
  name: string;
  phone: string | null;
  contactName: string | null;
  fit: BrokerFit[];
  laneMatch: {
    kind: 'lane' | 'en_route';
    lane: string;
    offRouteKm: number;
  } | null;
  loadsOnLane: number;
  rating: number | null;
  added: boolean;
  optedIn: boolean;
  detail: BrokerDetailFacts | null;
  whatsapp: {
    status: BrokerWhatsappStatus;
    sentAt: string | null;
    deliveredAt: string | null;
    readAt: string | null;
    failure: { label: string; hint: string } | null;
  };
  bid: BrokerBid | null;
  lastCall: {
    at: string;
    outcome: string;
    note: string | null;
    by: string | null;
  } | null;
}

export interface OwnTransporterBid {
  id: string;
  transporter: string | null;
  rate: number;
  vehicleNumber: string | null;
  at: string;
  rank: number;
}

/** `GET /placement/loads/:sourcingId/brokers` — the Brokers and bids tab. */
export interface BrokersTableResponse {
  rows: BrokerTableRow[];
  counts: { sent: number; read: number; bids: number };
  biddingOpen: boolean;
  biddingClosesAt: string | null;
  shipperPrice: number | null;
  settings: MarginSettings;
  minCut: { amount: number | null };
  ownTransporterBids: OwnTransporterBid[];
}

/** `GET /placement/loads/:sourcingId/broker-search` — the Add broker drawer. */
export interface BrokerSearchResult {
  brokerId: string;
  partnerId: string | null;
  name: string;
  contactName: string | null;
  phone: string | null;
  base: string | null;
  lanes: string[];
  fit: 'lane_claimed' | 'state_lane' | 'other';
  whatsappOptIn: boolean;
  loadsPlaced: number | null;
  rating: number | null;
  onLoad: boolean;
}

export type CallParty =
  'broker' | 'shipper' | 'shipper_sales' | 'trucker_sales' | 'driver';

export interface PlacementCallBody {
  party: CallParty;
  partnerId?: string;
  contactName?: string;
  phone?: string;
  outcome: string;
  rate?: number;
  truckNumber?: string;
  notes?: string;
  callBackMinutes?: number;
}

export type ExtendReason =
  | 'shipper_asked_more_time'
  | 'few_bids_on_lane'
  | 'brokers_confirming_trucks'
  | 'other';

export type NotLowestReason =
  | 'truck_too_far'
  | 'broker_denied_on_call'
  | 'poor_past_service'
  | 'broker_not_reachable'
  | 'other';

export type FloorApprovalKind = 'send_bid' | 'shipper_price' | 'call_rate';

/** The 409 `below_floor` details: the floor prompt's numbers. */
export interface FloorBlock {
  ok: false;
  reason: 'below_floor';
  marginPercent: number | null;
  lowestAllowed: number;
  pending: boolean;
}

// --- Shipper bid (ADM-PLC-012) ------------------------------------------------------------------

export type ShipperBidStatus =
  | 'sent'
  | 'negotiate'
  | 'accepted'
  | 'rejected'
  | 'replaced'
  | 'expired'
  | 'withdrawn';

export type FloorApprovalStatus = 'pending' | 'approved' | 'rejected';

/** One below-floor request, as the load and the Approvals queue show it. */
export interface FloorApproval {
  id: string;
  sourcingId: string;
  loadId: string;
  kind: FloorApprovalKind;
  partnerBidId: string | null;
  price: number;
  brokerRate: number;
  marginPercent: number | null;
  lowestAllowed: number;
  floorPercent: number;
  note: string;
  status: FloorApprovalStatus;
  requestedBy: string;
  requestedAt: string;
  decidedBy: string | null;
  decidedAt: string | null;
  decisionNote: string | null;
  used: boolean;
}

/** `GET /placement/floor-approvals` rows: the request plus who and which load. */
export interface FloorApprovalQueueItem extends FloorApproval {
  loadCode: string | null;
  shipperName: string | null;
  requestedByName: string | null;
  decidedByName: string | null;
}

/** "Ask the broker" on the shipper's Negotiate price: Placement's lower rate to the broker behind
 *  the bid and his answer (WhatsApp PLC-05 or recorded after a call). */
export interface BrokerAsk {
  rate: number;
  sentAt: string;
  answer: 'pending' | 'agreed' | 'declined';
  answeredAt: string | null;
  /** The margin at the shipper's price once the broker is at this rate. */
  margin: MarginReading | null;
}

export interface ShipperBidVersion {
  id: string;
  version: number;
  price: number;
  partnerId: string | null;
  partnerBidId: string | null;
  /** The broker rate this version was priced on. */
  brokerRate: number | null;
  /** His bid now — lower than `brokerRate` once he agreed to Ask the broker. */
  brokerRateNow: number | null;
  brokerAsk: BrokerAsk | null;
  vehicleNumber: string | null;
  status: ShipperBidStatus;
  sentAt: string;
  decidedAt: string | null;
  margin: MarginReading | null;
  priceAsked: {
    price: number;
    at: string | null;
    answer: 'pending' | 'accepted' | 'rejected' | null;
    margin: MarginReading | null;
    lowestAllowed: number | null;
    /** Ask the broker's default: the shipper's price less the central margin, down to ₹100. */
    brokerAskDefault: number;
  } | null;
}

/** `GET /placement/loads/:sourcingId/shipper-bid` — the thread of Loadsmart's bids. */
export interface ShipperBidThread {
  bids: ShipperBidVersion[];
  callRate: {
    price: number | null;
    at: string;
    disputedAt: string | null;
    status: 'disputed' | 'confirmed' | 'confirmed_by_default';
  } | null;
  floorApprovals: FloorApproval[];
  settings: MarginSettings;
}

export type ShipperCallOutcome =
  | 'revised_rate'
  | 'accepted_our_bid'
  | 'rejected_our_bid'
  | 'no_change'
  | 'no_answer';

export interface ShipperCallBody {
  outcome: ShipperCallOutcome;
  rate?: number;
  notes?: string;
  contactName?: string;
  phone?: string;
  callBackMinutes?: number;
}

// --- Truck and driver (ADM-PLC-013 / 016) ------------------------------------------------------

export type ChecklistItem =
  'rate_agreed' | 'truck_cleared' | 'dl_verified' | 'driver_entered';

/** `GET /placement/loads/:sourcingId/checklist` — what still keeps the memo from going out. */
/** One line of "On acceptance" (Load memo tab); `done` once that step really happened. */
export interface MemoAfterAcceptance {
  accepted: boolean;
  items: { key: string; text: string; done: boolean }[];
}

export interface MemoChecklist {
  items: Record<ChecklistItem, boolean>;
  canSendMemo: boolean;
  blockers: string[];
  truckManualAllowed: boolean;
  driverManualAllowed: boolean;
  callRateDisputed: boolean;
}

export type TruckCancelReason =
  | 'truck_broke_down'
  | 'driver_refused'
  | 'broker_gave_truck_elsewhere'
  | 'truck_cant_reach'
  | 'other';

export type LostReason =
  | 'no_truck_before_close'
  | 'placed_with_own_transporter'
  | 'shipper_price_too_low'
  | 'shipper_cancelled'
  | 'other';

// --- Timeline (ADM-PLC-015) ---------------------------------------------------------------------

export type TimelineFilter =
  'all' | 'calls' | 'whatsapp' | 'bids' | 'shipper' | 'system';

export interface TimelineEntry {
  id: string;
  at: string;
  category: Exclude<TimelineFilter, 'all'>;
  kind: string;
  title: string;
  detail: string | null;
  by: { id: string; name: string | null } | 'auto';
  data: Record<string, unknown> | null;
}

export interface TimelineResponse {
  counts: Record<Exclude<TimelineFilter, 'all'>, number>;
  entries: TimelineEntry[];
}

// --- Bids after acceptance (ADM-PLC-017) --------------------------------------------------------

export type FinalBidOutcome =
  | 'won'
  | 'closed_message_sent'
  | 'rejected'
  | 'call_only'
  | 'not_chosen'
  | 'no_bid';

export interface FinalBidRow {
  partnerId: string;
  name: string | null;
  rate: number | null;
  rank: number | null;
  vehicleNumber: string | null;
  truckVerified: boolean | null;
  source: BidSource | null;
  cutsUsed: number | null;
  margin: MarginReading | null;
  lastCall: { at: string; outcome: string; note: string | null } | null;
  outcome: FinalBidOutcome;
}

export interface FinalBidsResponse {
  readOnly: boolean;
  summary: {
    placedWith: string | null;
    soldPrice: number | null;
    brokerRate: number | null;
    margin: MarginReading | null;
    placedBy: { id: string; name: string | null } | null;
  };
  rows: FinalBidRow[];
}

// --- Change truck, reassign (handover doc §6.1 drawers) -----------------------------------------

export type ChangeTruckReason =
  | 'broker_sending_different_truck'
  | 'wrong_number_entered'
  | 'truck_broke_down'
  | 'truck_failed_vahan'
  | 'other';
