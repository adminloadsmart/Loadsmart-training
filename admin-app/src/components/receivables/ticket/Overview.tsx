'use client';

import {
  ReissueDrawer,
  WriteOffDrawer,
} from '@/components/receivables/drawers/CloseDrawers';
import { PaymentDrawer } from '@/components/receivables/drawers/payment/balance/PaymentDrawer';
import { SH } from '@/components/receivables/data/records';
import {
  advT,
  canAct,
  chargeable,
  dueDate,
  fuDate,
  isOrig,
  L,
  okPays,
  outstanding,
  overdue,
  settled,
} from '@/components/receivables/model/rules';
import { open } from '@/components/receivables/model/store';
import type { Ticket } from '@/components/receivables/model/types';
import { days, fd, fds, INR, sum } from '@/components/receivables/model/util';
import {
  COL,
  HSTACK,
  Kv,
  LNK,
  MLine,
  Note,
  ROW,
  SM,
  SUBMUT,
} from '@/components/receivables/ui';
import { cn } from '@/lib/utils';
import { Button, buttonVariants } from '@/components/receivables/ui-button';
import { Tag } from '@/components/receivables/ui';
import { CommonSectionCard } from '@/components/admin/ui/CommonSectionCard';
import { CommonCopyButton } from '@/components/admin/ui/CommonCopyButton';
import {
  DocsCard,
  MoneyCard,
} from '@/components/receivables/ticket/SummaryCards';
import {
  ChaseCard,
  LoadCard,
} from '@/components/receivables/ticket/ContactCards';
import { PayTable } from '@/components/receivables/ticket/PaymentsTable';
import { AdvanceOverview } from '@/components/receivables/ticket/AdvanceOverview';
import { InvoiceSteps } from '@/components/receivables/ticket/InvoiceSteps';
import { PodCard } from '@/components/receivables/ticket/PodCards';

export function InvoiceCard({ ticket }: { ticket: Ticket }) {
  const inv = ticket.inv!,
    shipper = SH[L(ticket).sh],
    due = dueDate(ticket),
    followUp = fuDate(ticket),
    overdueDays = overdue(ticket);
  const canReissue =
    canAct(ticket) &&
    !ticket.pays.some(
      (payment) => !payment.chq || payment.chq.status !== 'bounced'
    );
  return (
    <CommonSectionCard
      title="Invoice"
      action={<Tag tone="green" label="Sent" />}
    >
      <Kv
        rows={[
          [
            'Invoice',
            <>
              {inv.no}
              <CommonCopyButton value={inv.no} label={inv.no} />
            </>,
          ],
          ['Sent', `${fd(inv.sentOn)}, ${inv.tm} to ${inv.to}`],
          !!inv.combined && [
            'Combined',
            <a key="c" className={LNK} href={'#combined-' + inv.combined}>
              {inv.combined}
            </a>,
          ],
          [
            'Balance due',
            <>
              <span className="tabular-nums">{INR(inv.amount)}</span>
              {inv.includesAdv > 0 && (
                <span className={cn(SM, 'text-[#1B4DA8]')}>
                  {' '}
                  includes unpaid advance {INR(inv.includesAdv)}
                </span>
              )}
            </>,
          ],
          ['Receipt date', fd(inv.receipt)],
          [
            'Due date',
            due ? (
              <>
                {fd(due)}{' '}
                <span className={SUBMUT}>
                  · {shipper.credit} days from{' '}
                  {shipper.pod === 'original'
                    ? 'original POD receipt'
                    : 'invoice receipt'}
                </span>
                {overdueDays > 0 && (
                  <Tag tone="red" label={` Overdue ${overdueDays} d`} />
                )}
              </>
            ) : (
              <Tag
                tone="amber"
                label="Set when the shipper receives the original POD"
              />
            ),
          ],
          ['Follow-up', followUp ? fd(followUp) : '—'],
          [
            'Shipper status',
            ticket.closed ? (
              <Tag tone="green" label="Paid" />
            ) : ticket.recv ? (
              <>
                <Tag tone="green" label="Invoice received" />{' '}
                <span className={SUBMUT}>
                  {ticket.recv.how}, {fds(ticket.recv.on)}
                </span>
              </>
            ) : (
              <Tag tone="muted" label="Not confirmed yet" />
            ),
          ],
          ticket.cancelled.length > 0 && [
            'Replaces',
            ticket.cancelled.map((cancelledInvoice) => (
              <div key={cancelledInvoice.no}>
                {cancelledInvoice.no}{' '}
                <span className={SUBMUT}>
                  (cancelled {fds(cancelledInvoice.on)}:{' '}
                  {cancelledInvoice.reason})
                </span>
              </div>
            )),
          ],
        ]}
      />
      {canReissue && !ticket.closed && (
        <div className="mt-[16px]">
          <Button
            variant="outline"
            size="xs"
            onClick={open(<ReissueDrawer t={ticket} />)}
          >
            Cancel and reissue invoice
          </Button>
        </div>
      )}
    </CommonSectionCard>
  );
}

export function PaymentsCard({ ticket }: { ticket: Ticket }) {
  const outstandingAmount = outstanding(ticket),
    isPartlyPaid = settled(ticket) > 0 && outstandingAmount > 0,
    lastRemarked = ticket.pays.filter((payment) => payment.remark).slice(-1)[0];
  return (
    <CommonSectionCard
      title="Payments"
      action={
        isPartlyPaid && (
          <Tag tone="amber" label={`${INR(outstandingAmount)} to collect`} />
        )
      }
    >
      <PayTable pays={ticket.pays} t={ticket} />
      {lastRemarked && (
        <Note className="mt-[14px]">
          <b className="font-semibold">Remark</b> · {lastRemarked.remark}
        </Note>
      )}
      {canAct(ticket) && (
        <div className={cn(HSTACK, 'mt-[16px]')}>
          <Button size="sm" onClick={open(<PaymentDrawer t={ticket} />)}>
            {ticket.pays.length ? 'Record another payment' : 'Record payment'}
          </Button>
          {isPartlyPaid && (
            <Button
              variant="destructive-outline"
              size="sm"
              onClick={open(<WriteOffDrawer t={ticket} />)}
            >
              Close and write off {INR(outstandingAmount)}
            </Button>
          )}
          {ticket.inv?.combined && !ticket.pays.length && (
            <a
              className={buttonVariants({ variant: 'outline', size: 'xs' })}
              href={'#combined-' + ticket.inv.combined}
            >
              Record for the whole combined invoice
            </a>
          )}
        </div>
      )}
    </CommonSectionCard>
  );
}

export function ClosedOverview({ ticket }: { ticket: Ticket }) {
  const load = L(ticket),
    advanceTicket = advT(load),
    chargeableAmount = chargeable(load),
    advancePayments = advanceTicket ? advanceTicket.pays : [],
    balancePayments = okPays(ticket),
    closure = ticket.closed!;
  const tds = sum(balancePayments.map((payment) => payment.tds || 0)),
    deductions = sum(
      balancePayments.map((payment) =>
        sum(payment.ded.map((deduction) => deduction.a))
      )
    ),
    collected =
      sum(advancePayments.map((payment) => payment.amt)) +
      sum(balancePayments.map((payment) => payment.amt)),
    difference = collected + tds + deductions - chargeableAmount;
  const paidOn = balancePayments.length
    ? balancePayments[balancePayments.length - 1].on
    : closure.on;
  const due = dueDate(ticket);
  const daysLate = due ? days(due, paidOn) : 0;
  const timeline = [
    ['Loaded', fd(load.loaded), ''],
    advanceTicket &&
      advancePayments[0] && [
        'Advance received',
        fd(advancePayments[0].on),
        advancePayments[0].withBalance
          ? 'with the balance'
          : `${days(load.loaded, advancePayments[0].on)} d after loading`,
      ],
    ['Delivered', fd(load.delivered), load.remark],
    ['POD image', fd(load.podOn), ''],
    ticket.inv &&
      load.podOn && [
        'Invoice sent',
        fd(ticket.inv.sentOn),
        `${days(load.podOn, ticket.inv.sentOn)} d after POD`,
      ],
    load.pod?.recvOn && ['Original POD with shipper', fd(load.pod.recvOn), ''],
    due && ['Due', fd(due), `${SH[load.sh].credit} credit days`],
    [
      'Paid',
      fd(paidOn),
      due
        ? daysLate > 0
          ? `${daysLate} d after due`
          : daysLate < 0
            ? `${-daysLate} d before due`
            : 'On the due date'
        : '',
    ],
    [
      'Follow-ups',
      String(ticket.fus.length),
      ticket.fus.length
        ? `${ticket.fus.filter((followUp) => followUp.m === 'Call').length} calls, ${ticket.fus.filter((followUp) => followUp.m !== 'Call').length} other`
        : '',
    ],
  ].filter(Boolean) as string[][];
  return (
    <>
      <CommonSectionCard title="Settlement">
        <div className="grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-[28px]">
          <div>
            <div className={cn(SUBMUT, 'mb-[4px]')}>Charged</div>
            <MLine a="Transportation" b={INR(load.transport)} />
            {load.charges.map((charge) => (
              <MLine key={charge.h} a={charge.h} b={INR(charge.a)} />
            ))}
            <MLine a="Amount chargeable" b={INR(chargeableAmount)} tot />
          </div>
          <div>
            <div className={cn(SUBMUT, 'mb-[4px]')}>Collected</div>
            {load.adv > 0 && (
              <MLine
                a={`Advance${advancePayments[0]?.withBalance ? ' (with balance)' : ''}`}
                b={INR(sum(advancePayments.map((payment) => payment.amt)))}
              />
            )}
            <MLine
              a="Balance payments"
              b={INR(sum(balancePayments.map((payment) => payment.amt)))}
            />
            <MLine a="TDS held" b={INR(tds)} />
            {deductions > 0 && <MLine a="Deductions" b={INR(deductions)} />}
            <MLine
              a="Total settled"
              b={INR(collected + tds + deductions)}
              tot
            />
          </div>
        </div>
        <div className="mt-[16px]">
          {closure.how === 'paid' ? (
            <Tag tone="green" label="Fully settled, no difference" />
          ) : closure.how === 'excess' ? (
            <Tag tone="amber" label={`Excess ${INR(difference)}`} />
          ) : (
            <Tag tone="amber" label={`Short ${INR(-difference)} written off`} />
          )}
          {closure.remark && (
            <Note className="mt-[12px]">{closure.remark}</Note>
          )}
        </div>
      </CommonSectionCard>
      <CommonSectionCard title="Payments received">
        <PayTable pays={[...advancePayments, ...ticket.pays]} t={null} />
      </CommonSectionCard>
      <CommonSectionCard title="Timeline">
        <div className="grid grid-cols-[repeat(auto-fit,minmax(160px,1fr))] gap-[20px]">
          {timeline.map(([label, value, note]) => (
            <div key={label}>
              <div className={SUBMUT}>{label}</div>
              <div className="mt-[4px] font-semibold tabular-nums">{value}</div>
              <div
                className={cn(
                  SM,
                  'mt-[2px]',
                  /after due/.test(note) ? 'text-[#8A4B06]' : 'text-[#5B6472]'
                )}
              >
                {note}
              </div>
            </div>
          ))}
        </div>
      </CommonSectionCard>
      {ticket.inv && <InvoiceCard ticket={ticket} />}
    </>
  );
}

export function Overview({ t: ticket }: { t: Ticket }) {
  return (
    <div className={ROW}>
      <div className={COL}>
        {ticket.kind === 'A' ? (
          <AdvanceOverview t={ticket} />
        ) : ticket.closed ? (
          <ClosedOverview ticket={ticket} />
        ) : !ticket.inv ? (
          <InvoiceSteps t={ticket} />
        ) : (
          <>
            {isOrig(ticket) && <PodCard t={ticket} />}
            <InvoiceCard ticket={ticket} />
            <PaymentsCard ticket={ticket} />
          </>
        )}
      </div>
      <div className={COL}>
        <MoneyCard t={ticket} />
        <DocsCard t={ticket} />
        <ChaseCard t={ticket} />
        <LoadCard t={ticket} />
      </div>
    </div>
  );
}
