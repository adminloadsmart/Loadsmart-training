import { TK } from '@/components/receivables/data/records';
import { outstanding } from '@/components/receivables/model/rules';
import type { Combined } from '@/components/receivables/model/types';

/* ---------- combined invoice payment ---------- */
export const openOf = (combined: Combined) =>
  combined.tickets
    .map((ticketId) => TK[ticketId])
    .filter((ticket) => !ticket.closed && outstanding(ticket) > 0)
    .sort((left, right) => +left.inv!.sentOn - +right.inv!.sentOn);
