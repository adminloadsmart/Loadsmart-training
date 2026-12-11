// Response shapes from the backend's ops console, /v1/loadsmart-ops — only the
// fields the Payables screens read (the rest are in loadsmart-ops.ts). Dates
// are ISO strings; money is a numeric string, as the API returns it.

export type LsPartner = {
  id: string;
  name: string;
  phone: string;
  tdsPercent: string;
  bankAccountNumber: string | null;
  bankIfsc: string | null;
};

export type LsLoad = {
  id: string;
  code: string;
  status: string;
  elrNumber: string | null;
  vehicleNumber: string | null;
  deliveredAt: string | null;
};

export type LsSourcing = {
  id: string;
  loadId: string;
  load: LsLoad;
  partner: LsPartner | null;
};

export type LsPaymentStatus =
  'raised' | 'approved' | 'on_hold' | 'rejected' | 'paid';

/** A carrier advance or balance — GET /partner-payments, load detail. */
export type LsPartnerPayment = {
  id: string;
  loadId: string;
  paymentType: 'advance' | 'balance';
  status: LsPaymentStatus;
  grossAmount: string;
  tdsAmount: string;
  deductionAmount: string;
  netAmount: string;
  lines: { label: string; amount: number }[] | null;
  utrReference: string | null;
  proofFileKey: string | null;
  paidAt: string | null;
  raisedAt: string | null;
  decisionReason: string | null;
  createdAt: string;
};

export type LsOriginalPodStatus =
  | 'yet_to_dispatch'
  | 'dispatched'
  | 'received_filed'
  | 'not_contactable'
  | 'not_traceable';

export type LsOriginalPodCall = {
  at: string;
  outcome: string;
  note: string | null;
};

/** The original-POD tracker row on a load. */
export type LsOriginalPod = {
  status: LsOriginalPodStatus;
  deliveredOn: string;
  courierName: string | null;
  docketNumber: string | null;
  holder: string | null;
  receivedAt: string | null;
  penaltyAmount: string | null;
  calls: LsOriginalPodCall[];
};

/** One row of GET /original-pods. */
export type LsOriginalPodView = {
  tracker: LsOriginalPod;
  load: { id: string; code: string; vehicleNumber: string | null };
  partner: { id: string; name: string; phone: string } | null;
  days: number;
  daysLate: number;
  penalty: number;
};

/** GET /loads/:loadId — the fields Payables uses. */
export type LsLoadDetail = {
  sourcing: LsSourcing;
  partnerPayments: LsPartnerPayment[];
  originalPod: LsOriginalPod | null;
};

/** GET /loads/:loadId/partner-balance — the balance now and what holds it. */
export type LsBalancePreview = {
  amounts: {
    gross: number;
    tds: number;
    deductions: number;
    net: number;
    lines: { label: string; amount: number }[];
  };
  holds: string[];
};

export type PaymentDecisionBody = {
  paymentId: string;
  loadId: string;
  decision: 'approved' | 'on_hold' | 'rejected';
  reason?: string;
};

export type RecordPaymentBody = {
  loadId: string;
  type: 'advance' | 'balance';
  utrReference: string;
  proofFileKey?: string;
  /** What was paid (default: the approved net) and how. */
  amount?: number;
  mode?: 'neft' | 'upi' | 'rtgs';
};

export type RaisePartnerBalanceBody = {
  loadId: string;
  amount: number;
  deduction: number;
};

export type UpdateOriginalPodBody = {
  loadId: string;
  status?: LsOriginalPodStatus;
  courierName?: string;
  docketNumber?: string;
  holder?: string;
};

export type OriginalPodCallBody = {
  loadId: string;
  outcome: string;
  note?: string;
};
