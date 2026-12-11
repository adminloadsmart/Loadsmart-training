import {
  TIMELINE_DOT_CLASSES,
  TIMELINE_LABEL_CLASSES,
} from '@/data/all-loads-detail';
import { formatShortDate } from '@/lib/date';
import type { PipTone } from '@/types/common';
import type { TimelineState, TimelineStep } from '@/types/components/all-loads';
import type {
  PaymentRequest,
  PaymentStatus,
  PaymentType,
  PayablesTab,
} from '@/types/components/payables';
import type { LsPartner, LsPartnerPayment } from '@/types/payables-api';

export const PAYABLES_PAGE = {
  nav: 'Payables',
  title: 'Carrier payments',
  crumb:
    'Follow advance, charge and balance requests, or record original POD delivery',
  searchPlaceholder: 'Search load, request, broker or status',
  emptyTitle: 'No requests here',
  emptyDescription: 'Try another tab or a different search.',
  loading: 'Loading carrier payments',
  loadError: "Couldn't load carrier payments",
  chargesTitle: 'Charges are not on the payments API yet',
  progress: 'Payment progress',
  carrier: 'Carrier and payment',
} as const;

export const PAYABLES_TABS = [
  { id: 'advance', label: 'Advance requested' },
  { id: 'charge', label: 'Charges' },
  { id: 'balance', label: 'Balance requests' },
  { id: 'pod', label: 'Original POD' },
  { id: 'approved', label: 'Approved for payment' },
  { id: 'paid', label: 'Paid' },
  { id: 'all', label: 'All payments' },
] as const satisfies ReadonlyArray<{ id: PayablesTab; label: string }>;

export const PAYABLES_TABLE_HEADERS = [
  'Request',
  'Load / Shipper',
  'Type',
  'Raised by',
  'Amount',
  'Status',
  'Action',
];

export const PAYMENT_TYPE_LABELS: Record<PaymentType, string> = {
  advance: 'Advance',
  balance: 'Balance',
};

// Soft status pill from the Payables design: tinted fill, no ring.
const PILL_CLASSES = 'rounded-md px-2 py-1 text-[12.5px] font-semibold ring-0';

export const STATUS_PILL_CLASSES: Partial<Record<PipTone, string>> = {
  amber: `${PILL_CLASSES} bg-[#FEF3E2] text-[#B45309]`,
  green: `${PILL_CLASSES} bg-[#E6F6EE] text-[#0F7B55]`,
  red: `${PILL_CLASSES} bg-[#FDECEC] text-[#C0262D]`,
  blue: `${PILL_CLASSES} bg-[#EAF1FE] text-[#1D4ED8]`,
  muted: `${PILL_CLASSES} bg-muted text-muted-foreground`,
};

export const PAYMENT_STATUS: Record<
  PaymentStatus,
  { label: string; tone: PipTone }
> = {
  raised: { label: 'Pending approval', tone: 'amber' },
  on_hold: { label: 'On hold', tone: 'amber' },
  rejected: { label: 'Rejected', tone: 'red' },
  approved: { label: 'Approved', tone: 'green' },
  paid: { label: 'Paid', tone: 'green' },
};

/** Every status, so GET /partner-payments returns the full list. */
export const ALL_PAYMENT_STATUSES = Object.keys(
  PAYMENT_STATUS
) as PaymentStatus[];

/** Charges aren't partner payments on the backend, so that tab stays empty. */
export function matchesPayablesTab(row: PaymentRequest, tab: PayablesTab) {
  if (tab === 'all') return true;
  if (tab === 'approved' || tab === 'paid') return row.status === tab;
  return row.type === tab;
}

// Payment progress dots and labels in the Figma green and amber shades.
export const PROGRESS_DOT_CLASSES = {
  ...TIMELINE_DOT_CLASSES,
  done: 'bg-[#12A06E]',
  current: 'bg-[#E8930C]',
};
export const PROGRESS_LABEL_CLASSES = {
  ...TIMELINE_LABEL_CLASSES,
  current: 'text-foreground',
};

const step = (
  label: string,
  detail: string,
  state: TimelineState
): TimelineStep => ({ id: label, label, detail, state });

/** Raised → Super Admin decides → Payables records the UTR. */
export function paymentProgress(row: PaymentRequest): TimelineStep[] {
  const { status, reason } = row;
  const approved = status === 'approved' || status === 'paid';
  const adminDetail: Record<PaymentStatus, [string, TimelineState]> = {
    raised: ['Pending review', 'current'],
    on_hold: [`On hold${reason ? ` · ${reason}` : ''}`, 'current'],
    rejected: [`Rejected${reason ? ` · ${reason}` : ''}`, 'overdue'],
    approved: ['Approved', 'done'],
    paid: ['Approved', 'done'],
  };
  return [
    step('Request raised', `${row.raisedBy} · ${row.raisedOn}`, 'done'),
    step('Super Admin approval', ...adminDetail[status]),
    status === 'paid'
      ? step('Payment recorded', `UTR ${row.utr}`, 'done')
      : step(
          'Payment recorded',
          'Payables records proof after disbursement',
          approved ? 'current' : 'upcoming'
        ),
  ];
}

/** "17 Nov" from an ISO timestamp, or "—". */
export const shortDate = (iso: string | null | undefined) =>
  iso ? formatShortDate(iso.slice(0, 10)) : '—';

export const bankOf = (partner: LsPartner | null | undefined) =>
  partner?.bankAccountNumber
    ? `${partner.bankIfsc ?? 'Bank'} ${partner.bankAccountNumber}`
    : '—';

/** A partner payment from the API → a row on the Payables screens. */
export function paymentFrom(
  payment: LsPartnerPayment,
  load: { code: string; partner: LsPartner | null } | undefined
): PaymentRequest {
  return {
    id: `PAY-${payment.id.slice(0, 6).toUpperCase()}`,
    paymentId: payment.id,
    loadId: payment.loadId,
    loadNo: load?.code ?? '—',
    raisedOn: shortDate(payment.raisedAt ?? payment.createdAt),
    type: payment.paymentType,
    raisedBy: payment.paymentType === 'advance' ? 'Tracking' : 'Payables',
    status: payment.status,
    gross: Number(payment.grossAmount),
    tds: Number(payment.tdsAmount),
    deductions: Number(payment.deductionAmount),
    net: Number(payment.netAmount),
    lines: payment.lines ?? [],
    reason: payment.decisionReason,
    carrier: {
      broker: load?.partner?.name ?? '—',
      bank: bankOf(load?.partner),
    },
    utr: payment.utrReference ?? undefined,
    paidOn: payment.paidAt ? shortDate(payment.paidAt) : undefined,
    proofFileKey: payment.proofFileKey ?? undefined,
  };
}

// Shared classes of the Payables and Receivables tables, cards and drawers.
export const PAYABLES_CELL_CLASSES = 'px-4 py-4 align-middle';
export const PAYABLES_SUBTEXT_CLASSES =
  'mt-0.5 text-[11.5px] text-muted-foreground';
/** Whole row is the click target, like the All Loads table. */
export const PAYABLES_ROW_CLASSES =
  'cursor-pointer border-t border-border transition-colors hover:bg-muted/40 focus-visible:bg-muted/40 focus-visible:outline-none';
// Muted column names, as in the Payables design.
export const PAYABLES_TABLE_CLASSES =
  'rounded-none border-0 shadow-none [&_th]:font-bold [&_th]:text-muted-foreground';
export const FIELD_LABEL_CLASSES = 'text-[13px] font-semibold text-foreground';
// Section and sticky-footer classes shared by the payment drawers.
export const PAYMENT_SECTION_CLASSES = 'border-t border-border px-5 py-5';
export const PAYMENT_FOOTER_CLASSES =
  'sticky bottom-0 mt-auto flex justify-end gap-2 border-t border-border bg-card px-5 py-4';
/** Small uppercase label over a tile or section. */
export const TILE_LABEL_CLASSES =
  'text-[11.5px] font-bold uppercase tracking-[0.06em] text-muted-foreground';

/** Why a payment exists, when the request carries no reason. */
export const PAYMENT_RAISED_BY = {
  advance: 'Advance raised by Tracking once the loading papers were approved',
  balance: 'Balance raised by Payables on the original POD',
};
