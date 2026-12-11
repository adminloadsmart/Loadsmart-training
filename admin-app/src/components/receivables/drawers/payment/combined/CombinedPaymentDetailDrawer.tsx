'use client';

import { openFile } from '@/components/receivables/model/api';
import { SH, TK } from '@/components/receivables/data/records';
import type { Combined } from '@/components/receivables/model/types';
import { fd, fds, INR, sum } from '@/components/receivables/model/util';
import {
  Cancel,
  Drawer,
  Kv,
  LNK,
  MUT,
  Note,
  R,
  SM,
  TABLE_CARD,
  rightCols,
} from '@/components/receivables/ui';
import { cn } from '@/lib/utils';
import { Button } from '@/components/receivables/ui-button';
import { CommonDataTable } from '@/components/admin/ui/CommonDataTable';
import { CommonCopyButton } from '@/components/admin/ui/CommonCopyButton';

export function CombinedPaymentDetailDrawer({
  c: combined,
  utr,
}: {
  c: Combined;
  utr: string;
}) {
  const items = combined.tickets
    .map((ticketId) => TK[ticketId])
    .flatMap((ticket) =>
      ticket.pays
        .filter(
          (payment) => payment.combined === combined.id && payment.utr === utr
        )
        .map((payment) => ({ ticket, payment }))
    );
  if (!items.length) return null;
  const firstPayment = items[0].payment,
    totals = firstPayment.cmb || {
      amount: sum(items.map((item) => item.payment.amt)),
      tds: sum(items.map((item) => item.payment.tds || 0)),
      ded: 0,
    };
  const proof = items.map((item) => item.payment.proof).find(Boolean);
  return (
    <Drawer
      title={`Payment · ${INR(totals.amount)} · ${fds(firstPayment.on)}`}
      foot={
        <>
          {proof?.key && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => openFile(proof.key!)}
            >
              Open proof
            </Button>
          )}
          <Cancel label="Close" />
        </>
      }
    >
      <Note kind="ctx">
        {combined.number} · {SH[combined.sh].name} · {items.length} invoice
        {items.length > 1 ? 's' : ''}
      </Note>
      <Kv
        w={150}
        rows={[
          [
            'Amount received',
            <span key="a" className="font-bold tabular-nums">
              {INR(totals.amount)}
            </span>,
          ],
          ['TDS on the whole payment', INR(totals.tds)],
          !!totals.ded && [
            'Deduction',
            `${INR(totals.ded)}${firstPayment.ded[0] ? ' · ' + firstPayment.ded[0].r : ''}`,
          ],
          [
            'Total settled',
            INR(totals.amount + totals.tds + (totals.ded || 0)),
          ],
          ['Date', fd(firstPayment.on)],
          [
            'Mode',
            firstPayment.mode === 'Other'
              ? firstPayment.modeOther || 'Other'
              : firstPayment.mode,
          ],
          ['Paid from', firstPayment.from],
          [
            'UTR',
            <>
              <span className="tabular-nums">{firstPayment.utr}</span>
              <CommonCopyButton
                value={firstPayment.utr}
                label={firstPayment.utr}
              />
            </>,
          ],
          !!firstPayment.remark && ['Remark', firstPayment.remark],
          [
            'Recorded by',
            `${firstPayment.by}, ${fds(firstPayment.on)} ${firstPayment.tm}`,
          ],
        ]}
      />
      <div>
        <div className={cn(SM, MUT, 'mb-[8px]')}>Split across invoices</div>
        <CommonDataTable
          headers={['Invoice', 'Load', 'Received', 'TDS', 'Settled']}
          columnWidths={['24%', '22%', '18%', '16%', '20%']}
          className={cn(TABLE_CARD, rightCols(3, 4, 5))}
        >
          {items.map(({ ticket, payment }) => (
            <tr key={payment.id}>
              <td>{ticket.inv!.no}</td>
              <td>
                <a className={LNK} href={'#t-' + ticket.id}>
                  {ticket.lid}
                </a>
              </td>
              <td className={R}>{INR(payment.amt)}</td>
              <td className={R}>{INR(payment.tds || 0)}</td>
              <td className={R}>
                {INR(
                  payment.amt +
                    (payment.tds || 0) +
                    sum(payment.ded.map((deduction) => deduction.a))
                )}
              </td>
            </tr>
          ))}
        </CommonDataTable>
      </div>
    </Drawer>
  );
}
