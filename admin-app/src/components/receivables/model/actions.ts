'use client';

// One-click changes: each goes to the server and the screen redraws with its answer.
import { CMB, TK } from '@/components/receivables/data/records';
import { run, send } from '@/components/receivables/model/api';
import { downloadCsv, statement } from '@/components/receivables/model/ops';
import { tlabel } from '@/components/receivables/model/rules';
import { commit, go, S, toast } from '@/components/receivables/model/store';
import type {
  Combined,
  Shipper,
  Ticket,
} from '@/components/receivables/model/types';
import { arApi } from '@/store/api/arApi';

const api = arApi.endpoints;

export const claim = (ticket: Ticket) =>
  run(
    () => send(api.claimArTicket.initiate({ ticketId: ticket.id })),
    `${tlabel(ticket)} is yours`
  );

export const release = (ticket: Ticket) =>
  run(
    () => send(api.releaseArTicket.initiate({ ticketId: ticket.id })),
    'Released'
  );

export const downloadSheet = (ticket: Ticket) =>
  run(
    () =>
      send(
        api.downloadArSheet.initiate({
          fileName: `Invoice sheet ${ticket.lid}.xlsx`,
          ticketIds: [ticket.id],
        })
      ),
    'Invoice sheet downloaded',
    () => S.sheets.push(ticket.id)
  );

/* ---------- combined invoices ---------- */
export function createCombined(shipperId: string, ticketIds: string[]) {
  if (ticketIds.length < 2)
    return toast('Pick at least two loads for a combined invoice');
  S.cmbDraft = { sh: shipperId, tickets: ticketIds, pdfs: {}, summary: null };
  S.trSel = [];
  go('#combined-new');
}

export const downloadCombined = (combined: Combined) =>
  run(
    () =>
      send(
        api.downloadArSheet.initiate(
          combined.id === 'new'
            ? {
                fileName: 'Combined invoice sheet.xlsx',
                ticketIds: combined.tickets,
              }
            : {
                fileName: `Combined invoice ${combined.number}.xlsx`,
                combinedId: combined.id,
              }
        )
      ),
    'Combined invoice sheet downloaded',
    () => S.sheets.push(combined.id)
  );

export function removeFromCombined(combined: Combined, ticketId: string) {
  if (combined.id === 'new' && S.cmbDraft) {
    S.cmbDraft.tickets = S.cmbDraft.tickets.filter((id) => id !== ticketId);
    delete S.cmbDraft.pdfs[ticketId];
    commit();
    return;
  }
  return run(
    () =>
      send(
        api.removeFromArCombined.initiate({
          combinedId: combined.id,
          ticketId,
        })
      ),
    'Load removed'
  );
}

export function cancelCombined(combined: Combined) {
  const leave = () => {
    delete CMB[combined.id];
    go('#tracker');
  };
  if (combined.id === 'new') {
    S.cmbDraft = null;
    leave();
    return;
  }
  return run(
    () => send(api.cancelArCombined.initiate({ combinedId: combined.id })),
    'Draft combined invoice cancelled',
    leave
  );
}

// Saves a combined invoice that was still on screen (its loads, PDFs and summary), then sends it.
export function sendCombined(combined: Combined) {
  return run(async () => {
    let combinedId = combined.id;
    const draft = S.cmbDraft;
    if (combined.id === 'new' && draft) {
      const created = await send<{ id: string }>(
        api.createArCombined.initiate({
          invoices: draft.tickets.map((ticketId) => ({
            ticketId,
            invoiceNumber: draft.pdfs[ticketId].no,
            pdfFileKey: draft.pdfs[ticketId].key,
          })),
        })
      );
      combinedId = created.id;
      S.cmbDraft = null;
      go('#combined-' + combinedId);
      if (draft.summary)
        await send(
          api.attachArCombinedSummary.initiate({
            combinedId,
            fileKey: draft.summary.key,
          })
        );
    }
    await send(api.sendArCombined.initiate({ combinedId }));
  }, `Combined invoice sent, ${combined.tickets.length} invoices`);
}

/* ---------- reminders and shippers ---------- */
export const reminderDone = (ticket: Ticket, reminderId: string) =>
  run(
    () =>
      send(
        api.completeArReminder.initiate({ ticketId: ticket.id, reminderId })
      ),
    'Reminder marked done'
  );

export const reminderRemove = (ticket: Ticket, reminderId: string) =>
  run(() =>
    send(api.deleteArReminder.initiate({ ticketId: ticket.id, reminderId }))
  );

export function downloadStatement(shipper: Shipper) {
  downloadCsv(`Statement ${shipper.name}.csv`, statement(shipper));
  toast('Statement downloaded');
}

export const ticketById = (id: string) => TK[id];
