// Shapes of the Receivables ticket API (/v1/loadsmart-ops/ar).

export type ArKind = 'advance' | 'balance';
export type ArStage =
  | 'advance_due'
  | 'advance_paid'
  | 'pod_image_in'
  | 'invoice_generated'
  | 'awaiting_original_pod'
  | 'pod_in_transit'
  | 'pod_received_by_payer'
  | 'invoice_paid_closed'
  | 'short_excess';
export type ArClosedHow =
  'paid' | 'paid_with_balance' | 'excess' | 'short' | 'written_off';
export type ArMode = 'neft' | 'rtgs' | 'imps' | 'upi' | 'cheque' | 'other';
export type ArPayer = 'shipper' | 'consignee';
export type ArContactMode = 'call' | 'email';
export type ArCancelReason =
  | 'wrong_gstin'
  | 'shipper_disputes_charge'
  | 'wrong_amount'
  | 'wrong_bill_to'
  | 'other';

export type ArBillingParty = {
  name: string;
  gstin: string | null;
  address: string | null;
};

export type ArMoney = {
  toCollect: number;
  chargeable: number;
  settled: number;
  outstanding: number;
};

export type ArRoute = { from: string | null; to: string | null };

export type ArRow = {
  id: string;
  ticketNumber: string;
  kind: ArKind;
  stage: ArStage;
  closedHow: ArClosedHow | null;
  closedAt: string | null;
  closedBy: string | null;
  closedRemark: string | null;
  advanceRequestedAt: string | null;
  tenantId: string;
  loadId: string;
  loadCode: string;
  lrNumber: string | null;
  route: ArRoute;
  vehicleNumber: string | null;
  freight: number;
  approvedCharges: number;
  advanceReceived: number;
  shipperInvoiceNumber: string | null;
  invoiceSentAt: string | null;
  loadedAt: string | null;
  deliveredAt: string | null;
  lastPayment: { paidOn: string; utrReference: string | null } | null;
  ownerId: string | null;
  claimedAt: string | null;
  canAct: boolean;
  shipper: {
    name: string | null;
    needsOriginalPod: boolean;
    balancePayer: ArPayer;
    creditDays: number;
  };
  invoiceNumber: string | null;
  combinedInvoiceId: string | null;
  money: ArMoney;
  dueOn: string | null;
  followUpOn: string | null;
  overdueDays: number;
  flags: string[];
  createdAt: string;
};

export type ArQueue = {
  items: ArRow[];
  total: number;
  page: number;
  limit: number;
  counts: {
    stages: Record<ArStage, number>;
    attention: Record<string, number>;
    scopes: { mine: number; unclaimed: number; everyone: number };
  };
};

export type ArPayment = {
  id: string;
  ticketId: string;
  amount: string;
  paidOn: string;
  mode: ArMode;
  modeNote: string | null;
  paidFrom: string | null;
  payer: ArPayer;
  utrReference: string | null;
  proofFileKey: string | null;
  tdsHeld: string;
  deductions: { amount: number; reason: string }[];
  remark: string | null;
  chequeNumber: string | null;
  chequeBank: string | null;
  chequeDate: string | null;
  chequeStatus: 'clearing' | 'cleared' | 'bounced' | null;
  chequeClearedOn: string | null;
  chequeBouncedOn: string | null;
  chequeBounceReason: string | null;
  combinedPaymentId: string | null;
  editHistory: {
    at: string;
    by: string;
    reason: string;
    changes: Record<string, { from: unknown; to: unknown }>;
  }[];
  recordedBy: string | null;
  recordedAt: string;
};

export type ArInvoice = {
  id: string;
  ticketId: string;
  invoiceNumber: string;
  amount: string;
  advanceIncluded: boolean;
  pdfFileKey: string;
  billTo: ArBillingParty | null;
  shipTo: ArBillingParty | null;
  sentTo: string | null;
  sentAt: string | null;
  receiptDate: string | null;
  combinedInvoiceId: string | null;
  status: 'draft' | 'sent' | 'cancelled';
  cancelReason: ArCancelReason | null;
  cancelRemark: string | null;
  cancelledAt: string | null;
};

export type ArFollowUp = {
  id: string;
  mode: ArContactMode;
  withWhom: string;
  note: string;
  attachmentFileKey: string | null;
  happenedAt: string;
  createdBy: string | null;
};

export type ArReminder = {
  id: string;
  remindOn: string;
  remindTime: string;
  mode: ArContactMode;
  toWhom: string;
  note: string | null;
  doneAt: string | null;
  createdBy: string | null;
  createdAt: string;
};

export type ArDispatch = {
  sentVia: 'courier' | 'hand';
  courierName: string | null;
  awb: string | null;
  sentOn: string;
  expectedOn: string | null;
  receivedByShipperOn: string | null;
};

export type ArContact = {
  name: string | null;
  phone: string | null;
  email: string | null;
};

export type ArDetail = {
  ticket: ArRow;
  load: {
    id: string;
    code: string;
    lrNumber: string | null;
    vehicleNumber: string | null;
    route: ArRoute;
    consignee: { name: string | null; city: string | null };
    driver: { name: string | null; phone: string | null };
    loadedAt: string | null;
    deliveredAt: string | null;
    shipperInvoiceNumber: string | null;
  };
  shipper: {
    name: string | null;
    accountsContact: ArContact;
    billTo: ArBillingParty | null;
    shipTo: ArBillingParty | null;
    podTerms: 'original' | 'image';
    weeklyCombinedBilling: boolean;
    balancePayer: ArPayer;
  };
  charges: { head: string; amount: number }[];
  documents: { docType: string; fileKey: string }[];
  reportedPayment: {
    id: string;
    amount: number;
    paidOn: string;
    mode: string | null;
    utrReference: string | null;
    proofFileKey: string | null;
  } | null;
  invoiceDefault: { amount: number; gst: number };
  terms: {
    creditDays: number;
    advancePercent: number;
    billingInstructions: { head: string; notBilledUnder: number }[];
    billingNote: string | null;
  };
  money: ArMoney & {
    freight: number;
    approvedCharges: number;
    advanceReceived: number;
    advancePercent: number;
  };
  nextStep: string;
  invoice: ArInvoice | null;
  invoices: ArInvoice[];
  payments: ArPayment[];
  originalPod: {
    atLoadsmart: boolean;
    expectedOn: string | null;
    dispatch: ArDispatch | null;
  };
  followUps: ArFollowUp[];
  reminders: ArReminder[];
  consigneeContact: {
    name: string;
    phone: string;
    email: string | null;
  } | null;
};

export type ArActivity = {
  id: string;
  actorName: string | null;
  toValue: string;
  metadata: Record<string, unknown>;
  createdAt: string;
};

export type ArShipperSummary = {
  tenantId: string;
  name: string | null;
  podTerms: 'image' | 'original';
  creditDays: number;
  billing: 'weekly_combined' | 'per_load';
  outstanding: number;
  overdue: number;
  openTickets: number;
};

export type ArTerms = {
  creditDays: number | null;
  shipperAdvancePercent: string | null;
  balancePayer: ArPayer;
  podType: 'image' | 'original';
  billingInstructions: { head: string; notBilledUnder: number }[];
  billingNote: string | null;
  weeklyCombinedBilling: boolean;
  accountsContactName: string | null;
  accountsContactPhone: string | null;
  accountsContactEmail: string | null;
  billTo: ArBillingParty | null;
  shipTo: ArBillingParty | null;
};

export type ArShipperDetail = {
  tenantId: string;
  name: string | null;
  terms: ArTerms | null;
  tickets: ArRow[];
};

export type ArCombined = {
  id: string;
  tenantId: string;
  combinedNumber: string;
  ownerId: string;
  status: 'draft' | 'sent';
  summaryFileKey: string | null;
  sentTo: string | null;
  sentAt: string | null;
  createdAt: string;
};

export type ArCombinedDetail = {
  combined: ArCombined;
  canAct: boolean;
  items: {
    invoice: ArInvoice;
    ticketId: string;
    ticketNumber: string;
    loadCode: string;
    lrNumber: string | null;
    route: ArRoute;
    closedHow: ArClosedHow | null;
    stage: ArStage;
    money: ArMoney;
    dueOn: string | null;
    payments: ArPayment[];
  }[];
};

export type ArTrackerShipper = {
  tenantId: string;
  name: string | null;
  readyToInvoice: ArRow[];
  invoiceSent: ArRow[];
  combinedInvoices: ArCombined[];
};

export type ArPodItem = ArRow & { dispatch: ArDispatch | null };

export type ArPodTracker = {
  waitingFromBroker: ArPodItem[];
  readyToSend: ArPodItem[];
  inTransit: ArPodItem[];
  received: ArPodItem[];
};

export type ArPaymentBody = {
  amount: number;
  paidOn: string;
  mode: ArMode;
  modeNote?: string;
  paidFrom?: string;
  payer?: ArPayer;
  utrReference?: string;
  proofFileKey?: string;
  remark?: string;
  cheque?: { number: string; bank: string; branch?: string; date: string };
  confirmDifferentUtr?: boolean;
  tdsHeld?: number;
  deductions?: { amount: number; reason: string }[];
  ifShort?: 'keep_open' | 'write_off';
  writeOffReason?: string;
  excessRemark?: string;
};

export type ArPaymentEditBody = {
  reason: string;
  paidOn?: string;
  mode?: ArMode;
  modeNote?: string;
  paidFrom?: string;
  utrReference?: string;
  proofFileKey?: string;
  remark?: string;
  amount?: number;
  tdsHeld?: number;
  deductions?: { amount: number; reason: string }[];
  confirmDifferentUtr?: boolean;
};

export type ArCombinedPaymentBody = Omit<
  ArPaymentBody,
  'tdsHeld' | 'deductions' | 'ifShort' | 'writeOffReason' | 'excessRemark'
> & {
  tdsHeld?: number;
  deduction?: number;
  deductionReason?: string;
  settles: { ticketId: string; amount: number; shortRemark?: string }[];
};

export type ArInvoiceBody = {
  invoiceNumber: string;
  pdfFileKey: string;
  amount?: number;
};
