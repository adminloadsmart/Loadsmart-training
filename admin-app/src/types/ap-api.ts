// The Payables API on the ops console (/v1/loadsmart-ops). Money arrives as
// numbers on the worked-out figures and as decimal strings on stored rows.

export type ApApiStatus =
  | 'new'
  | 'delivered_with_issues'
  | 'delivered_without_issues'
  | 'original_pod_in_transit'
  | 'original_pod_received'
  | 'pod_lost'
  | 'payment_requested'
  | 'carrier_partially_paid'
  | 'carrier_fully_paid';

export type ApApiPaymentMode = 'neft' | 'rtgs' | 'upi';
export type ApApiCallContact =
  'driver' | 'carrier' | 'courier' | 'shipper' | 'other';

export type ApApiQueueItem = {
  sourcingId: string;
  load: {
    id: string;
    code: string;
    lrNumber: string | null;
    vehicleNumber: string | null;
  };
  route: { from: string | null; to: string | null };
  shipperName: string | null;
  carrier: { id: string; name: string; type: string } | null;
  apStatus: ApApiStatus | null;
  deliveredWithIssues: boolean;
  owner: { id: string; name: string | null } | null;
  podImageOn: string;
  originalPod: {
    method: 'driver' | 'courier' | null;
    courierName: string | null;
    awb: string | null;
    expectedOn: string | null;
    receivedOn: string | null;
    lostBy: 'courier' | 'driver' | null;
    lostOn: string | null;
  };
  daysInBucket: number;
  podPenalty: number;
  beforeTds: number;
  carrierBalance: number;
  lastRequestRejected: boolean;
};

export type ApApiQueue = {
  items: ApApiQueueItem[];
  total: number;
  page: number;
  limit: number;
  counts: Partial<Record<ApApiStatus, number>>;
  tabCounts: { new: number; mine: number; approvals: number };
};

export type ApApiPayment = {
  id: string;
  amount: string;
  utrReference: string;
  mode: ApApiPaymentMode;
  paidOn: string;
  proofFileKey: string;
  recordedByName: string | null;
  recordedAt: string;
};

export type ApApiRequest = {
  id: string;
  requestNumber: string;
  grossAmount: string;
  tdsPercent: string;
  tdsAmount: string;
  netAmount: string;
  status: 'pending' | 'approved' | 'rejected' | 'withdrawn';
  raisedAt: string;
  raisedByName: string | null;
  decidedAt: string | null;
  withdrawnAt: string | null;
  decisionReason: string | null;
  note: string | null;
  payments: ApApiPayment[];
};

export type ApApiLoad = ApApiQueueItem & {
  podNote: string | null;
  lostNote: string | null;
  driver: { name: string | null; phone: string | null };
  carrierDetail: {
    phone: string | null;
    bankName: string | null;
    bankAccountName: string | null;
    panNumber: string | null;
    aadhaarLinked: boolean;
    tdsDeclarationOnFile: boolean;
  };
  delivery: {
    issue: string | null;
    details: string | null;
    remarks: string | null;
  };
  shipperNeedsOriginal: boolean;
  shipperPayment: { paid: boolean; paidAt: string | null };
  charges: {
    id: string;
    type: string;
    amount: number;
    withAdvance: boolean;
  }[];
  balance: {
    beforeTds: number;
    alreadyRequested: number;
    available: number;
    tdsPercent: number;
    figures: {
      partnerTrip: number;
      approvedCharges: number;
      advancePaid: number;
      penalty: number;
      csDeduction: number;
      apDeductions: number;
    };
    holds: string[];
    canRaise: boolean;
    bank: {
      bankAccountNumber: string | null;
      bankIfsc: string | null;
      upiId: string | null;
    };
    deductions: {
      id: string;
      amount: string;
      reason: string;
      source: string;
    }[];
    requests: ApApiRequest[];
  };
  documents: {
    id: string;
    docType: string;
    fileKey: string;
    uploadedByName: string | null;
    createdAt: string;
  }[];
  calls: {
    id: string;
    at: string;
    by: string;
    byName: string | null;
    outcome: string;
    note: string | null;
    contact?: ApApiCallContact;
    name?: string | null;
    phone?: string | null;
    followUpOn?: string | null;
  }[];
  activity: {
    id: string;
    step: string;
    byName: string | null;
    at: string;
    metadata: Record<string, unknown> | null;
  }[];
};

export type ApApiApproval = {
  request: Omit<ApApiRequest, 'payments' | 'raisedByName'>;
  shipperName: string | null;
  carrierName: string | null;
  raisedByName: string | null;
  load: { id: string; code: string; lrNumber: string | null };
};

export type ApPaymentBody = {
  amount: number;
  utrReference: string;
  mode: ApApiPaymentMode;
  paidOn: string;
  proofFileKey: string;
};

export type ApCallBody = {
  outcome: string;
  note?: string;
  contact: ApApiCallContact;
  name?: string;
  phone?: string;
  followUpOn?: string;
};
