// What the screens read off a ticket. Amounts, dates, stages and flags are the server's
// (ticket.srv); this only names and combines them.
import { LD, SH } from '@/components/receivables/data/records';
import { session } from './session';
import type { Load, Ticket, Tone } from './types';
import { STAGES, TODAY, days } from './util';

export const L = (ticket: Ticket) => LD[ticket.lid];
export const SHP = (ticket: Ticket) => SH[LD[ticket.lid].sh];
export const advT = (load: Load): Ticket | undefined => load.tickets.A;
export const balT = (load: Load): Ticket | undefined => load.tickets.B;

export const chargeable = (load: Load) =>
  load.transport + load.charges.reduce((total, charge) => total + charge.a, 0);
export const advExpected = (load: Load) =>
  load.tickets.A?.srv.toCollect ??
  Math.round((load.transport * load.adv) / 100);
export const okPays = (ticket: Ticket) =>
  ticket.pays.filter(
    (payment) => !payment.chq || payment.chq.status === 'cleared'
  );
export const advRecv = (load: Load) => load.advReceived;

export const settled = (ticket: Ticket) => ticket.srv.settled;
export const dueAmt = (ticket: Ticket) =>
  ticket.kind === 'A' ? ticket.srv.toCollect : ticket.srv.chargeable;
export const outstanding = (ticket: Ticket) =>
  ticket.kind === 'A'
    ? Math.max(0, ticket.srv.outstanding)
    : ticket.srv.outstanding;

export const isOrig = (ticket: Ticket) => SHP(ticket).pod === 'original';
export const dueDate = (ticket: Ticket) => ticket.srv.due;
export const fuDate = (ticket: Ticket) => ticket.srv.followUp;
export const overdue = (ticket: Ticket) =>
  ticket.closed ? 0 : ticket.srv.overdue;

const flagged = (ticket: Ticket, flag: string) =>
  ticket.srv.flags.includes(flag);
export const collectingWithBal = (ticket: Ticket) =>
  flagged(ticket, 'collecting_with_balance');
export const clearing = (ticket: Ticket) => flagged(ticket, 'cheque_clearing');
export const bounced = (ticket: Ticket) =>
  !ticket.closed && flagged(ticket, 'cheque_bounced');
export const stage = (ticket: Ticket) => ticket.srv.stage;

const STAGE_TONE: Tone[] = [
  'amber',
  'green',
  'blue',
  'blue',
  'amber',
  'teal',
  'blue',
  'green',
  'amber',
];

// The stage pill: its colour and label.
export const stageTag = (ticket: Ticket): [Tone, string] => {
  const stageNumber = stage(ticket);
  let label = STAGES[stageNumber - 1];
  if (stageNumber === 9)
    label = !ticket.closed
      ? 'Short, partly paid'
      : ticket.closed.how === 'excess'
        ? 'Excess'
        : 'Short, written off';
  if (stageNumber === 8) label = 'Paid, closed';
  return [STAGE_TONE[stageNumber - 1], label];
};

// The warning pills shown under a ticket.
export const flags = (ticket: Ticket) => {
  const badges: [Tone, string][] = [];
  const load = L(ticket);
  if (ticket.closed) {
    if (ticket.closed.how === 'withBalance')
      badges.push(['green', 'Paid with balance']);
    return badges;
  }
  if (flagged(ticket, 'reminder_missed'))
    badges.push(['red', 'Reminder missed']);
  else if (flagged(ticket, 'reminder_today'))
    badges.push(['blue', 'Reminder today']);
  if (collectingWithBal(ticket))
    badges.push(['blue', 'Invoice generated, collecting with balance']);
  if (overdue(ticket)) badges.push(['red', `Overdue ${overdue(ticket)} d`]);
  if (flagged(ticket, 'follow_up_due') && !overdue(ticket))
    badges.push(['amber', 'Follow-up due']);
  if (flagged(ticket, 'not_requested')) badges.push(['muted', 'Not requested']);
  if (flagged(ticket, 'includes_advance'))
    badges.push(['blue', 'Includes advance']);
  if (ticket.kind === 'B' && flagged(ticket, 'consignee_contact_missing'))
    badges.push(['amber', 'Consignee contact missing']);
  else if (ticket.kind === 'B' && flagged(ticket, 'consignee_pays'))
    badges.push(['muted', 'Consignee pays']);
  if (clearing(ticket)) badges.push(['amber', 'Cheque clearing']);
  if (bounced(ticket)) badges.push(['red', 'Cheque bounced']);
  if (ticket.srv.combinedId) badges.push(['muted', 'Combined invoice']);
  if (flagged(ticket, 'pod_late_from_broker'))
    badges.push([
      'red',
      load.delivered
        ? `POD late from broker, ${days(load.delivered, TODAY)} d`
        : 'POD late from broker',
    ]);
  if (flagged(ticket, 'courier_past_expected'))
    badges.push(['red', 'Courier past expected date']);
  if (flagged(ticket, 'unclaimed_2_days'))
    badges.push(['amber', `Unclaimed ${days(ticket.created.on, TODAY)} d`]);
  return badges;
};

// Who to call about the money: the consignee when it pays and has a contact, else the shipper.
export const chase = (ticket: Ticket) => {
  const load = L(ticket),
    shipper = SHP(ticket);
  if (ticket.kind === 'B' && load.paidBy === 'consignee' && load.conContact)
    return { ...load.conContact, role: 'Consignee' };
  return { ...shipper.acc, role: 'Shipper accounts' };
};

export const tlabel = (ticket: Ticket) =>
  `${ticket.lid} · ${ticket.kind === 'A' ? 'Advance' : 'Balance'}`;

export const mine = (ticket: Ticket) => ticket.ownerId === session.userId;
/** The owner, or Super Admin, on an open ticket. */
export const canAct = (ticket: Ticket) => ticket.srv.canAct && !ticket.closed;
