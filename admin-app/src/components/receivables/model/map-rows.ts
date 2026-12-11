// Replaces every ticket and load with the latest list rows.
import { LD, TK } from '@/components/receivables/data/records';
import {
  emptyLoad,
  podOfStage,
  shipperOf,
  ticketOf,
} from '@/components/receivables/model/map-shared';
import type { ArRow } from '@/types/ar-api';

/** Replaces every ticket and load with the list's rows. */
export function hydrateRows(rows: ArRow[]) {
  for (const id of Object.keys(TK)) delete TK[id];
  for (const id of Object.keys(LD)) delete LD[id];
  for (const row of rows) {
    const shipper = shipperOf(row.tenantId, row.shipper.name);
    shipper.pod = row.shipper.needsOriginalPod ? 'original' : 'image';
    shipper.credit = row.shipper.creditDays;
    shipper.paidBy = row.shipper.balancePayer;
    const load = (LD[row.loadCode] ??= emptyLoad(row));
    load.pod ??= podOfStage(row);
    const ticket = ticketOf(row, load);
    load.tickets[ticket.kind] = ticket;
    TK[ticket.id] = ticket;
  }
  // The advance a balance invoice carries is what the advance ticket still shows as owed.
  for (const load of Object.values(LD)) {
    const balance = load.tickets.B;
    if (balance?.inv && balance.srv.flags.includes('includes_advance'))
      balance.inv.includesAdv = load.tickets.A?.srv.outstanding ?? 0;
  }
}
