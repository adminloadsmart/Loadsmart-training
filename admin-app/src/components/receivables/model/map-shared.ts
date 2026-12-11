// Building blocks shared by every hydrate* function: parsing API dates, the shipper and load
// records, and turning one list row into a Ticket.
import { SH } from '@/components/receivables/data/records';
import { nameOf } from '@/components/receivables/model/session';
import type { ArBillingParty, ArRow, ArStage } from '@/types/ar-api';
import type {
  CloseHow,
  Load,
  Party,
  Shipper,
  Ticket,
} from '@/components/receivables/model/types';

const STAGE_ORDER: ArStage[] = [
  'advance_due',
  'advance_paid',
  'pod_image_in',
  'invoice_generated',
  'awaiting_original_pod',
  'pod_in_transit',
  'pod_received_by_payer',
  'invoice_paid_closed',
  'short_excess',
];

const HOW: Record<string, CloseHow> = {
  paid: 'paid',
  paid_with_balance: 'withBalance',
  excess: 'excess',
  short: 'short',
  written_off: 'writeoff',
};

const IST = 330 * 60_000;
/** A `YYYY-MM-DD` or a timestamp as the IST calendar day. */
export const day = (value: string | null | undefined): Date | null => {
  if (!value) return null;
  const text =
    value.length === 10
      ? value
      : new Date(Date.parse(value) + IST).toISOString().slice(0, 10);
  const [y, m, d] = text.split('-').map(Number);
  return new Date(y, m - 1, d);
};
export const time = (value: string | null | undefined) =>
  value && value.length > 10
    ? new Date(Date.parse(value) + IST).toISOString().slice(11, 16)
    : '';

export const title = (value: string) =>
  value.charAt(0).toUpperCase() + value.slice(1);

export const party = (
  value: ArBillingParty | null,
  fallback: string
): Party => ({
  name: value?.name ?? fallback,
  addr: value?.address ?? '',
  gstin: value?.gstin ?? '',
});

export const shipperOf = (id: string, name: string | null): Shipper =>
  (SH[id] ??= {
    id,
    name: name ?? 'Shipper',
    city: '',
    gstin: '',
    addr: '',
    pod: 'image',
    credit: 0,
    adv: 0,
    weekly: false,
    paidBy: 'shipper',
    sbi: '',
    acc: { name: 'Shipper accounts', phone: '', email: '' },
    sales: { name: '', phone: '', email: '' },
  });

export const emptyLoad = (row: ArRow): Load => ({
  id: row.loadCode,
  uuid: row.loadId,
  tickets: {},
  advReceived: row.advanceReceived,
  documents: [],
  lr: row.lrNumber ?? '—',
  sh: row.tenantId,
  from: row.route.from ?? '—',
  to: row.route.to ?? '—',
  truck: row.vehicleNumber ?? '—',
  driver: '',
  drPhone: '',
  loaded: day(row.loadedAt) ?? day(row.createdAt)!,
  delivered: day(row.deliveredAt),
  podOn: day(row.deliveredAt),
  remark: '',
  transport: row.freight,
  charges: row.approvedCharges
    ? [{ h: 'Approved charges', a: row.approvedCharges }]
    : [],
  shInv: row.shipperInvoiceNumber ? [row.shipperInvoiceNumber] : [],
  adv: 0,
  paidBy: row.shipper.balancePayer,
  consignee: { name: '', addr: '', gstin: '' },
  conContact: null,
  billTo: party(null, row.shipper.name ?? ''),
  shipTo: party(null, row.shipper.name ?? ''),
  pod: null,
});

// The original POD's place, as far as a list row tells.
export const podOfStage = (row: ArRow): Load['pod'] => {
  if (!row.shipper.needsOriginalPod) return null;
  if (row.stage === 'pod_in_transit') return { status: 'transit' };
  if (row.stage === 'pod_received_by_payer') return { status: 'shipper' };
  return { status: 'broker' };
};

export function ticketOf(row: ArRow, load: Load): Ticket {
  const kind = row.kind === 'advance' ? 'A' : 'B';
  const stage = STAGE_ORDER.indexOf(row.stage) + 1;
  const sent = row.stage !== 'pod_image_in' && !!row.invoiceNumber;
  const lastDay = day(row.lastPayment?.paidOn);
  return {
    id: row.id,
    number: row.ticketNumber,
    lid: load.id,
    kind,
    owner: row.ownerId ? nameOf(row.ownerId) : null,
    ownerId: row.ownerId,
    srv: {
      ...row.money,
      due: day(row.dueOn),
      followUp: day(row.followUpOn),
      overdue: row.overdueDays,
      stage,
      flags: row.flags,
      canAct: row.canAct,
      combinedId: row.combinedInvoiceId,
    },
    full: false,
    invoiceDefault: null,
    reported: null,
    created: { on: day(row.createdAt)!, tm: time(row.createdAt) },
    requested: row.advanceRequestedAt
      ? { on: day(row.advanceRequestedAt)! }
      : null,
    pays: lastDay
      ? [
          {
            id: '',
            amt: row.money.settled,
            on: lastDay,
            mode: '',
            from: '',
            utr: row.lastPayment!.utrReference ?? '',
            chq: null,
            tds: 0,
            ded: [],
            remark: '',
            by: '',
            tm: '',
            payer: 'Shipper',
            withBalance: row.closedHow === 'paid_with_balance',
            combined: null,
            proof: null,
          },
        ]
      : [],
    closed: row.closedHow
      ? {
          on: day(row.closedAt) ?? day(row.createdAt)!,
          tm: time(row.closedAt),
          by: row.closedBy ? nameOf(row.closedBy) : 'System',
          how: HOW[row.closedHow],
          remark: row.closedRemark ?? undefined,
        }
      : null,
    inv: sent
      ? {
          no: row.invoiceNumber!,
          amount: row.money.chargeable,
          includesAdv: 0,
          sentOn: day(row.invoiceSentAt ?? row.createdAt)!,
          tm: time(row.invoiceSentAt),
          to: '',
          cc: '',
          receipt: day(row.invoiceSentAt ?? row.createdAt)!,
          combined: row.combinedInvoiceId,
        }
      : null,
    draft: {
      sheet: false,
      pdf: !sent && row.invoiceNumber ? { no: row.invoiceNumber } : null,
    },
    cancelled: [],
    recv: null,
    fus: [],
    act: [],
    rems: [],
  };
}
