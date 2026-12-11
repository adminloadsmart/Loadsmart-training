// Small checks the forms make before asking the server, and the statement download.
import { CMB, TK } from '@/components/receivables/data/records';
import { L, dueDate, outstanding, settled, stage } from './rules';
import type { Shipper, Ticket } from './types';
import { STAGES, TODAY, fd } from './util';

export const INVOICE_NO_HINT =
  'Letters, digits, / or - only (4 to 20 characters)';

/** The server also refuses a number already used on another load. */
export function invNoErr(invoiceNo: string) {
  if (!invoiceNo) return 'Enter the invoice number printed on the PDF';
  return /^[A-Z0-9/-]{4,20}$/.test(invoiceNo) ? '' : INVOICE_NO_HINT;
}

export const draftCmbOf = (ticket: Ticket) =>
  Object.values(CMB).find(
    (combined) =>
      combined.status === 'draft' && combined.tickets.includes(ticket.id)
  );

/* ---------- downloads ---------- */
type Row = (string | number)[];

export function downloadCsv(name: string, rows: Row[]) {
  const text = rows
    .map((row) =>
      row.map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(',')
    )
    .join('\n');
  const url = URL.createObjectURL(
    new Blob([text], { type: 'text/csv;charset=utf-8' })
  );
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function statement(shipper: Shipper): Row[] {
  const rows: Row[] = [
    ['Statement of account', shipper.name, shipper.gstin, 'as of ' + fd(TODAY)],
    [],
    [
      'Load',
      'LR',
      'Invoice',
      'Due date',
      'Amount',
      'Settled',
      'Outstanding',
      'Status',
    ],
  ];
  Object.values(TK)
    .filter(
      (ticket) =>
        ticket.kind === 'B' && ticket.inv && L(ticket).sh === shipper.id
    )
    .forEach((ticket) =>
      rows.push([
        ticket.lid,
        L(ticket).lr,
        ticket.inv!.no,
        fd(dueDate(ticket)),
        ticket.inv!.amount,
        settled(ticket),
        ticket.closed ? 0 : outstanding(ticket),
        STAGES[stage(ticket) - 1],
      ])
    );
  return rows;
}
