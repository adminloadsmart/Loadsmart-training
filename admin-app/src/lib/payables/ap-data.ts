// The shapes the Payables screens work with. ap-api.ts fills them from the API.

/** Today in India, `YYYY-MM-DD` — the day the server judges back-dated entries by. */
export const TODAY = new Date(Date.now() + 5.5 * 3_600_000)
  .toISOString()
  .slice(0, 10);

export type ApMember = { id: string; name: string; ini: string };

export type ApBank = {
  bank: string;
  last4: string;
  ifsc: string;
  holder: string;
};
export type ApCarrier = {
  name: string;
  type: string;
  panCat: string;
  pan: string;
  aadhaarLinked: boolean;
  declaration: boolean;
  phone: string;
  bank: ApBank | null;
};
export type ApDoc = {
  id: string;
  name: string;
  kind: 'doc' | 'img' | 'dmg';
  by: string;
  on: string;
  fileKey: string;
};
export type ApCharge = {
  id: string;
  head: string;
  amount: number;
  mode: 'with_balance' | 'paid';
};
export type ApDeduction = {
  id: string;
  amount: number;
  reason: string;
  source: 'AP' | 'CS';
};
export type ApPayment = {
  id: string;
  amount: number;
  utr: string;
  mode: string;
  paidOn: string;
  /** The advice's file name, and the key it is opened with. */
  advice: string;
  adviceKey: string;
  by: string;
  at: string;
};
export type ApRequestStatus = 'pending' | 'approved' | 'rejected' | 'withdrawn';
export type ApRequest = {
  id: string;
  /** The BR number shown to people. */
  no: string;
  gross: number;
  tdsPercent: number;
  tds: number;
  net: number;
  raisedOn: string;
  raisedBy: string;
  status: ApRequestStatus;
  decidedOn?: string;
  reason?: string;
  note?: string;
  payments: ApPayment[];
};
export type ApCall = {
  id: string;
  who: string;
  name: string;
  phone: string;
  outcome: string;
  note: string;
  at: string;
  by: string;
  byId: string;
  follow?: string;
};
export type ApActivity = { id: string; t: string; by: string; at: string };
export type ApPod = {
  method: 'courier' | 'driver' | null;
  courier: string;
  awb: string;
  expected: string;
  receivedOn: string;
  lost: { by: string; on: string; note: string } | null;
  note: string;
};
export type ApLoad = {
  /** The load's id (used in URLs and calls). */
  id: string;
  /** LOAD-nnnn. */
  code: string;
  lr: string;
  shipper: string;
  from: string;
  to: string;
  podAt: string;
  claimedBy: string | null;
  ownerName: string;
  apStatus: string;
  carrier: ApCarrier;
  driver: { name: string; phone: string };
  freight: number;
  advance: number;
  outcome: 'clean' | 'issue';
  issue: string | null;
  ar: { shipperPaid: boolean; paidOn?: string } | null;
  originalPodShipper: boolean;
  charges: ApCharge[];
  deductions: ApDeduction[];
  requests: ApRequest[];
  calls: ApCall[];
  activity: ApActivity[];
  pod: ApPod;
  docs: ApDoc[];
  /** Figures the server worked out; the screens never recalculate them. */
  bucketDays: number;
  podPenalty: number;
  before: number;
  available: number;
  requested: number;
  tdsPercent: number;
  holds: string[];
  rejected: boolean;
};
