'use client';

import {
  ChequeDrawer,
  PaymentDetailDrawer,
} from '@/components/receivables/drawers/payment/PaymentDetailDrawers';
import { PaymentEditDrawer } from '@/components/receivables/drawers/payment/PaymentEditDrawer';
import { TK } from '@/components/receivables/data/records';
import { canAct } from '@/components/receivables/model/rules';
import { open } from '@/components/receivables/model/store';
import type {
  Payment,
  Ticket,
  Tone,
} from '@/components/receivables/model/types';
import { fds, INR } from '@/components/receivables/model/util';
import {
  Chip,
  HSTACK,
  LINK_BTN,
  MUT,
  R,
  RED,
  SM,
  SUBMUT,
  TABLE_CARD,
  rightCols,
} from '@/components/receivables/ui';
import { cn } from '@/lib/utils';
import { Button } from '@/components/receivables/ui-button';
import { Tag } from '@/components/receivables/ui';
import { CommonDataTable } from '@/components/admin/ui/CommonDataTable';
import { CommonCopyButton } from '@/components/admin/ui/CommonCopyButton';

/* ---------- payments table ---------- */
export const owner = (payment: Payment) =>
  Object.values(TK).find((ticket) => ticket.pays.includes(payment))!;

export function PayTable({
  pays,
  t: ticket,
}: {
  pays: Payment[];
  t: Ticket | null;
}) {
  if (!pays.length) return <div className={MUT}>No payments yet.</div>;
  return (
    <CommonDataTable
      headers={['Date', 'Mode', 'Reference', 'Amount', 'Status']}
      columnWidths={['11%', '21%', '36%', '15%', '17%']}
      className={cn(TABLE_CARD, rightCols(4))}
    >
      {pays.map((payment) => {
        const owningTicket = ticket || owner(payment);
        const cheque = payment.chq;
        const [tone, label]: [Tone, string] = payment.withBalance
          ? ['green', 'Paid with balance']
          : !cheque
            ? ['green', 'Received']
            : cheque.status === 'clearing'
              ? ['amber', 'Clearing']
              : cheque.status === 'bounced'
                ? ['red', 'Bounced']
                : ['green', 'Cleared'];
        return (
          <tr key={payment.id}>
            <td className="whitespace-nowrap tabular-nums">
              {fds(payment.on)}
            </td>
            <td>
              {payment.mode === 'Other'
                ? payment.modeOther || 'Other'
                : payment.mode}{' '}
              · {payment.from}
              {payment.payer && payment.payer !== 'Shipper' && (
                <div className={SUBMUT}>Paid by {payment.payer}</div>
              )}
            </td>
            <td>
              {cheque ? (
                <>
                  Cheque {cheque.no}
                  <div className={SUBMUT}>{cheque.bank}</div>
                </>
              ) : (
                <>
                  <span className="tabular-nums">{payment.utr}</span>
                  {payment.utr && (
                    <CommonCopyButton value={payment.utr} label={payment.utr} />
                  )}
                  {payment.combined && (
                    <div className={SUBMUT}>{payment.combined}</div>
                  )}
                </>
              )}
              <div className={cn(HSTACK, 'mt-[6px] gap-[12px]')}>
                {payment.proof ? (
                  <Chip
                    clip
                    onClick={open(
                      <PaymentDetailDrawer t={owningTicket} p={payment} />
                    )}
                  >
                    {payment.proof.name}
                  </Chip>
                ) : (
                  <span className={SUBMUT}>No proof</span>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  className={LINK_BTN}
                  onClick={open(
                    <PaymentDetailDrawer t={owningTicket} p={payment} />
                  )}
                >
                  Details
                </Button>
                {owningTicket.srv.canAct && !payment.withBalance && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className={LINK_BTN}
                    onClick={open(
                      <PaymentEditDrawer t={owningTicket} p={payment} />
                    )}
                  >
                    Edit
                  </Button>
                )}
                {!!payment.edits?.length && <Tag tone="muted" label="Edited" />}
              </div>
            </td>
            <td className={R}>
              {INR(payment.amt)}
              {(payment.tds > 0 || payment.ded.length > 0) && (
                <div className={SUBMUT}>
                  TDS {INR(payment.tds || 0)}
                  {payment.cmb ? ' (share)' : ''}
                  {payment.ded
                    .map((deduction) => ` · ${deduction.r} ${INR(deduction.a)}`)
                    .join('')}
                </div>
              )}
            </td>
            <td>
              <Tag tone={tone} label={String(label)} />
              {cheque?.status === 'clearing' && ticket && canAct(ticket) && (
                <div className={cn(HSTACK, 'mt-[6px] gap-[12px]')}>
                  <Button
                    variant="ghost"
                    size="sm"
                    className={LINK_BTN}
                    onClick={open(
                      <ChequeDrawer t={ticket} p={payment} clear />
                    )}
                  >
                    Mark cleared
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className={cn(LINK_BTN, RED)}
                    onClick={open(<ChequeDrawer t={ticket} p={payment} />)}
                  >
                    Mark bounced
                  </Button>
                </div>
              )}
              {cheque?.status === 'bounced' && (
                <div className={cn(SM, RED)}>
                  {cheque.bounceReason} · {fds(cheque.bouncedOn)}
                </div>
              )}
            </td>
          </tr>
        );
      })}
    </CommonDataTable>
  );
}
