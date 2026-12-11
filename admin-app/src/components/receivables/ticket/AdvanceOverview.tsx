'use client';

import { AdvanceDrawer } from '@/components/receivables/drawers/payment/AdvanceDrawer';
import { FollowUpDrawer } from '@/components/receivables/drawers/FollowUpDrawer';
import {
  advExpected,
  balT,
  canAct,
  collectingWithBal,
  dueDate,
  L,
  overdue,
} from '@/components/receivables/model/rules';
import { open } from '@/components/receivables/model/store';
import type { Ticket } from '@/components/receivables/model/types';
import { fd, fds, INR, sum } from '@/components/receivables/model/util';
import {
  BIG,
  HSTACK,
  LNK,
  MUT,
  Note,
  RED,
  SM,
  SUBMUT,
} from '@/components/receivables/ui';
import { cn } from '@/lib/utils';
import { Button, buttonVariants } from '@/components/receivables/ui-button';
import { Tag } from '@/components/receivables/ui';
import { CommonSectionCard } from '@/components/admin/ui/CommonSectionCard';
import { PayTable } from '@/components/receivables/ticket/PaymentsTable';

/* ---------- overview, by stage ---------- */
export function AdvanceOverview({ t: ticket }: { t: Ticket }) {
  const load = L(ticket),
    advExpectedAmount = advExpected(load),
    daysOverdue = overdue(ticket),
    balanceTicket = balT(load);
  if (ticket.closed) {
    const payments = ticket.pays,
      received = sum(payments.map((payment) => payment.amt));
    return (
      <CommonSectionCard title="Advance received">
        <PayTable pays={payments} t={ticket} />
        {received < advExpectedAmount && !payments[0].withBalance && (
          <Note kind="warn" className="mt-[14px]">
            Short by {INR(advExpectedAmount - received)}. The rest is added to
            the balance invoice automatically.
          </Note>
        )}
        {payments[0].withBalance && balanceTicket && (
          <Note className="mt-[14px]">
            Collected with the balance payment on {fd(payments[0].on)}. UTR
            carried over from{' '}
            <a className={LNK} href={'#t-' + balanceTicket.id}>
              {balanceTicket.id}
            </a>
            .
          </Note>
        )}
      </CommonSectionCard>
    );
  }
  return (
    <CommonSectionCard title="Advance">
      <div className={cn(HSTACK, 'mb-[16px] gap-[40px]')}>
        <div>
          <div className={SUBMUT}>Advance to collect</div>
          <div className={BIG}>{INR(advExpectedAmount)}</div>
          <div className={SUBMUT}>
            {load.adv}% of {INR(load.transport)}
          </div>
        </div>
        <div>
          <div className={SUBMUT}>Due</div>
          <div
            className={cn(
              'mt-[6px] font-poppins text-[20px] font-semibold tabular-nums',
              daysOverdue && RED
            )}
          >
            {fd(dueDate(ticket))}
          </div>
          <div className={cn(SM, daysOverdue ? RED : MUT)}>
            {daysOverdue ? `Overdue ${daysOverdue} d` : 'Loaded + 1 day'}
          </div>
        </div>
        <div>
          <div className={SUBMUT}>Request</div>
          <div className="mt-[8px]">
            {ticket.requested ? (
              <Tag tone="green" label={`Logged ${fds(ticket.requested.on)}`} />
            ) : (
              <Tag tone="muted" label="Not requested yet" />
            )}
          </div>
        </div>
      </div>
      {collectingWithBal(ticket) && balanceTicket?.inv ? (
        <>
          <Note>
            Invoice {balanceTicket.inv.no} includes this advance (
            {INR(balanceTicket.inv.includesAdv)}). This ticket moves to Advance
            paid when the balance payment is recorded on{' '}
            <a className={LNK} href={'#t-' + balanceTicket.id}>
              {balanceTicket.id}
            </a>
            .
          </Note>
          <div className="mt-[14px]">
            <span
              className={buttonVariants({ variant: 'outline', size: 'sm' })}
            >
              Recorded with the balance payment
            </span>
          </div>
        </>
      ) : (
        canAct(ticket) && (
          <div className={HSTACK}>
            <Button
              variant="outline"
              size="sm"
              onClick={open(<FollowUpDrawer t={ticket} preset="adv" />)}
            >
              Log advance request
            </Button>
            <Button size="sm" onClick={open(<AdvanceDrawer t={ticket} />)}>
              Record advance
            </Button>
          </div>
        )
      )}
    </CommonSectionCard>
  );
}
