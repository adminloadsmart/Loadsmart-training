// The invoice tracker: combined invoices, their drafts, and a combined invoice's own page.
import { CMB, SH, TK } from '@/components/receivables/data/records';
import { S } from '@/components/receivables/model/store';
import { nameOf, session } from '@/components/receivables/model/session';
import { day, shipperOf } from '@/components/receivables/model/map-shared';
import { paymentOf } from '@/components/receivables/model/map-payment';
import type {
  ArCombined,
  ArCombinedDetail,
  ArTrackerShipper,
} from '@/types/ar-api';

function combinedOf(combined: ArCombined): void {
  const shipper = SH[combined.tenantId];
  CMB[combined.id] = {
    id: combined.id,
    number: combined.combinedNumber,
    ownerId: combined.ownerId,
    canAct: session.isSA || combined.ownerId === session.userId,
    sh: combined.tenantId,
    tickets: [],
    created: day(combined.createdAt)!,
    by: nameOf(combined.ownerId),
    sheet: false,
    pdfs: {},
    summary: combined.summaryFileKey ?? false,
    sentOn: day(combined.sentAt),
    to: combined.sentTo ?? shipper?.acc.email ?? '',
    cc: '',
    status: combined.status,
  };
}

export function hydrateTracker(list: ArTrackerShipper[]) {
  for (const id of Object.keys(CMB)) delete CMB[id];
  for (const item of list) {
    shipperOf(item.tenantId, item.name);
    for (const combined of item.combinedInvoices) {
      combinedOf(combined);
      CMB[combined.id].tickets = item.invoiceSent
        .concat(item.readyToInvoice)
        .filter((row) => row.combinedInvoiceId === combined.id)
        .map((row) => row.id);
    }
  }
}

/** The combined invoice still on this screen, drawn like a saved one. */
export function hydrateCombinedDraft() {
  const draft = S.cmbDraft;
  if (!draft) return;
  CMB.new = {
    id: 'new',
    number: 'New combined invoice',
    ownerId: session.userId,
    canAct: true,
    sh: draft.sh,
    tickets: draft.tickets,
    created: day(new Date().toISOString())!,
    by: session.userName,
    sheet: S.sheets.includes('new'),
    pdfs: draft.pdfs,
    summary: draft.summary?.name ?? false,
    sentOn: null,
    to: SH[draft.sh]?.acc.email ?? '',
    cc: '',
    status: 'draft',
  };
}

export function hydrateCombined(detail: ArCombinedDetail) {
  combinedOf(detail.combined);
  const combined = CMB[detail.combined.id];
  combined.canAct = detail.canAct;
  combined.tickets = detail.items.map((item) => item.ticketId);
  combined.pdfs = Object.fromEntries(
    detail.items.map((item) => [
      item.ticketId,
      { file: 'Zoho invoice.pdf', no: item.invoice.invoiceNumber },
    ])
  );
  for (const item of detail.items) {
    const ticket = TK[item.ticketId];
    if (!ticket) continue;
    ticket.pays = item.payments.map((payment) =>
      paymentOf(payment, combined.id)
    );
    if (ticket.inv) {
      ticket.inv.amount = Number(item.invoice.amount);
      ticket.inv.no = item.invoice.invoiceNumber;
    }
  }
  const paid = detail.items.every((item) => item.closedHow);
  const partial = detail.items.some((item) => item.payments.length);
  if (combined.status === 'sent' && paid) combined.status = 'paid';
  else if (combined.status === 'sent' && partial)
    combined.status = 'partly paid';
}
