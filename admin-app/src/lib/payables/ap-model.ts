// Payables display rules: formatting, labels, and reading the figures the server
// worked out. Money, TDS, penalty and status are never recalculated here.

import { type ApCarrier, type ApLoad, type ApRequest } from './ap-data';

/* ---------- formatting ---------- */
export const inr = (n: number) => '₹' + Math.round(n).toLocaleString('en-IN');
export const inr2 = (n: number) =>
  '₹' +
  Number(n).toLocaleString('en-IN', {
    minimumFractionDigits: n % 1 ? 2 : 0,
    maximumFractionDigits: 2,
  });
const MONTH_ABBREVIATIONS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];
const parseDateOnly = (dateStr: string) =>
  new Date(dateStr.slice(0, 10) + 'T00:00:00');
export const fmtD = (dateStr?: string | null) => {
  if (!dateStr) return '—';
  const date = parseDateOnly(dateStr);
  return date.getDate() + ' ' + MONTH_ABBREVIATIONS[date.getMonth()];
};
export const fmtDT = (dateStr?: string | null) => {
  if (!dateStr) return '';
  const time = dateStr.slice(11, 16);
  return fmtD(dateStr) + (time ? ', ' + time : '');
};
export const days = (fromDate: string, toDate: string) =>
  Math.round(
    (parseDateOnly(toDate).getTime() - parseDateOnly(fromDate).getTime()) /
      86400000
  );
export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join('') || '?';

/* ---------- money + status logic ---------- */
export function tdsRate(carrier: ApCarrier) {
  if (carrier.declaration) return { rate: 0, why: 'Declaration on file' };
  if (!carrier.pan || !carrier.aadhaarLinked)
    return { rate: 20, why: 'PAN not linked to Aadhaar' };
  if (carrier.panCat === 'Individual' || carrier.panCat === 'HUF')
    return { rate: 1, why: carrier.panCat };
  return { rate: 2, why: carrier.panCat };
}
export function bucketDays(load: ApLoad) {
  return load.bucketDays;
}
/** null while the lost-POD penalty rule is on hold. */
export function penalty(load: ApLoad) {
  return load.pod.lost ? null : load.podPenalty;
}
export function money(load: ApLoad) {
  const chargesWB = load.charges
    .filter((charge) => charge.mode === 'with_balance')
    .reduce((sum, charge) => sum + charge.amount, 0);
  const chargesPaid = load.charges
    .filter((charge) => charge.mode === 'paid')
    .reduce((sum, charge) => sum + charge.amount, 0);
  const tds = { rate: load.tdsPercent, why: tdsRate(load.carrier).why };
  const paidNet = (request: ApRequest) =>
    request.payments.reduce((sum, payment) => sum + payment.amount, 0);
  const paidTotal = load.requests.reduce(
    (sum, request) => sum + paidNet(request),
    0
  );
  return {
    chargesWB,
    chargesPaid,
    pen: load.podPenalty,
    before: load.before,
    t: tds,
    requested: load.requested,
    available: load.available,
    paidTotal,
    tdsTotal: (load.before * tds.rate) / 100,
    netTotal: load.before - (load.before * tds.rate) / 100,
    reqNet: (request: ApRequest) => request.net,
    paidNet,
  };
}
export type ApReqState =
  'pending' | 'approved' | 'part' | 'paid' | 'rejected' | 'withdrawn';
export function reqState(load: ApLoad, request: ApRequest): ApReqState {
  if (request.status !== 'approved') return request.status;
  const paid = money(load).paidNet(request);
  return request.net - paid <= 0.5 ? 'paid' : paid > 0 ? 'part' : 'approved';
}
export type ApStatus =
  | 'new'
  | 'nomethod'
  | 'transit'
  | 'received'
  | 'lost'
  | 'requested'
  | 'partly'
  | 'fully';
const FROM_API: Record<string, ApStatus> = {
  delivered_with_issues: 'nomethod',
  delivered_without_issues: 'nomethod',
  original_pod_in_transit: 'transit',
  original_pod_received: 'received',
  pod_lost: 'lost',
  payment_requested: 'requested',
  carrier_partially_paid: 'partly',
  carrier_fully_paid: 'fully',
};
export function status(load: ApLoad): ApStatus {
  if (!load.claimedBy) return 'new';
  return FROM_API[load.apStatus] ?? 'nomethod';
}
export const STATUS: Record<
  string,
  { label: string; tone: 'amber' | 'red' | 'green' | 'blue' | 'teal' | 'grey' }
> = {
  nomethod: { label: 'POD details not recorded', tone: 'amber' },
  dwi: { label: 'Delivered with issues', tone: 'red' },
  dwo: { label: 'Delivered without issues', tone: 'green' },
  transit: { label: 'Original POD in transit', tone: 'blue' },
  received: { label: 'Original POD received', tone: 'teal' },
  lost: { label: 'POD lost', tone: 'red' },
  requested: { label: 'Payment requested', tone: 'amber' },
  partly: { label: 'Carrier partially paid', tone: 'blue' },
  fully: { label: 'Carrier fully paid', tone: 'green' },
  new: { label: 'New', tone: 'grey' },
};
export const FILTERS = [
  { id: 'dwi', label: 'Delivered with issues' },
  { id: 'dwo', label: 'Delivered without issues' },
  { id: 'transit', label: 'Original POD in transit' },
  { id: 'received', label: 'Original POD received' },
  { id: 'lost', label: 'POD lost' },
  { id: 'requested', label: 'Payment requested' },
  { id: 'partly', label: 'Carrier partially paid' },
  { id: 'fully', label: 'Carrier fully paid' },
] as const;
export const SHORT: Record<string, string> = {
  dwi: 'Delivered with issues',
  dwo: 'Delivered without issues',
  transit: 'POD in transit',
  received: 'POD received',
  lost: 'POD lost',
  requested: 'Payment requested',
  partly: 'Partly paid',
  fully: 'Fully paid',
  nomethod: 'Details missing',
};
export function lastRejected(load: ApLoad) {
  const lastRequest = load.requests[load.requests.length - 1];
  return lastRequest && lastRequest.status === 'rejected' ? lastRequest : null;
}
/** Why a balance request can't be raised now, from the server's holds. */
export function requestBlock(
  load: ApLoad
): { why: string; kind?: 'ar' | 'bank' | 'pending' | 'none' } | null {
  if (!load.holds.length) return null;
  const why = load.holds
    .map((hold) => hold.charAt(0).toUpperCase() + hold.slice(1) + '.')
    .join(' ');
  const has = (word: string) => load.holds.some((hold) => hold.includes(word));
  const kind = has('shipper')
    ? 'ar'
    : has('bank account')
      ? 'bank'
      : has('pending')
        ? 'pending'
        : has('nothing is left')
          ? 'none'
          : undefined;
  return { why, kind };
}
export function canEditMoney(load: ApLoad) {
  return (
    !load.requests.some((request) => request.status === 'pending') &&
    status(load) !== 'fully'
  );
}
