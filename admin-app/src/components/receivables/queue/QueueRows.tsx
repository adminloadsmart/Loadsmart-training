'use client';

import { claim } from '@/components/receivables/model/actions';
import { SH, TK } from '@/components/receivables/data/records';
import {
  balT,
  dueAmt,
  dueDate,
  flags,
  L,
  mine,
  outstanding,
  overdue,
  settled,
  stage,
  stageTag,
  tlabel,
} from '@/components/receivables/model/rules';
import { go, S } from '@/components/receivables/model/store';
import type { Ticket } from '@/components/receivables/model/types';
import {
  add,
  fds,
  INR,
  STAGES,
  sum,
  TODAY,
} from '@/components/receivables/model/util';
import {
  Avatar,
  CLICK_ROW,
  Flags,
  FNT,
  MUT,
  R,
  RED,
  TABLE,
  rightCols,
} from '@/components/receivables/ui';
import { cn } from '@/lib/utils';
import { Button, buttonVariants } from '@/components/receivables/ui-button';
import { Tag } from '@/components/receivables/ui';
import { CommonDataTable } from '@/components/admin/ui/CommonDataTable';

export type Kpi = {
  label: string;
  filter: (ticket: Ticket) => boolean;
  summary: (tickets: Ticket[]) => string;
};

const reminderDue = (ticket: Ticket) =>
  ticket.srv.flags.includes('reminder_today') ||
  ticket.srv.flags.includes('reminder_missed');

export const KPIS: Record<string, Kpi> = {
  od: {
    label: 'Overdue invoices',
    filter: (ticket) => ticket.kind === 'B' && overdue(ticket) > 0,
    summary: (tickets) => INR(sum(tickets.map(outstanding))) + ' to collect',
  },
  ao: {
    label: 'Advances overdue',
    filter: (ticket) => ticket.kind === 'A' && overdue(ticket) > 0,
    summary: (tickets) => INR(sum(tickets.map(outstanding))),
  },
  fu: {
    label: 'Follow-ups due today',
    filter: (ticket) => ticket.srv.flags.includes('follow_up_due'),
    summary: () => 'invoices before due date',
  },
  rm: {
    label: 'Reminders due',
    filter: (ticket) => !ticket.closed && reminderDue(ticket),
    summary: (tickets) => {
      const missed = tickets.filter((ticket) =>
        ticket.srv.flags.includes('reminder_missed')
      ).length;
      return `${tickets.length - missed} today${missed ? `, ${missed} missed` : ''}`;
    },
  },
  ni: {
    label: 'Delivered, not invoiced',
    filter: (ticket) => ticket.kind === 'B' && stage(ticket) === 3,
    summary: () => 'POD image in',
  },
};

export const qMatch = (ticket: Ticket, query: string) => {
  query = query.trim().toLowerCase();
  if (!query) return true;
  const load = L(ticket);
  return [
    ticket.id,
    load.id,
    load.lr,
    SH[load.sh].name,
    load.from,
    load.to,
    load.shInv.join(' '),
    ticket.inv?.no,
    ...ticket.cancelled.map((cancelledInvoice) => cancelledInvoice.no),
    ...ticket.pays.map(
      (payment) => payment.utr + ' ' + (payment.chq ? payment.chq.no : '')
    ),
    load.pod?.awb,
    ticket.owner,
  ]
    .join(' ')
    .toLowerCase()
    .includes(query);
};

export const tabRows = (tab: string) =>
  Object.values(TK).filter((ticket) =>
    tab === 'me'
      ? mine(ticket)
      : tab === 'un'
        ? !ticket.ownerId && !ticket.closed
        : !S.member || ticket.ownerId === S.member
  );

export const filt = (rows: Ticket[]) =>
  rows.filter((ticket) => qMatch(ticket, S.qq));

export function DueCell({ t: ticket }: { t: Ticket }) {
  if (ticket.closed)
    return <span className={MUT}>Closed {fds(ticket.closed.on)}</span>;
  if (ticket.kind === 'B' && !ticket.inv)
    return <span className={MUT}>Not invoiced</span>;
  const due = dueDate(ticket);
  if (!due) return <span className={MUT}>On POD receipt</span>;
  const label =
    +due === +TODAY ? 'Today' : +due === +add(TODAY, 1) ? 'Tomorrow' : fds(due);
  return (
    <span
      className={cn(
        'tabular-nums',
        overdue(ticket) && cn(RED, 'font-semibold')
      )}
    >
      {label}
    </span>
  );
}

export function AmountCell({ ticket }: { ticket: Ticket }) {
  if (ticket.closed) {
    return (
      <>
        <span>{INR(settled(ticket))}</span>
        <div className={cn('text-[13px]', MUT)}>collected</div>
      </>
    );
  }
  const note =
    ticket.kind === 'A'
      ? 'advance'
      : settled(ticket) > 0
        ? `of ${INR(dueAmt(ticket))}`
        : !ticket.inv
          ? 'expected balance'
          : '';
  return (
    <>
      <span className="font-semibold">{INR(outstanding(ticket))}</span>
      {note && <div className={cn('text-[13px]', MUT)}>{note}</div>}
    </>
  );
}

export const S2 = cn('text-[12px]', FNT);

export function TicketRows({ show }: { show: Ticket[] }) {
  return (
    <CommonDataTable
      headers={['Ticket', 'Stage', 'Owner', 'To collect', 'Due', '']}
      columnWidths={['36%', '16%', '12%', '13%', '11%', '12%']}
      className={cn(TABLE, rightCols(4))}
    >
      {show.map((ticket) => {
        const load = L(ticket),
          shipper = SH[load.sh],
          [tone, label] = stageTag(ticket);
        return (
          <tr
            key={ticket.id}
            className={CLICK_ROW}
            onClick={() => go('#t-' + ticket.id)}
          >
            <td>
              <div className="font-semibold">{tlabel(ticket)}</div>
              <div className={S2}>
                {load.lr} · {shipper.name}
                {shipper.pod === 'original' ? ' · Original POD' : ''} ·{' '}
                {load.from} → {load.to}
              </div>
              <Flags list={flags(ticket)} />
            </td>
            <td>
              <Tag tone={tone} label={String(label)} />
            </td>
            <td>
              <span
                className={cn(
                  'inline-flex items-center gap-[6px] whitespace-nowrap text-[12.5px] font-semibold',
                  !ticket.owner
                    ? 'text-[#b45309]'
                    : mine(ticket) && 'text-[#1d4fd8]'
                )}
              >
                {ticket.owner ? (
                  <>
                    <Avatar name={ticket.owner} />
                    {mine(ticket) ? 'You' : ticket.owner.split(' ')[0]}
                  </>
                ) : (
                  'Unclaimed'
                )}
              </span>
            </td>
            <td className={R}>
              <AmountCell ticket={ticket} />
            </td>
            <td>
              <DueCell t={ticket} />
            </td>
            <td className={R} onClick={(event) => event.stopPropagation()}>
              {!ticket.owner && !ticket.closed ? (
                <Button size="xs" onClick={() => claim(ticket)}>
                  Claim
                </Button>
              ) : (
                <a
                  className={buttonVariants({ variant: 'outline', size: 'xs' })}
                  href={'#t-' + ticket.id}
                >
                  {mine(ticket) && !ticket.closed ? 'Open' : 'View'}
                </a>
              )}
            </td>
          </tr>
        );
      })}
    </CommonDataTable>
  );
}

// Advance Paid view: each advance with its balance ticket.
export function AdvanceRows({ show }: { show: Ticket[] }) {
  return (
    <CommonDataTable
      headers={[
        'Load',
        'Advance received',
        'Balance due',
        'Balance paid',
        'Balance ticket',
        '',
      ]}
      columnWidths={['26%', '20%', '13%', '13%', '18%', '10%']}
      className={cn(TABLE, rightCols(3, 4))}
    >
      {show.map((ticket) => {
        const load = L(ticket),
          balanceTicket = balT(load),
          firstPayment = ticket.pays[0];
        const balanceDue = balanceTicket ? dueAmt(balanceTicket) : null;
        const balancePaid = balanceTicket ? settled(balanceTicket) : 0;
        return (
          <tr
            key={ticket.id}
            className={CLICK_ROW}
            onClick={() => go('#t-' + ticket.id)}
          >
            <td>
              <div className="font-semibold">{ticket.lid}</div>
              <div className={S2}>
                {load.lr} · {SH[load.sh].name} · {load.from} → {load.to}
              </div>
            </td>
            <td>
              <span className="font-semibold tabular-nums">
                {INR(sum(ticket.pays.map((payment) => payment.amt)))}
              </span>{' '}
              <span className={S2}>{fds(firstPayment?.on)}</span>
              <div className={cn(S2, 'tabular-nums')}>
                {firstPayment?.withBalance
                  ? 'Paid with balance'
                  : firstPayment?.utr}
              </div>
            </td>
            <td className={R}>
              {balanceDue === null ? '—' : INR(balanceDue)}
              {balanceTicket && !balanceTicket.inv && (
                <div className={S2}>expected</div>
              )}
            </td>
            <td className={R}>
              {balancePaid ? INR(balancePaid) : '—'}
              {balanceTicket && !balanceTicket.closed && balancePaid > 0 && (
                <div className={cn(S2, 'font-semibold !text-[#b45309]')}>
                  {INR(outstanding(balanceTicket))} left
                </div>
              )}
            </td>
            <td>
              {balanceTicket ? (
                <>
                  <Tag
                    tone={balanceTicket.closed ? 'green' : 'blue'}
                    label={String(balanceTicket.closed ? 'Closed' : 'Open')}
                  />
                  <div className={cn(S2, 'mt-[3px]')}>
                    {STAGES[stage(balanceTicket) - 1]}
                  </div>
                </>
              ) : (
                <>
                  <Tag tone="muted" label="No POD yet" />
                  <div className={cn(S2, 'mt-[3px]')}>In transit</div>
                </>
              )}
            </td>
            <td className={R} onClick={(event) => event.stopPropagation()}>
              {balanceTicket && (
                <a
                  className={buttonVariants({ variant: 'outline', size: 'xs' })}
                  href={'#t-' + balanceTicket.id}
                >
                  Balance
                </a>
              )}
            </td>
          </tr>
        );
      })}
    </CommonDataTable>
  );
}
