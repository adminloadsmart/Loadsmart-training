import { differenceInCalendarDays } from 'date-fns';

import type { Tone } from '@/data/fleet-owners-data';
import { formatDateTime, formatRupees } from '@/lib/loadsmart-ops/format';
import type {
  BrokerActivity,
  BrokerDetail,
  BrokerDocument,
  BrokerDocumentType,
  BrokerListItem,
  BrokerRecentLoad,
  BrokerStatus,
} from '@/types/loadsmart-ops';

type TagView = { label: string; tone: Tone };

export const BROKER_STATUS: Record<BrokerStatus, TagView> = {
  approved: { label: 'Approved', tone: 'green' },
  awaiting_approval: { label: 'Awaiting approval', tone: 'amber' },
  on_hold: { label: 'On hold', tone: 'amber' },
  rejected: { label: 'Rejected', tone: 'red' },
};

export const brokerStatusLabel = (
  b: Pick<BrokerListItem, 'status' | 'holdReason'>
) =>
  b.status === 'on_hold' && b.holdReason
    ? `${BROKER_STATUS.on_hold.label} · ${b.holdReason}`
    : BROKER_STATUS[b.status].label;

/** "9829073162" → "98290 73162". */
export const formatPhone = (phone: string) =>
  /^\d{10}$/.test(phone) ? `${phone.slice(0, 5)} ${phone.slice(5)}` : phone;

/** The broker's claimed lane as chips: "Rajasthan ⇔ Punjab", one per destination. */
export const claimedLaneChips = (lane: BrokerListItem['lane']) =>
  lane.destinations.length
    ? lane.destinations.map((d) => `${lane.origin} ⇔ ${d}`)
    : [lane.origin];

/** "Jaipur, Rajasthan · Trucker sales … · ASM … · Approved 28 Jul by …" — missing parts left out. */
export function brokerMetaLine(b: BrokerDetail): string {
  return [
    b.base,
    b.added.truckerSalesName && `Trucker sales ${b.added.truckerSalesName}`,
    b.asmName && `ASM ${b.asmName}`,
    b.approved &&
      `Approved ${formatDateTime(b.approved.at, 'd MMM')}${
        b.approved.byName ? ` by ${b.approved.byName}` : ''
      }`,
  ]
    .filter(Boolean)
    .join(' · ');
}

export function brokerKpis(b: BrokerDetail) {
  const k = b.kpis;
  return [
    {
      label: 'Loads placed',
      value: String(k.loadsPlaced),
      note: `${k.loadsPlacedLast30Days} in the last 30 days`,
    },
    {
      label: 'Bid win rate',
      value: k.bidsSent
        ? `${Math.round((k.bidsWon / k.bidsSent) * 100)}%`
        : '—',
      note: `${k.bidsWon} of ${k.bidsSent} bids sent to shippers`,
    },
    {
      label: 'Trucks cancelled',
      value: String(k.trucksCancelled90Days),
      note: 'After placement, 90 days',
    },
    {
      label: 'Balance due',
      value: formatRupees(k.balanceDue),
      note: k.balanceDueLoads
        ? `${k.balanceDueLoads} load${k.balanceDueLoads === 1 ? '' : 's'}, balance not paid yet`
        : 'Nothing due',
    },
  ];
}

/** The carrier advance the broker gets: "90% (Default)" or "85%". */
export const advanceLabel = (added: BrokerDetail['added']) =>
  added.advancePercent === null
    ? `${added.defaultAdvancePercent}% (Default)`
    : `${added.advancePercent}%`;

export function originalPodTag(load: BrokerRecentLoad): TagView {
  const pod = load.originalPod;
  if (!pod) return { label: 'Not due', tone: 'muted' };
  switch (pod.status) {
    case 'yet_to_dispatch':
      return { label: 'Yet to dispatch', tone: 'amber' };
    case 'dispatched':
      return {
        label: pod.courierName
          ? `Dispatched · ${pod.courierName}`
          : 'Dispatched',
        tone: 'blue',
      };
    case 'received_filed': {
      if (pod.receivedAt && pod.deliveredOn) {
        const days = differenceInCalendarDays(
          new Date(pod.receivedAt),
          new Date(pod.deliveredOn)
        );
        return {
          label: `Received in ${days} day${days === 1 ? '' : 's'}`,
          tone: 'green',
        };
      }
      return { label: 'Received', tone: 'green' };
    }
    case 'not_contactable':
      return { label: 'Not contactable', tone: 'red' };
    case 'not_traceable':
      return { label: 'Not traceable', tone: 'red' };
  }
}

export function carrierPaymentTag(load: BrokerRecentLoad): TagView {
  const { advanceStatus: adv, balanceStatus: bal } = load;
  if (bal === 'paid') return { label: 'Fully paid', tone: 'green' };
  if (bal === 'on_hold') return { label: 'Balance on hold', tone: 'amber' };
  if (bal) return { label: 'Balance raised', tone: 'blue' };
  if (adv === 'paid') return { label: 'Advance paid', tone: 'green' };
  if (adv === 'on_hold') return { label: 'Advance on hold', tone: 'amber' };
  if (adv) return { label: 'Advance raised', tone: 'blue' };
  return { label: 'Not raised', tone: 'muted' };
}

export const BROKER_DOCUMENT_TYPES: Record<BrokerDocumentType, string> = {
  pan_card: 'PAN card',
  aadhaar: 'Aadhaar',
  gst_certificate: 'GST certificate',
  cancelled_cheque: 'Cancelled cheque',
  agreement: 'Broker agreement',
  trade_licence: 'Trade licence',
  other: 'Other',
};

/** "234567890123" → "2345 6789 0123". An older record that kept only the last 4 digits
 *  reads "XXXX XXXX 0123". */
export const formatAadhaar = (n: string) =>
  /^\d{4}$/.test(n) ? `XXXX XXXX ${n}` : n.replace(/(\d{4})(?=\d)/g, '$1 ');

/** "ABCDE1234F", or an Aadhaar as "2345 6789 0123". */
export const documentNumberLabel = (d: BrokerDocument) =>
  !d.docNumber
    ? 'No number recorded'
    : d.docType === 'aadhaar'
      ? formatAadhaar(d.docNumber)
      : d.docNumber;

/** "Valid till 12 Mar 2027", "Expired 2 Jan 2026" or the issue date. */
export function documentValidity(d: BrokerDocument): TagView | null {
  if (d.expiresOn) {
    const expired = d.expiresOn < new Date().toISOString().slice(0, 10);
    const date = formatDateTime(d.expiresOn, 'd MMM yyyy');
    return expired
      ? { label: `Expired ${date}`, tone: 'red' }
      : { label: `Valid till ${date}`, tone: 'green' };
  }
  return d.issuedOn
    ? {
        label: `Issued ${formatDateTime(d.issuedOn, 'd MMM yyyy')}`,
        tone: 'muted',
      }
    : null;
}

const CANCEL_REASON = (code: string) =>
  code.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());

/** One Activity line: what happened, and the dot colour. The load code is shown separately. */
export function activityLine(a: BrokerActivity): {
  text: string;
  dot: string;
} {
  const amount = a.amount !== null ? ` ${formatRupees(a.amount)}` : '';
  switch (a.kind) {
    case 'bid_placed':
      return {
        text: `Bid${amount} on`,
        dot: 'bg-primary',
      };
    case 'bid_countered':
      return { text: `Countered at${amount} on`, dot: 'bg-primary' };
    case 'bid_sent_to_shipper':
      return { text: 'Bid sent to shipper on', dot: 'bg-primary' };
    case 'bid_won':
      return {
        text: `Won the bid${amount ? ` at${amount}` : ''} on`,
        dot: 'bg-emerald-500',
      };
    case 'bid_lost':
      return { text: 'Lost the bid on', dot: 'bg-muted-foreground/40' };
    case 'truck_placed':
      return {
        text: `Truck${a.vehicleNumber ? ` ${a.vehicleNumber}` : ''} placed${
          a.detail ? ` with driver ${a.detail}` : ''
        } on`,
        dot: 'bg-emerald-500',
      };
    case 'advance_paid':
      return { text: `Advance${amount} paid on`, dot: 'bg-emerald-500' };
    case 'balance_paid':
      return { text: `Balance${amount} paid on`, dot: 'bg-emerald-500' };
    case 'truck_cancelled':
      return {
        text: `Truck${a.vehicleNumber ? ` ${a.vehicleNumber}` : ''} cancelled${
          a.detail ? ` (${CANCEL_REASON(a.detail)})` : ''
        } on`,
        dot: 'bg-red-500',
      };
    case 'note':
      return { text: a.detail ?? '', dot: 'bg-amber-500' };
    case 'approved':
      return { text: 'Broker approved', dot: 'bg-emerald-500' };
    case 'added':
      return { text: 'Broker added', dot: 'bg-muted-foreground/40' };
  }
}

/** What each document type needs — kept in step with the backend's BROKER_DOCUMENT_RULES. */
export type BrokerDocumentRule = {
  numberLabel: string;
  numberRequired: boolean;
  /** Checked after spaces are removed (and upper-cased, except Aadhaar). */
  pattern: RegExp;
  message: string;
  placeholder: string;
  maxLength: number;
  numeric: boolean;
  issuedOnRequired: boolean;
  expiresOnRequired: boolean;
  noteRequired: boolean;
  /** At most one of this type per broker. */
  single: boolean;
};

const docRule = (
  r: Partial<BrokerDocumentRule> &
    Pick<BrokerDocumentRule, 'numberLabel' | 'pattern' | 'message'>
): BrokerDocumentRule => ({
  numberRequired: true,
  placeholder: '',
  maxLength: 50,
  numeric: false,
  issuedOnRequired: false,
  expiresOnRequired: false,
  noteRequired: false,
  single: false,
  ...r,
});

export const BROKER_DOCUMENT_RULES: Record<
  BrokerDocumentType,
  BrokerDocumentRule
> = {
  pan_card: docRule({
    numberLabel: 'PAN number',
    pattern: /^[A-Z]{5}\d{4}[A-Z]$/,
    message: 'Enter a valid PAN, e.g. ABCDE1234F.',
    placeholder: 'ABCDE1234F',
    maxLength: 10,
    single: true,
  }),
  aadhaar: docRule({
    numberLabel: 'Aadhaar number',
    pattern: /^[2-9]\d{11}$/,
    message: 'Enter the 12-digit Aadhaar number.',
    placeholder: '2345 6789 0123',
    maxLength: 14,
    numeric: true,
    single: true,
  }),
  gst_certificate: docRule({
    numberLabel: 'GSTIN',
    pattern: /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/,
    message: 'Enter a valid 15-character GSTIN, e.g. 08ABCDE1234F1Z5.',
    placeholder: '08ABCDE1234F1Z5',
    maxLength: 15,
    single: true,
  }),
  cancelled_cheque: docRule({
    numberLabel: 'Cheque number',
    pattern: /^\d{6}$/,
    message: 'Enter the 6-digit cheque number.',
    placeholder: '000123',
    maxLength: 6,
    numeric: true,
  }),
  trade_licence: docRule({
    numberLabel: 'Licence number',
    pattern: /^[A-Z0-9/-]{4,50}$/,
    message: 'Use 4–50 letters, digits, / or -.',
    expiresOnRequired: true,
  }),
  agreement: docRule({
    numberLabel: 'Agreement reference',
    numberRequired: false,
    pattern: /^[A-Z0-9/-]{2,50}$/,
    message: 'Use letters, digits, / or -.',
    issuedOnRequired: true,
  }),
  other: docRule({
    numberLabel: 'Document number',
    numberRequired: false,
    pattern: /^[A-Z0-9/-]{2,50}$/,
    message: 'Use letters, digits, / or -.',
    noteRequired: true,
  }),
};

export const normaliseDocumentNumber = (
  type: BrokerDocumentType,
  raw: string
) => {
  const compact = raw.replace(/\s/g, '');
  return type === 'aadhaar' ? compact : compact.toUpperCase();
};
