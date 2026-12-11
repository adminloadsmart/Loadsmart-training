import type { TruckBody } from '@/types/components/post-load-form';

/** Raw response shapes of `/v1/loadsmart-ops` (backend: ls-console.service.ts). */

export type AnalyticsQueryArgs = {
  /** ISO date-time, inclusive. */
  from: string;
  /** ISO date-time, exclusive. */
  to: string;
};

export type AnalyticsChange = {
  value: number;
  previous: number;
  changePercent: number | null;
};

export type AnalyticsAgeingBucket =
  'not_due' | 'd1_15' | 'd16_30' | 'd31_45' | 'over_45';

export type AnalyticsResponse = {
  period: {
    from: string;
    to: string;
    previous: { from: string; to: string };
  };
  tiles: {
    posted: AnalyticsChange;
    placed: AnalyticsChange & { percentOfPosted: number | null };
    billed: AnalyticsChange & { amount: number };
    grossMargin: {
      percent: number | null;
      previous: number | null;
      target: number;
    };
    hoursToPlace: { value: number | null; previous: number | null };
    onTime: { percent: number | null; previous: number | null };
  };
  postedPerDay: { day: string; posted: number }[];
  /** posted, priceSent, won, memoAccepted, loaded, delivered, invoiced, closed. */
  funnel: Record<string, number>;
  stepMedianHours: Record<string, number | null>;
  stageMedianHours: { stage: string; medianHours: number; loads: number }[];
  marginByLane: {
    fromCity: string | null;
    toCity: string | null;
    loads: number;
    shipperTrip: number;
    carrierTrip: number;
    marginPercent: number | null;
  }[];
  moneyPosition: {
    receivablesByAge: Record<AnalyticsAgeingBucket, number>;
    medianDaysToCollect: number | null;
    paidToCarriers: Record<string, number>;
  };
  topShippers: {
    tenantId: string;
    shipperName: string | null;
    posted: number;
    placementRate: number | null;
    billed: number;
    marginPercent: number | null;
    medianDaysToPay: number | null;
  }[];
};

// ── All loads ──────────────────────────────────────────────────────────────

export type AllLoadsQueryArgs = {
  status?: string[];
  tenantId?: string;
  team?: string;
  q?: string;
  page?: number;
  limit?: number;
};

export type AllLoadsMoney = {
  shipperFreight?: number | null;
  carrierFreight?: number | null;
  margin?: number | null;
  marginPercent?: number | null;
};

export type AllLoadsItem = {
  loadId: string;
  code: string;
  shipper: { tenantId: string; name: string | null };
  route: { fromCity: string | null; toCity: string | null };
  loadingAt: string | null;
  truck: {
    vehicleNumber: string | null;
    driverName: string | null;
    carrier: string | null;
  };
  movement: { status: string; since: string | null };
  money: AllLoadsMoney;
  carrierAdvance?: string;
  invoice?: string;
  owners: { placement: string | null; tracking: string | null };
  team: string;
};

export type AllLoadsResponse = {
  total: number;
  counts: Record<string, number>;
  page: number;
  limit: number;
  items: AllLoadsItem[];
};

type PanelContact = { name: string | null; phone: string | null };
type PanelStaff = { id: string; name: string; phone: string | null };

export type LoadPanelResponse = {
  load: {
    id: string;
    code: string;
    status: string;
    route: string;
    source: unknown;
    destination: unknown;
    loadingAt: string | null;
    /** The promised delivery, from the posting. */
    deliverByAt?: string | null;
    /** The unloading appointment, when one was booked ("10:00-12:00" slot). */
    appointment?: { date: string; slot: string | null } | null;
  };
  team: string;
  milestones: {
    stage: string;
    enteredAt: string;
    exitedAt: string | null;
    by: string | null;
    channel: string | null;
  }[];
  money: AllLoadsMoney & {
    shipperAdvance?: string;
    carrierAdvance?: string;
    carrierBalance?: string;
    invoice?: { number: string; status: string; open: number | null };
  };
  goods: {
    commodity: string | null;
    weightTonnes: string | number | null;
    /** As posted, e.g. "bags", "50 kg bags". */
    packaging: string | null;
    invoiceNumber: string | null;
    ewayBillNumber: string | null;
    ewayBillExpiresAt: string | null;
    ewayBillAtRisk: boolean;
    elrNumber: string | null;
  };
  documents: {
    id: string;
    docType: string;
    version: number;
    source: string;
    reviewStatus: string;
    referenceOnly: boolean;
  }[];
  charges: LoadPanelCharge[];
  people: {
    driver: PanelContact & { licenceNumber: string | null };
    truck: { vehicleNumber: string | null };
    carrier: PanelContact | null;
    truckerSales: PanelContact | null;
    shipper: {
      name: string | null;
      contactName: string | null;
      contactPhone?: string | null;
    };
    shipperSales: PanelStaff | null;
    placement: PanelStaff | null;
    tracking: PanelStaff | null;
    /** The loading point contact on the load. */
    loadingContact?: PanelContact | null;
    /** The unloading point receiver on the load. */
    receiver?: PanelContact | null;
  };
  latestEvents: {
    id: string;
    action: string;
    fromValue: string | null;
    toValue: string | null;
    createdAt: string;
    actorName: string | null;
    metadata?: Record<string, unknown> | null;
  }[];
  tracking: {
    simConsent: { consentStatus?: string | null } | null;
    /** Tracking's live view of the SIM consent — null when tracking couldn't be reached. */
    simConsentActions?: SimConsentActions | null;
    position: {
      /** 'tracking' = a GPS / SIM ping; 'manual' (Update location) or 'call' = entered by
       *  Tracking. */
      source?: 'tracking' | 'manual' | 'call';
      placeName?: string | null;
      recordedAt?: string | null;
      lat?: number | null;
      lng?: number | null;
    } | null;
    /** To the drop: tracking's own, else Tracking's entry ('manual') or a call's. */
    eta: {
      source?: 'tracking' | 'manual' | 'call';
      etaAt?: string | null;
      target?: 'loading' | 'unloading' | null;
    } | null;
    /** Tracking's ETA to the loading point, entered at Truck assigned. */
    etaToLoading?: {
      etaAt: string;
      setAt: string;
      setBy: string | null;
    } | null;
    /** The public link the shipper portal and WhatsApp give: {PUBLIC_TRACKING_URL}/{code}. */
    publicLink?: string | null;
  };
};

export type LoadCall = {
  id: string;
  calledAt: string;
  contact: string;
  outcome: string;
  note: string | null;
  locationLabel: string | null;
  etaAt: string | null;
};

export type LogCallBody = {
  contact: 'driver' | 'broker' | 'other';
  outcome: 'connected' | 'no_answer' | 'busy' | 'switched_off' | 'wrong_number';
  /** The number that was called. */
  phone?: string;
  note?: string;
  locationLabel?: string;
  latitude?: number;
  longitude?: number;
  etaAt?: string;
  etaTarget?: 'loading' | 'unloading';
};

export type AddressAreaBody = {
  addressLine1?: string;
  areaLocality?: string;
  pinCode?: string;
};

/**
 * `PATCH loadsmart-ops/loads/:loadId/details` — the reporting time and the
 * pickup / drop area. Time: until the truck reaches loading; pickup area:
 * until Loaded; drop area: until delivered.
 */
export type EditLoadDetailsBody = {
  /** ISO, on the hour or half hour. */
  pickupAt?: string;
  pickupArea?: AddressAreaBody;
  dropArea?: AddressAreaBody;
};

/**
 * `PUT loadsmart-ops/loads/:loadId/unloading-details` — the drop-site
 * receiver (name + 10-digit mobile, both or neither) and/or the unloading
 * appointment (id + date + slot, all or none). Allowed until the truck
 * reaches the drop.
 */
export type UnloadingDetailsBody = {
  receiverName?: string;
  receiverPhone?: string;
  appointmentId?: string;
  /** `YYYY-MM-DD`. */
  appointmentDate?: string;
  appointmentSlot?: string;
};

export type LoadPartnerPayment = {
  id: string;
  paymentNumber?: string | null;
  paymentType: string;
  status: string;
  requestNote?: string | null;
  grossAmount: string;
  netAmount: string;
  tdsAmount: string;
  deductionAmount: string;
  utrReference: string | null;
  raisedAt: string | null;
  /** What Super Admin sees: the advance, each charge, and the TDS (negative). */
  lines: { label: string; amount: number }[] | null;
};

// ── Tracking inbox ─────────────────────────────────────────────────────────

/** New loads (unclaimed), My loads, and Alerts (my loads with an open tracking alert). */
export type TrackingDeskView = 'new' | 'mine' | 'alerts';

export type TrackingInboxQueryArgs = {
  view?: TrackingDeskView;
  /** One of My loads' eight stage filters (a load status). */
  stage?: string;
  status?: string[];
  /** Super Admin: one Tracking member's loads. */
  ownerId?: string;
  q?: string;
  page?: number;
  limit?: number;
};

/** What feeds the truck's location right now. */
export type TrackingTagValue =
  | 'gps_active'
  | 'sim_active'
  | 'consent_pending'
  | 'fastag_only'
  | 'no_tracking';

export type TrackingPaymentStatus =
  'payment_requested' | 'payment_approved' | 'payment_done';

export type TrackingNextAction =
  | 'claim'
  | 'start_trip'
  | 'mark_reached_loading'
  | 'collect_documents'
  | 'raise_advance'
  | 'await_advance_approval'
  | 'record_advance_payment'
  | 'mark_in_transit_unloading'
  | 'mark_reached_unloading'
  | 'upload_pod';

/** An open tracking alert on a Loadsmart load (GET loadsmart-ops/tracking/alerts). Super Admin
 *  gets every Loadsmart load's; `onDesk` says the load is on the Tracking desk (opens, closes). */
export interface TrackingAlert {
  id: string;
  ruleId: string;
  severity: 'info' | 'warning' | 'medium' | 'high' | 'critical' | string;
  status: 'open' | 'acknowledged' | 'closed';
  title: string;
  payload: Record<string, unknown>;
  repeatCount: number;
  openedAt: string;
  closedAt: string | null;
  closeRemark: string | null;
  load: {
    id: string;
    code: string;
    status: string;
    route: string | null;
    vehicleNumber: string | null;
    lrNumber: string | null;
    shipperName: string | null;
    fromCity: string | null;
    toCity: string | null;
    trackingOwnerId: string | null;
    /** The owner's name, for Super Admin's list. */
    trackingOwnerName?: string | null;
    onDesk: boolean;
  };
}

export type TrackingInboxItem = AllLoadsItem & {
  lrNumber: string | null;
  /** The LR number once it exists, else the load code. */
  reference: string;
  paymentStatus: TrackingPaymentStatus | null;
  location: {
    destination: string | null;
    deliverByAt: string | null;
    appointment: { date: string; slot: string | null } | null;
    timing: 'on_time' | 'delayed' | null;
  };
  trackingTag: TrackingTagValue;
  openAlerts: number;
  nextAction: TrackingNextAction | null;
};

export type TrackingInboxResponse = Omit<
  AllLoadsResponse,
  'counts' | 'items'
> & {
  counts: {
    new: number;
    mine: number;
    alerts: number;
    /** My loads per stage filter. */
    stages: Record<string, number>;
  };
  items: TrackingInboxItem[];
};

// ── Settings ───────────────────────────────────────────────────────────────

export type SettingsReasonCode = {
  code: string;
  label: string;
  active: boolean;
};

export type SettingsValues = {
  centralMarginPercent: number;
  marginFloorPercent: number;
  minReportingLeadMinutes: number;
  memoExpiryMinutes: number;
  defaultCarrierAdvancePercent: number;
  originalPodDueDays: number;
  originalPodPenaltyPerDay: number;
  defaultShipperCreditDays: number;
  maxShipperCreditDays: number;
  loadsmartPayee: {
    legalName: string | null;
    bankName: string | null;
    accountNumber: string | null;
    ifsc: string | null;
    upiId: string | null;
  };
  gstPercent: number;
  gstReverseCharge: boolean;
  loadsmartGstStateCode: string;
  invoiceTargetDays: number;
  reasonCodes: SettingsReasonCode[];
};

export type SettingsVersionView = {
  /** Null only before version 1 exists. */
  id: string | null;
  version: number;
  values: SettingsValues;
  note: string | null;
  createdBy: string | null;
  createdAt: string | null;
};

export type SaveSettingsBody = {
  settings: SettingsValues;
  note?: string;
  /** The version the edit started from; a newer one makes the save fail. */
  basedOnVersion?: number;
};

// ── Load papers and POD ────────────────────────────────────────────────────

/** POST /loads/:id/documents — Tracking's Add document: one file of one type with that type's
 *  fields. Tracking's upload counts as approved. */
export type AddTrackingDocumentBody =
  | { docType: 'signed_lr'; fileKey: string; lrNumber?: string }
  | { docType: 'invoice'; fileKey: string; invoiceNumber: string }
  | {
      docType: 'eway_bill';
      fileKey: string;
      ewayBillNumber: string;
      expiresAt: string;
    }
  | { docType: 'loading_slip'; fileKey: string }
  | { docType: 'weighing_slip'; fileKey: string; weighingSlipNumber: string }
  | { docType: 'loading_photo'; fileKey: string }
  | { docType: 'other'; fileKey: string; documentName: string };

export type TrackingDocumentType = AddTrackingDocumentBody['docType'];

/** One document on a load's register, with a signed link to open it. */
export type LoadDocumentFile = {
  id: string;
  docType: string;
  version: number;
  fileKey: string;
  downloadUrl: string | null;
  source: string;
  reviewStatus: string;
  /** When this version was uploaded (ISO). */
  uploadedAt?: string;
  /** False for an older version (only in the history list). */
  current?: boolean;
};

/** `GET loadsmart-ops/loads/:loadId/elr/revisions` — the e-LR's history, oldest first. */
export type ElrRevision = {
  id: string;
  elrNumber: string;
  revision: number;
  action: 'issued' | 'edited' | 'cancelled';
  reason: string | null;
  note: string | null;
  /** The fields this version changed. */
  changes: Record<string, unknown> | null;
  fileKey: string | null;
  createdBy: string | null;
  createdAt: string;
};

/** `PATCH loadsmart-ops/loads/:loadId/elr` — a new e-LR PDF under the same number. */
export type EditElrBody = {
  reason:
    'driver_replaced' | 'wrong_details' | 'relief_driver' | 'transhipment';
  note?: string;
  packages?: number;
  sealNumber?: string;
  driverName?: string;
  driverMobile?: string;
};

export type ReviewDocumentBody = {
  decision: 'approved' | 'rejected';
  reason?: string;
};

/** PATCH /loads/:id/pod */
export type UploadPodBody = {
  podFileKey: string;
  podBackFileKey?: string;
  outcome: 'delivered_ok' | 'delivered_with_issues';
  issueType?: 'damage' | 'shortage' | 'pilferage';
  remark?: string;
};

/** A file on a charge — its name and a short-lived download link. */
export type ChargeFile = { name: string | null; url: string | null };

/** The shipper's latest question on a charge ("Ask about it") and Tracking's answer. */
export type ChargeQueryThread = {
  reason: string;
  askedAt: string | null;
  /** The shipper user who asked. */
  askedBy: string | null;
  attachment: ChargeFile | null;
  reply: string | null;
  repliedAt: string | null;
  repliedBy: string | null;
  replyTag: ChargeReplyTag | null;
  replyAttachment: ChargeFile | null;
};

/** Super Admin's decision on a charge Tracking raised. `reason` is set when they rejected it. */
export type ChargeAdminDecision = {
  decision: 'approved' | 'rejected';
  by: string | null;
  at: string;
  reason: string | null;
};

export type LoadPanelCharge = {
  id: string;
  type: string;
  amount: string | number;
  status: string;
  raisedByParty: string;
  withAdvance: boolean;
  note?: string | null;
  createdAt?: string;
  proof?: ChargeFile | null;
  query?: ChargeQueryThread | null;
  adminDecision?: ChargeAdminDecision | null;
  /** The carrier's side, once approved. */
  carrierPaidWith?: ChargePaidWith | null;
  /** How Tracking asked for it, before approval too. */
  requestedPaidWith?: ChargePaidWith | null;
  /** A charge paid now, once Tracking recorded it. */
  payment?: { paidAt: string; utrReference: string | null } | null;
};

/** GET /approvals?type=advance&type=charge — what waits for Super Admin. */
type ApprovalLoadFacts = {
  load: { id: string; code: string; lrNumber: string | null };
  shipperName: string | null;
  carrier: { name: string; type: string } | null;
  raisedByName: string | null;
};
export type TrackingApprovalsResponse = {
  advances: (ApprovalLoadFacts & {
    payment: {
      id: string;
      paymentNumber: string | null;
      grossAmount: string;
      tdsAmount: string;
      netAmount: string;
      status: string;
      raisedAt: string | null;
    };
  })[];
  pendingCharges: (ApprovalLoadFacts & {
    id: string;
    label: string;
    amount: string;
    paidWith: ChargePaidWith | null;
    shipperApprovalVia: 'shipper' | 'on_behalf' | 'preapproved' | null;
    createdAt: string;
  })[];
};

/** The kind of answer Tracking gives (backend CHARGE_REPLY_TAGS). */
export type ChargeReplyTag =
  'clarification' | 'proof_shared' | 'amount_revised' | 'other';

/** POST /loads/:id/ls-charges/:chargeId/reply — puts the charge back with the shipper. */
export type ReplyToChargeQueryBody = {
  reply: string;
  tag?: ChargeReplyTag;
  attachmentFileKey?: string;
};

/** POST /loads/:id/ls-charges — `other` needs a remark. */
export type RaiseChargeBody = {
  head:
    | 'loading'
    | 'loading_detention'
    | 'tarpaulin'
    | 'overloading'
    | 'parking'
    | 'godown'
    | 'unloading'
    | 'unloading_detention'
    | 'toll'
    | 'other';
  amount: number;
  remark?: string;
  proofFileKey?: string;
  /** How the broker gets it: paid now (separately), with the advance, or with the balance. */
  paidWith: ChargePaidWith;
  /** The shipper approved it on a call: Tracking approves on their behalf. */
  approveOnBehalf?: boolean;
};

export type ChargePaidWith = 'now' | 'advance' | 'balance';

/** GET /loads/:id/partner-advance/preview — the advance drawer's numbers, worked out by the
 *  server, and which "paid with" choices a new charge has right now. */
export type PartnerAdvancePreview = {
  loaded: boolean;
  loadingSlipApproved: boolean;
  carrierFreight: number | null;
  advancePercent: number;
  defaultAmount: number | null;
  maxAmount: number | null;
  maxPercent: number;
  tdsPercent: number;
  /** Why the carrier is at that rate. */
  tdsReason: string;
  charges: {
    id: string;
    head: string;
    label: string;
    amount: number;
    approvedVia: 'shipper' | 'on_behalf' | 'preapproved' | null;
  }[];
  /** Advance charges the shipper hasn't decided yet. */
  waitingCharges: string[];
  advance: unknown;
  chargePaidWithOptions: ChargePaidWith[];
};

/** POST /loads/:id/elr */
export type IssueElrBody = {
  packages: number;
  sealNumber?: string;
};

export type DecidePodBody = {
  decision: 'accepted' | 'rejected';
  reason?: string;
};

// ── Post a load on behalf of a shipper (Approval team) ─────────────────────

/** GET loadsmart-ops/shippers — `pending` shippers are listed but cannot be posted for. */
export type PostingShipperRow = {
  id: string;
  name: string;
  city: string | null;
  status: 'active' | 'pending';
  lastLoadAt: string | null;
};

export type PostingShipperQueryArgs = { search?: string; limit?: number };

/** Pickers below are read inside the chosen shipper's account. */
export type PostingCustomerRow = {
  id: string;
  code: string;
  name: string;
};

export type PostingPlaceRow = {
  id: string;
  label: string;
  addressLine1: string | null;
  city: string;
  state: string;
  pinCode: string;
};

export type PostingCommodityRow = {
  id: string;
  name: string;
  packaging: string | null;
};

/** Truck picker: each step lists only what the earlier picks allow. */
export type TruckOptionsResponse = {
  bodies: { value: TruckBody; label: string }[];
  capacities: number[];
  lengthsFt: string[];
};

/** The broker truck type steps take no shipper. */
export type BrokerTruckOptionsQueryArgs = {
  body?: TruckBody;
  capacityTons?: number;
};

export type TruckOptionsQueryArgs = {
  tenantId: string;
  body?: TruckBody;
  capacityTons?: number;
};

export type PostingCustomersQueryArgs = {
  tenantId: string;
  /** Empty → the shipper's recent customers. */
  search?: string;
};

export type PostingPlacesQueryArgs = { tenantId: string; customerId?: string };

export type PostingTruckPick = {
  body: TruckBody;
  capacityTons: number;
  bodyLengthFt: string;
};

/** The shipper's own posting body (market fleet only for Loadsmart posts). */
export type PostingBody = {
  mode: 'market_fleet';
  customerId?: string;
  pickup: { loadingPointId: string };
  drop: { customerDeliveryPointId: string } | { loadingPointId: string };
  /** ISO, on the hour or half hour. */
  pickupAt: string;
  deliverByAt?: string;
  commodity: { productId: string } | { name: string };
  packaging: string;
  weightTonnes?: number;
  truckCount: number;
  truck: PostingTruckPick;
  acceptedTrucks?: PostingTruckPick[];
  price:
    | { mode: 'set_target'; basis: 'per_trip' | 'per_tonne'; rate: number }
    | { mode: 'ask_for_quotes' };
  /** 0 = no advance. */
  advancePercentage: number;
  balancePaidBy: 'shipper' | 'consignee';
  note?: string;
  title?: string;
};

export type PostForShipperBody = {
  posting: PostingBody;
  request: {
    channel: 'whatsapp' | 'call' | 'email';
    requestedBy: string;
    proofFileKey?: string;
  };
};

export type PostForShipperArgs = {
  tenantId: string;
  body: PostForShipperBody;
  /** Same key on a retry → the load is not posted twice. */
  idempotencyKey: string;
};

export type PostForShipperResult = {
  loads: { id: string; code: string }[];
  duplicate: boolean;
};

// --- Approval: the shipper accounts (Shippers master, read-only) ---

export type ShipperAccountsQueryArgs = {
  search?: string;
  status?: string;
  page?: number;
  limit?: number;
};

export type ShipperAccountRow = {
  id: string;
  name: string;
  legalName: string | null;
  city: string | null;
  state: string | null;
  status: string;
  contactName: string | null;
  contactPhone: string | null;
  gstin: string | null;
  salesUserId?: string | null;
  salesName: string | null;
  /** `assigned` by Admin, or the `referral` code's owner; null when nobody. */
  salesSource?: 'assigned' | 'referral' | null;
  outstanding: number;
  loadsLast30Days: number;
  lastLoadAt: string | null;
};

export type ShipperAccountsSummary = {
  approved: number;
  movedLoadIn30Days: number;
  awaiting: number;
  waitingOverADay: number;
  noSalesperson: number;
  withOverdue: number;
  overdueAmount: number;
};

export type ShipperAccountsResponse = {
  total: number;
  page: number;
  limit: number;
  counts: Record<string, number>;
  summary: ShipperAccountsSummary;
  items: ShipperAccountRow[];
};

export type ShipperTerms = {
  configured: boolean;
  shipperAdvancePercent: number | null;
  shipperAdvanceDays: number | null;
  balancePayer: 'shipper' | 'consignee';
  podType: 'image' | 'original';
  creditDays: number | null;
  physicalLr: boolean;
  physicalLrNote: string | null;
  preapprovedCharges: { head: string; maxAmount: number | null }[];
  billingInstructions: { head: string; notBilledUnder: number }[];
  billingNote: string | null;
  /** Prefilled on this shipper's invoices; null: Settings' default. */
  gstTreatment: 'forward_charge' | 'reverse_charge' | null;
  updatedAt: string | null;
  updatedBy: string | null;
  updatedByRole: string | null;
};

export type ShipperTermsBody = Omit<
  ShipperTerms,
  'configured' | 'updatedAt' | 'updatedBy' | 'updatedByRole'
>;

export type ShipperAccountProfile = {
  id: string;
  name: string;
  status: string;
  approvedAt: string | null;
  city: string | null;
  state: string | null;
  salesName: string | null;
  kpis: {
    loadsLast30Days: number;
    loadsTotal: number;
    outstanding: number;
    outstandingInvoices: number;
    overdue: number;
    overdueInvoices: number;
    overdueDays: number | null;
    rating: number | null;
    ratingCount: number;
  };
  company: {
    legalName: string | null;
    gstin: string | null;
    pan: string | null;
    gstNameMatched: boolean | null;
    gstVerifiedAt: string | null;
    hasOwnFleet: boolean | null;
    address: string;
    contact: {
      name: string | null;
      phone: string | null;
      email: string | null;
    };
  };
  terms: ShipperTerms;
  counts: {
    loadingPoints: number;
    consignees: number;
    documents: number;
    loads: number;
    invoices: number;
    tickets: number;
    activity: number;
  };
};

export type ShipperLoadingPointRow = {
  id: string;
  name: string;
  address: string;
  contactName: string | null;
  contactPhone: string | null;
  geofenceMeters: number | null;
  pinned: boolean;
  status: string;
  loads: number;
  lastLoadAt: string | null;
  lastLoadCode: string | null;
};

export type ShipperConsigneeRow = {
  id: string;
  name: string;
  unloadingPoint: string | null;
  unloadingPoints: number;
  contactName: string | null;
  contactPhone: string | null;
  gstin: string | null;
  loads: number;
  lastLoadAt: string | null;
  lastLoadCode: string | null;
};

export type ShipperDocumentRow = {
  id: string;
  type: string;
  label: string;
  number: string | null;
  status: 'pending' | 'verified' | 'invalid';
  verifiedAt: string | null;
  rejectionReason: string | null;
  uploadedAt: string;
};

export type ShipperInvoiceRow = {
  id: string;
  invoiceNumber: string;
  loadId: string;
  loadCode: string | null;
  total: number;
  advanceReceived: number;
  balanceDue: number;
  openAmount: number | null;
  status: string;
  dueDate: string | null;
  overdue: boolean;
  issuedAt: string;
};

export type ShipperActivityRow = {
  id: string;
  action: string | null;
  resource: string | null;
  by: string | null;
  at: string;
  title: string;
  category: 'onboarding' | 'terms' | 'documents' | 'money' | 'other';
  tone: 'blue' | 'green' | 'amber' | 'red' | 'grey';
  detail: string | null;
};

// ── Placement board (work queue + load page) ───────────────────────────────

export const PLACEMENT_TABS = [
  'all',
  'without_bids',
  'with_bids',
  'placed',
  'mine',
  'pickup_today',
  'memo_sent',
  'memo_confirmed',
] as const;
export type PlacementTab = (typeof PLACEMENT_TABS)[number];

export type MemoState = 'not_sent' | 'sent' | 'expired' | 'accepted';

export type BrokerResponseKind =
  | 'bid'
  | 'declined'
  | 'no_truck'
  | 'call_back_later'
  /** Only ever logged from a broker's own WhatsApp reply ("Negotiate" / "Give rate" tapped,
   *  rate not sent yet) — never offered on the manual "Log bid" form. */
  | 'negotiating';
export type BrokerResponseChannel =
  'manual_entry' | 'phone' | 'whatsapp' | 'email';

export type RequirementSendStatus = 'sent' | 'not_on_whatsapp' | 'failed';

/** The broker's newest answer that came in on WhatsApp (their own tap or typed reply). */
export type BrokerWhatsappReply = {
  response: BrokerResponseKind;
  rate: number | null;
  at: string;
};

/** The load's WhatsApp requirement to one broker — null until it's been sent at least once. */
export type BrokerWhatsappActivity = {
  status: RequirementSendStatus;
  sentAt: string;
  deliveredAt: string | null;
  readAt: string | null;
  /** WhatsApp's raw error, for the tech team (shown as a tooltip). */
  failReason: string | null;
  /** On a `failed` send: the backend's pill label and what Placement should do. */
  failure: WhatsappFailure | null;
  lastReply: BrokerWhatsappReply | null;
} | null;

/** A failed WhatsApp send in Placement's words — worded by the backend. */
export type WhatsappFailure = {
  label: string;
  hint: string;
};
export type BrokerCallOutcome =
  | 'connected'
  | 'no_answer'
  | 'busy'
  | 'switched_off'
  | 'wrong_number'
  | 'not_interested'
  | 'call_back_later';

export type PlacementBoardQueryArgs = {
  tab?: PlacementTab;
  q?: string;
  tenantId?: string;
  page?: number;
  limit?: number;
};

export type PlacementBoardRow = {
  sourcingId: string;
  loadId: string;
  loadCode: string;
  lrNumber: string | null;
  loadStatus: string;
  tenantId: string;
  shipperName: string | null;
  goods: string | null;
  route: { from: string | null; to: string | null; distanceKm: number | null };
  reportingAt: string | null;
  truckType: string | null;
  /** Body picked at posting. Optional until the backend sends it on every row. */
  truckBody?: 'open' | 'closed' | null;
  expectedPrice: number | null;
  brokersMatched: number;
  activeBids: number;
  placed: boolean;
  vehicleNumber: string | null;
  ownerId: string | null;
  memo: MemoState;
  tabs: PlacementTab[];
};

export type PlacementBoardResponse = {
  tiles: {
    loadsWorked: number;
    placed: number;
    notPlaced: number;
    memoConfirmed: number;
  };
  counts: Record<PlacementTab, number>;
  total: number;
  page: number;
  limit: number;
  items: PlacementBoardRow[];
};

/** `ls_partner_bids` row — the live bid per partner (one per load, revised in place). */
export type PlacementPartnerBidView = {
  id: string;
  partner: { id: string; name: string; partnerType?: string };
  rate: string;
  vehicleNumber: string | null;
  truckVerified: boolean | null;
  status: 'received' | 'sent' | 'won' | 'lost' | string;
  /** `rate` and `shipperPrice` are in the load's own basis (per tonne on a per-tonne load). */
  shipperPrice: number;
  /** The broker's rate and Loadsmart's shipper price as trip totals — what Placement works in. */
  tripRate: number;
  shipperTripPrice: number;
  /** Loadsmart's actual price with the shipper for this bid (trip total); null when not sent. */
  sentTripPrice?: number | null;
  /** How the bid's latest rate came in (the broker's own WhatsApp reply, or Placement's entry);
   *  null when not known. */
  channel: BrokerResponseChannel | null;
  createdAt: string;
  /** Last change to the bid — a revised rate, a truck, or its status; a rate revised on
   *  WhatsApp updates this, not createdAt. Null until the bid has had one. */
  updatedAt: string | null;
};

/** The shipper's counter on Loadsmart's bid, as Placement sees it. Amounts are trip totals. */
export type ShipperCounterView = {
  bidId: string;
  loadId: string;
  /** The broker bid behind Loadsmart's bid. */
  partnerBidId: string;
  /** The shipper's counter, and Loadsmart's price it answers. */
  rate: number;
  bidPrice: number;
  note: string | null;
  at: string | null;
  marginPercent: number;
  /** The counter less Loadsmart's margin — what the broker is offered by default. */
  suggestedBrokerRate: number;
  broker: { id: string; name: string; phone: string } | null;
  /** The broker's rate now. */
  brokerRate: number | null;
  /** Placement's offer to the broker, once sent. */
  sentToBroker: { rate: number; at: string } | null;
};

/** `POST /sourcings/:id/broker-counter` — the counter to the broker, as a trip total. */
export type BrokerCounterBody = { bidId: string; rate?: number; note?: string };

/** `POST /sourcings/:id/send-bids` — several broker bids to the shipper at once. */
export type SendBidsBody = { bids: SendBidBody[] };
export type SendBidsResponse = {
  sent: { partnerBidId: string; bidId: string }[];
  failed: { partnerBidId: string; reason: string }[];
};

/** `POST /loads/:loadId/bids/:bidId/counter-response` — Placement's answer to the counter. */
export type ShipperCounterAnswerBody = {
  accepted: boolean;
  negotiationNote?: string;
  /** The broker agreed to come down to this trip rate. */
  brokerRate?: number;
};

export type PlacementBidWindow = {
  hours: number;
  extendedByMinutes: number;
  opensAt: string;
  closesAt: string;
  closed: boolean;
} | null;

/** A posting address as the load page shows it (backend's `fullAddress`): "Plot 66, Gate 1" /
 *  "Focal point, Rajpura" / "Punjab – 140401", plus the raw parts and `full` joining all three. */
export type PlacementFullAddress = {
  label: string | null;
  addressLine1: string | null;
  areaLocality: string | null;
  city: string | null;
  state: string | null;
  pinCode: string | null;
  latitude: number | null;
  longitude: number | null;
  line1: string | null;
  line2: string | null;
  line3: string | null;
  full: string | null;
} | null;

export type PlacementPageResponse = PlacementBoardRow & {
  sourcingStatus: string;
  requirements: {
    pickup: string | null;
    drop: string | null;
    pickupAddress: PlacementFullAddress;
    dropAddress: PlacementFullAddress;
    truckType: string | null;
    truckLengthFt: number | null;
    goods: string | null;
    weightTonnes: number | null;
    /** As posted, e.g. "bags", "50 kg bags". */
    packaging: string | null;
    reportBy: string | null;
    shipperBalanceTermsDays: number | null;
  };
  pricing: {
    expectedPrice: number | null;
    shipperPrice: number | null;
    marketRate: number | null;
    rateCeiling: number | null;
    marginPercent: number;
    marginFloorPercent: number;
  };
  bidWindow: PlacementBidWindow;
  /** When the shipper posted the load (ISO). */
  postedAt: string | null;
  /** Who Loadsmart competes with on this posting: the shipper's own transporters it went to. */
  competing: { ownTransporters: number };
  requirementSent: { at: string; brokers: number } | null;
  rateHandoff: {
    broker: { id: string; name: string } | null;
    chosenRate: number | null;
    shipperPrice: number | null;
    priceSentAt: string | null;
  };
  latestBids: PlacementPartnerBidView[];
  /** The shipper's counters on Loadsmart's bids, waiting for Placement (newest first). */
  shipperCounters?: ShipperCounterView[];
  callList: { id: string; name: string; phone: string }[];
  memo: {
    state: MemoState;
    /** The newest memo version sent to the shipper, with its PDF. */
    latest: PlacementMemoLatest | null;
    /** The load's memo expiry window (minutes), as configured when it was posted — shown before
     *  a memo is sent, since the memo itself has no expiresAt yet to read it off of. */
    expiryMinutes: number;
    /** What VAHAN and Sarathi answered; null while the load has no truck. */
    checks: LoadChecksView | null;
    /** Storage keys of the photos uploaded with the driver — open with `files/by-key`. */
    licencePhotos: {
      front: string | null;
      back: string | null;
      rcCopy: string | null;
    };
    /** Ready-to-open links for those photos (null when none or not signed). */
    licencePhotoUrls?: {
      front: string | null;
      back: string | null;
      rcCopy: string | null;
    };
    truckNumber: string | null;
    driverName: string | null;
    driverPhone: string | null;
    drivingLicence: string | null;
    /** The driver's date of birth (`YYYY-MM-DD`) saved with the truck and driver, for Edit.
     *  Not sent by older backends. */
    driverDateOfBirth?: string | null;
  };
  teamContacts: {
    placementOwner: { id: string; name: string; phone: string | null } | null;
    driver: { name: string; phone: string | null } | null;
    broker: { name: string; phone: string | null } | null;
    shipperOperations: {
      id: string;
      name: string;
      phone: string | null;
    } | null;
    unloadingContact: { name: string; phone: string | null } | null;
    shipperSales: { id: string; name: string; phone: string | null } | null;
  };
};

/** `lane`: the broker runs the load's lane; `en_route`: the load lies on the way of the
 *  broker's lane (lane-matching). `truck_type` is no longer sent. */
export type PlacementMatchReason = 'lane' | 'en_route' | 'truck_type';

/** The broker lane that matched the load. */
export type PlacementLaneMatch = {
  kind: 'lane' | 'en_route';
  /** "Rajasthan → Punjab" */
  lane: string;
  /** How far the load is off the lane's straight line; 0 inside its ends. */
  offRouteKm: number;
};

/** `GET /sourcings/:id/brokers` row — the brokers on the load's lane (best first), then any
 *  added by hand. */
export type PlacementMatchedBroker = {
  partnerId: string;
  /** The broker-master row (`GET /brokers`) behind this partner. */
  brokerId: string | null;
  name: string;
  phone: string;
  matched: boolean;
  added: boolean;
  reasons: PlacementMatchReason[];
  loadsOnLane: number;
  rating: number | null;
  /** Null for a broker added by hand. */
  laneMatch?: PlacementLaneMatch | null;
  /** From the broker master: the truck types they run, their base and the person to call. */
  truckTypes?: string[];
  region?: string | null;
  contactName?: string | null;
  /** The requirement sent to this broker on WhatsApp and their latest WhatsApp reply; null when
   *  it was never sent to them. */
  whatsapp?: BrokerWhatsappActivity;
};

/** `GET /partners` row — the broker/fleet-owner master. */
export type PlacementPartner = {
  id: string;
  name: string;
  phone: string;
  partnerType: string;
  status: string;
};

export type BrokerCallInput = {
  partnerId: string;
  outcome: BrokerCallOutcome;
  quotedRate?: number;
  remarks?: string;
};

export type PlacementBrokerCallEntry = {
  id: string;
  at: string;
  outcome: BrokerCallOutcome;
  quotedRate: number | null;
  remarks: string | null;
  calledBy: string;
};

export type PlacementBrokerCallGroup = {
  partnerId: string | null;
  name: string | null;
  calls: PlacementBrokerCallEntry[];
};

/** `POST /sourcings/:id/partner-bids` body — "Record a broker response": a bid (needs a rate), a
 *  decline, no truck, or a call-back. */
export type PartnerBidInput = {
  partnerId: string;
  rate?: number;
  vehicleNumber?: string;
  response?: BrokerResponseKind;
  channel?: BrokerResponseChannel;
  note?: string;
};

/** Loadsmart's side of a broker's bid history: what happened to Loadsmart's bids built on the
 *  broker's bid. */
export type LoadsmartBidEvent =
  | 'sent_to_shipper'
  | 'shipper_countered'
  | 'broker_countered'
  | 'counter_accepted'
  | 'counter_declined'
  | 'shipper_rejected'
  | 'replaced'
  | 'won'
  | 'lost';

export type BidHistoryResponse = {
  partner: { id: string; name: string };
  responses: {
    id: string;
    /** `broker`: what the broker said. `loadsmart`: what happened to Loadsmart's bid on it. */
    source?: 'broker' | 'loadsmart';
    at: string;
    response: BrokerResponseKind | LoadsmartBidEvent;
    rate: number | null;
    channel: BrokerResponseChannel | null;
    note: string | null;
    vehicleNumber: string | null;
    enteredBy: string | null;
  }[];
};

export type ExtendBidWindowBody = { hours: number; reason?: string };

export type SendRequirementBody = { partnerIds?: string[] };

export type SendRequirementResponse = {
  sentAt: string;
  sentCount: number;
  recipients: {
    partnerId: string;
    name: string | null;
    phone: string | null;
    /** `already_sent`: skipped — a send to this broker already went out earlier. */
    status: RequirementSendStatus | 'already_sent';
    failReason: string | null;
    /** On `failed`: the backend's pill label and what Placement should do. */
    failure: WhatsappFailure | null;
    sentAt: string | null;
    deliveredAt: string | null;
    readAt: string | null;
  }[];
};

export type SendBidBody = {
  partnerBidId: string;
  shipperPrice?: number;
  negotiationNote?: string;
};

/** `POST /loads/:id/driver` — "Partner names the driver": checked on VAHAN (truck) and Sarathi
 *  (licence, with the date of birth). The memo goes out by itself once both checks clear. */
/** GET loadsmart-ops/loads/:loadId/driver/lookup — the driver already on file (one row per
 *  person) for a licence / mobile, so Verify truck & driver fills from the record. */
export type DriverOnRecord = {
  id: string;
  fullName: string;
  mobile: string | null;
  licenceNumber: string | null;
  /** YYYY-MM-DD */
  dateOfBirth: string | null;
};
export type DriverLookupResponse = {
  driver: DriverOnRecord | null;
  /** The licence and mobile belong to two different drivers (saving is refused with this). */
  conflict: string | null;
};

export type NameDriverBody = {
  driverName: string;
  driverMobile: string;
  licenceNumber: string;
  /** `YYYY-MM-DD`. */
  dateOfBirth: string;
  vehicleNumber?: string;
  /** Required unless already on file (Edit driver keeps them). */
  licenceFrontFileKey?: string;
  licenceBackFileKey?: string;
  rcCopyFileKey?: string;
};

/** `POST /loads/:id/driver/documents` — replace or add the licence photos / RC copy. */
export type UpdateDriverDocumentsBody = {
  licenceFrontFileKey?: string;
  licenceBackFileKey?: string;
  rcCopyFileKey?: string;
};

export type PlacementMemoLatest = {
  id: string;
  reference: string;
  version: number;
  status: 'sent' | 'accepted' | 'expired' | 'superseded' | 'withdrawn';
  sentAt: string;
  expiresAt: string;
  acceptedAt: string | null;
  /** Storage key of the memo PDF — resolve it with `files/by-key`. */
  pdfFileKey: string | null;
};

/** One govt-portal check — truck on VAHAN, driver licence on Sarathi (both through ULIP). */
export type LoadCheckView = {
  status: 'passed' | 'failed' | 'unavailable' | (string & {});
  /** What the portal found wrong (not found, an expired paper, the wrong licence class …). */
  failures?: string[];
  /** Why a check could not run, or that an earlier result was reused. */
  notes?: string[];
  /** `manual` when an admin verified it by hand. */
  source?: string;
  subjectRef?: string;
  /** Truck only: RC, fitness, insurance, PUC and permit validity dates. */
  papers?: Record<string, string | undefined> | null;
  /** Driver only: the licence's holder name, validity and class (Sarathi's, or just the validity
   *  date after a manual check — a manual check never sets licenceClass/transportClass). */
  licence?: {
    holderName: string | null;
    validUntil: string | null;
    licenceClass: string | null;
    transportClass: string | null;
  } | null;
  checkedAt?: string;
} | null;

export type LoadChecksView = {
  truck: LoadCheckView;
  driver: LoadCheckView;
  /** True when both checks passed — what the memo waits on. */
  clear: boolean;
  blockers: string[];
  truckManualAllowed: boolean;
  driverManualAllowed: boolean;
};

export type NameDriverResponse = {
  memo: unknown | null;
  checks: LoadChecksView;
};

/** Truck paper validity dates (YYYY-MM-DD), as VAHAN returns them or as read off the papers. */
export type TruckPapers = {
  rcValidTo?: string;
  fitnessValidTo?: string;
  insuranceValidTo?: string;
  pucValidTo?: string;
  permitValidTo?: string;
};

/** VAHAN is down, or failed the truck — an admin checks the papers by hand. Over a VAHAN failure
 *  a note is required, and VAHAN's dates stand unless newer ones are entered here. */
export type ManualTruckCheckBody = {
  rcChecked: true;
  /** Every paper's expiry date (IST day) — all required. */
  papers: Required<TruckPapers>;
  note?: string;
};
/** Sarathi can't confirm the licence — an admin verifies it by hand. */
export type ManualDriverCheckBody = {
  licenceChecked: true;
  /** The licence's validity date (IST day) — required. */
  validUntil: string;
  note?: string;
};

/** The shipper accepted the memo on a call. */
export type ConfirmMemoBody = {
  loadingContactName?: string;
  loadingContactPhone?: string;
  loadingPointNote?: string;
};

export type BrokerStatus =
  'approved' | 'awaiting_approval' | 'on_hold' | 'rejected';

export type BrokersQueryArgs = {
  status?: BrokerStatus;
  search?: string;
  page?: number;
  limit?: number;
};

/** One row of `GET /loadsmart-ops/brokers`. */
export type BrokerListItem = {
  id: string;
  brokerName: string;
  contactName: string;
  phone: string;
  isOnWhatsapp: boolean;
  email: string | null;
  base: string;
  /** The truck types as their common labels ("Open · 6 T · 24 ft"). */
  truckSources: string[];
  /** The same truck types as picks, for Edit added details. */
  truckTypes: BrokerTruckType[];
  lane: { origin: string; destinations: string[]; label: string };
  tdsPercent: number;
  loadsLast30Days: number;
  rating: number | null;
  status: BrokerStatus;
  holdReason: string | null;
  pendingOriginalPods: number;
};

export type BrokersResponse = {
  items: BrokerListItem[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  /** The summary cards — across every broker, not the current tab/search. */
  summary: {
    approved: { count: number; placedLoadLast30Days: number };
    awaitingApproval: { count: number };
    onHold: { count: number };
    originalPodsPast15Days: { count: number; brokers: number };
    onWhatsapp: { count: number; notOnWhatsapp: number };
  };
  /** Tab counts — across every broker. */
  tabs: { all: number } & Record<BrokerStatus, number>;
};

export type BrokerOriginalPodStatus =
  | 'yet_to_dispatch'
  | 'dispatched'
  | 'received_filed'
  | 'not_contactable'
  | 'not_traceable';

export type CarrierPaymentStatus =
  'raised' | 'approved' | 'on_hold' | 'rejected' | 'paid';

/** A row of "Recent loads placed" on the broker page. */
export type BrokerRecentLoad = {
  loadId: string;
  code: string;
  fromCity: string | null;
  toCity: string | null;
  vehicleNumber: string | null;
  truckType: string | null;
  carrierTrip: number | null;
  originalPod: {
    status: BrokerOriginalPodStatus;
    courierName: string | null;
    deliveredOn: string | null;
    receivedAt: string | null;
  } | null;
  advanceStatus: CarrierPaymentStatus | null;
  balanceStatus: CarrierPaymentStatus | null;
};

export type BrokerNote = {
  id: string;
  body: string;
  createdAt: string;
  createdByName: string | null;
};

export type BrokerLanePair = { fromCity: string; toCity: string };

export type BrokerBank = {
  accountName: string | null;
  bankName: string | null;
  accountNumber: string | null;
  ifsc: string | null;
  upiId: string | null;
};

export type BrokerDocumentType =
  | 'pan_card'
  | 'aadhaar'
  | 'gst_certificate'
  | 'cancelled_cheque'
  | 'agreement'
  | 'trade_licence'
  | 'other';

/** A document on file — details only, no file. */
export type BrokerDocument = {
  id: string;
  docType: BrokerDocumentType;
  docNumber: string | null;
  issuedOn: string | null;
  expiresOn: string | null;
  note: string | null;
  updatedAt: string;
  updatedByName: string | null;
};

/** `POST|PUT /loadsmart-ops/brokers/:brokerId/documents[/:documentId]`. */
export type BrokerDocumentBody = {
  docType: BrokerDocumentType;
  docNumber: string | null;
  issuedOn: string | null;
  expiresOn: string | null;
  note: string | null;
};

export type BrokerActivityKind =
  | 'bid_placed'
  | 'bid_countered'
  | 'bid_sent_to_shipper'
  | 'bid_won'
  | 'bid_lost'
  | 'truck_placed'
  | 'advance_paid'
  | 'balance_paid'
  | 'truck_cancelled'
  | 'note'
  | 'approved'
  | 'added';

/** One line of the broker's Activity (latest 20, newest first). */
export type BrokerActivity = {
  id: string;
  kind: BrokerActivityKind;
  at: string;
  load: { id: string; code: string } | null;
  amount: number | null;
  vehicleNumber: string | null;
  /** Note text, driver name, payment UTR or cancellation reason. */
  detail: string | null;
  byName: string | null;
};

/** `GET /loadsmart-ops/brokers/:brokerId` — the broker page. */
export type BrokerDetail = BrokerListItem & {
  businessType: string | null;
  pan: { number: string; verified: boolean } | null;
  /** From the documents on file, else onboarding (older records: last 4 digits only). */
  aadhaar: { number: string; linkedToPan: boolean } | null;
  aadhaarLinkedToPan: boolean;
  /** Why the broker is at its TDS rate. */
  tdsReason: string;
  asmName: string | null;
  approved: { at: string; byName: string | null } | null;
  createdAt: string;
  /** "Added by Loadsmart" — kept on the broker's partner row. */
  added: {
    partnerId: string;
    truckerSalesName: string | null;
    truckerSalesPhone: string | null;
    /** null: the settings' default applies. */
    advancePercent: number | null;
    defaultAdvancePercent: number;
    noteForPlacement: string | null;
    preferredLanes: BrokerLanePair[];
  };
  bank: BrokerBank;
  documents: BrokerDocument[];
  kpis: {
    loadsPlaced: number;
    loadsPlacedLast30Days: number;
    bidsSent: number;
    bidsWon: number;
    trucksCancelled90Days: number;
    balanceDue: number;
    balanceDueLoads: number;
  };
  recentLoads: BrokerRecentLoad[];
  activity: BrokerActivity[];
};

/** `PATCH /loadsmart-ops/brokers/:brokerId` — only the fields sent change. */
/** A truck type picked like a transporter's: body · tonnes · length ("22", "8-10"). */
export type BrokerTruckType = {
  bodyType: TruckBody;
  capacityTons: number;
  lengthFt: string;
};

export type UpdateBrokerBody = Partial<{
  contactName: string;
  phone: string;
  isOnWhatsapp: boolean;
  claimedLane: { origin: string; destinations: string[] };
  truckerSalesName: string | null;
  truckerSalesPhone: string | null;
  advancePercent: number | null;
  noteForPlacement: string | null;
  preferredLanes: BrokerLanePair[];
  bank: BrokerBank;
  truckTypes: BrokerTruckType[];
  aadhaarLinkedToPan: boolean;
}>;

/** A load's SIM consent as the tracking service reports it, and whether the link can go again. */
export interface SimConsentActions {
  /** False when the load isn't tracked by SIM. */
  applicable: boolean;
  /** valid | link_sent | given | unavailable | no_number — null when not applicable. */
  status: string | null;
  canResend: boolean;
  resendBlockedReason: string | null;
  sentAt: string | null;
  suggestion: string | null;
}

// ── Masters → Drivers (GET/POST/PATCH /loadsmart-ops/brokers/drivers) ──────

export type BrokerDriverStatus = 'active' | 'inactive';

/** The latest Sarathi (or manual) check of the licence, on any load. */
export type BrokerDriverLicenceState =
  'verified' | 'manual' | 'expired' | 'failed' | 'unavailable' | 'not_checked';

export type BrokerDriversQueryArgs = {
  brokerId?: string;
  status?: BrokerDriverStatus;
  search?: string;
  page?: number;
  limit?: number;
};

export type BrokerDriverListItem = {
  id: string;
  broker: { id: string; name: string };
  fullName: string;
  mobile: string;
  isOnWhatsapp: boolean;
  licenceNumber: string;
  /** `YYYY-MM-DD`. */
  dateOfBirth: string | null;
  status: BrokerDriverStatus;
  note: string | null;
  licence: {
    state: BrokerDriverLicenceState;
    holderName: string | null;
    validUntil: string | null;
    licenseClass: string | null;
    transportClass: string | null;
    checkedAt: string | null;
    failures: string[];
  };
  lastVehicleNumber: string | null;
  loadsLast30Days: number;
  totalLoads: number;
  lastLoad: { id: string; code: string | null; at: string | null } | null;
  createdAt: string;
  updatedAt: string;
};

export type BrokerDriversResponse = {
  items: BrokerDriverListItem[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  /** The summary cards — across every driver (of the broker, when filtered by one). */
  summary: {
    total: { count: number; active: number };
    verified: { count: number };
    expiringIn30Days: { count: number };
    needsAttention: { count: number };
    onWhatsapp: { count: number; notOnWhatsapp: number };
  };
  tabs: { all: number; active: number; inactive: number };
};

export type BrokerDriverPhoto = { key: string; url: string | null } | null;

export type BrokerDriverDetail = BrokerDriverListItem & {
  photos: { front: BrokerDriverPhoto; back: BrokerDriverPhoto };
  loads: {
    id: string;
    code: string;
    status: string;
    fromCity: string | null;
    toCity: string | null;
    vehicleNumber: string | null;
    namedAt: string;
    memoAcceptedAt: string | null;
  }[];
  trucks: { vehicleNumber: string; loads: number; lastUsedAt: string }[];
  checks: {
    id: string;
    loadId: string;
    loadCode: string | null;
    status: 'passed' | 'failed' | 'unavailable';
    source: 'portal' | 'manual';
    failures: string[];
    notes: string[];
    validUntil: string | null;
    licenseClass: string | null;
    checkedAt: string;
  }[];
};

export type UpdateBrokerDriverBody = Partial<{
  fullName: string;
  mobile: string;
  isOnWhatsapp: boolean;
  licenceNumber: string;
  dateOfBirth: string | null;
  licenceFrontFileKey: string | null;
  licenceBackFileKey: string | null;
  status: BrokerDriverStatus;
  note: string | null;
}>;

export type CreateBrokerDriverBody = {
  brokerId: string;
  fullName: string;
  mobile: string;
  isOnWhatsapp: boolean;
  licenceNumber: string;
  dateOfBirth: string;
  licenceFrontFileKey?: string | null;
  licenceBackFileKey?: string | null;
  status?: BrokerDriverStatus;
  note?: string | null;
};
