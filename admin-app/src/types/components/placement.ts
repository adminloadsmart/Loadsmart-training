import type { PipTone } from '@/types/common';
import type {
  BrokerCallOutcome,
  BrokerResponseChannel,
  BrokerResponseKind,
  BrokerWhatsappActivity,
  LoadChecksView,
  MemoState,
  PlacementLaneMatch,
  PlacementMatchReason,
  PlacementMemoLatest,
  ShipperCounterView,
} from '@/types/loadsmart-ops';

// ── Shared ids ───────────────────────────────────────────────────────────

/** Placement work queue filter tabs (the strip under the page header) —
 * mirrors the backend's `PLACEMENT_TABS`. */
export type PlacementScope =
  | 'all'
  | 'without_bids'
  | 'with_bids'
  | 'placed'
  | 'mine'
  | 'pickup_today'
  | 'memo_sent'
  | 'memo_confirmed';

export type PlacementDetailTab = 'sourcing' | 'memo' | 'calls' | 'activity';

export type PlacementDrawerKind =
  | 'extend-bid-window'
  | 'log-call'
  | 'add-broker'
  | 'record-response'
  | 'select-bid'
  | 'bid-history'
  | 'verify-truck'
  | 'verify-licence'
  | 'verify-truck-manual';

export type PlacementMemoStatus = MemoState;
export type PlacementBrokerResponseKind = BrokerResponseKind;
export type PlacementResponseChannel = BrokerResponseChannel;
export type PlacementCallOutcome = BrokerCallOutcome;

// ── Work-queue row (`GET /placement/loads`) ───────────────────────────────

export type PlacementQueueRow = {
  /** sourcingId. */
  id: string;
  loadId: string;
  primaryLabel: string;
  secondaryLabel: string;
  shipper: string;
  from: string;
  to: string;
  distanceKm: number | null;
  /** "Open body" / "Closed body", or null when the API doesn't send it. */
  truckBodyLabel: string | null;
  reportByLabel: string;
  truckType: string;
  expectedPrice: number | null;
  brokersMatched: number;
  activeBids: number;
  memoStatus: PlacementMemoStatus;
};

// ── Load-level entities (`GET /placement/loads/:sourcingId`, `/brokers`,
//    `/broker-calls`) ──────────────────────────────────────────────────────

export type PlacementMatchedBroker = {
  partnerId: string;
  brokerId: string | null;
  name: string;
  phone: string;
  added: boolean;
  reasons: PlacementMatchReason[];
  loadsOnLane: number;
  rating: number | null;
  laneMatch: PlacementLaneMatch | null;
  truckTypes: string[];
  region: string | null;
  contactName: string | null;
  /** The requirement sent to this broker on WhatsApp and their latest WhatsApp reply; null when
   *  it was never sent to them. */
  whatsapp: BrokerWhatsappActivity;
};

/** One live bid per broker — "latest bid per broker". A decline, no-truck or
 * call-back doesn't appear here; it only shows in that broker's bid history. */
export type PlacementLatestBidRow = {
  /** Partner bid id — `send-bid`'s `partnerBidId`. */
  id: string;
  partnerId: string;
  brokerName: string;
  /** `rate` and `shipperPrice` are in the load's own basis (per tonne on a per-tonne load). */
  rate: number;
  shipperPrice: number;
  /** The broker's rate and Loadsmart's shipper price as trip totals — what the screens show. */
  tripRate: number;
  shipperTripPrice: number;
  /** Loadsmart's actual price with the shipper for this bid (trip total); null when not sent. */
  sentTripPrice: number | null;
  vehicleNumber: string | null;
  truckVerified: boolean | null;
  status: 'received' | 'sent' | 'won' | 'lost' | string;
  /** How the latest rate came in — null when not known; `whatsapp` shows a "via WhatsApp" tag. */
  channel: BrokerResponseChannel | null;
  createdAt: string;
  /** Last change to this bid — a rate revised on WhatsApp updates this, not createdAt. Null
   *  until the bid has had one. */
  updatedAt: string | null;
};

export type PlacementBrokerCallEntry = {
  id: string;
  at: string;
  outcome: PlacementCallOutcome;
  quotedRate: number | null;
  remarks: string | null;
};

export type PlacementBrokerCallGroup = {
  partnerId: string | null;
  brokerName: string;
  calls: PlacementBrokerCallEntry[];
};

export type PlacementRateHandoff = {
  broker: { id: string; name: string } | null;
  chosenRate: number | null;
  shipperPrice: number | null;
  priceSentAt: string | null;
};

export type PlacementTruckDriver = {
  truckNumber: string | null;
  driverName: string | null;
  driverPhone: string | null;
  licenceNumber: string | null;
  /** `YYYY-MM-DD`, so Edit truck and driver doesn't ask for it again. */
  dateOfBirth: string | null;
};

export type PlacementContact = { name: string; phone: string | null } | null;

export type PlacementTeamContacts = {
  placementOwner: PlacementContact;
  driver: PlacementContact;
  broker: PlacementContact;
  shipperOperations: PlacementContact;
  unloadingContact: PlacementContact;
  shipperSales: PlacementContact;
};

export type PlacementLoadChecks = {
  clear: boolean;
  blockers: string[];
  truckManualAllowed: boolean;
  driverManualAllowed: boolean;
} | null;

export type PlacementBidWindowView = {
  hours: number;
  closesAt: string;
  closed: boolean;
  extendedByMinutes: number;
} | null;

export type PlacementLoad = {
  /** sourcingId — the route param and the id every mutation below keys on. */
  id: string;
  loadId: string;
  primaryLabel: string;
  secondaryLabel: string;
  shipper: string;
  from: string;
  to: string;
  /** Full pickup/drop address (line1/area/city, state – pin) for the load requirements panel. */
  fromFull: string;
  toFull: string;
  distanceKm: number | null;
  goods: string;
  truckType: string;
  truckLengthFt: number | null;
  reportByLabel: string;
  shipperBalanceTermsLabel: string;
  expectedPrice: number | null;
  shipperPrice: number | null;
  marketRate: number | null;
  rateCeiling: number | null;
  /** Loadsmart's margin on this load, %. */
  marginPercent: number;
  /** Settings' margin floor, % — the hard stop below which a bid can't go out. */
  marginFloorPercent: number;
  /** When the shipper posted the load (ISO). */
  postedAt: string | null;
  /** Shipper's own transporters the posting went to. */
  ownTransporters: number;
  bidWindow: PlacementBidWindowView;
  /** Placement owner id — who has this load on their desk. */
  claimedBy: string | null;
  memoStatus: PlacementMemoStatus;
  /** Where Loadsmart's sourcing stands: posted / bid_sent take bids; won, lost, cancelled and
   *  pending_approval do not. */
  sourcingStatus: string;
  /** VAHAN / Sarathi answers and the memo file, for the Load Memo tab. */
  memoDetail: {
    checks: LoadChecksView | null;
    document: PlacementMemoLatest | null;
    /** The load's configured memo expiry window (minutes) — shown before a memo is sent, since
     *  the memo itself has no expiresAt yet to read it off of. */
    expiryMinutes: number;
    licencePhotos: {
      front: string | null;
      back: string | null;
      rcCopy: string | null;
    };
    licencePhotoUrls: {
      front: string | null;
      back: string | null;
      rcCopy: string | null;
    };
  };
  matchedBrokers: PlacementMatchedBroker[];
  latestBids: PlacementLatestBidRow[];
  /** The shipper's counters on Loadsmart's bids, waiting for Placement (newest first). */
  shipperCounters: ShipperCounterView[];
  calls: PlacementBrokerCallGroup[];
  rateHandoff: PlacementRateHandoff;
  truckDriver: PlacementTruckDriver;
  teamContacts: PlacementTeamContacts;
};

// ── Derived / view-model shapes ─────────────────────────────────────────

export type PlacementMetric = {
  id: string;
  label: string;
  value: number;
};

export type PlacementStatusPip = { label: string; tone: PipTone };

// ── Component props ─────────────────────────────────────────────────────

export type PlacementLoadRowProps = {
  load: PlacementQueueRow;
  onOpen: (load: PlacementQueueRow) => void;
};

export type PlacementDrawerBaseProps = {
  open: boolean;
  onClose: () => void;
  load: PlacementLoad;
};

export type LogBrokerCallDrawerProps = PlacementDrawerBaseProps & {
  broker: PlacementMatchedBroker;
};

export type RecordBrokerResponseDrawerProps = PlacementDrawerBaseProps & {
  /** Set by "Update bid": opens the form on that broker's live bid instead of a blank one. */
  bid?: PlacementLatestBidRow;
};

export type SelectBrokerBidDrawerProps = PlacementDrawerBaseProps & {
  bid: PlacementLatestBidRow;
};

/** The shipper's counter on Loadsmart's bid — "Counter broker" and "Accept counter". */
export type ShipperCounterDrawerProps = PlacementDrawerBaseProps & {
  counter: ShipperCounterView;
};

/** "Send to shipper" for several shortlisted broker bids at once. */
export type SendBidsDrawerProps = PlacementDrawerBaseProps & {
  bids: PlacementLatestBidRow[];
};

/** Reads only the ids and labels, so the v2 brokers table can open it too. */
export type BrokerBidHistoryDrawerProps = {
  open: boolean;
  onClose: () => void;
  load: Pick<PlacementLoad, 'id' | 'primaryLabel'>;
  bid: Pick<PlacementLatestBidRow, 'partnerId' | 'brokerName'>;
};
