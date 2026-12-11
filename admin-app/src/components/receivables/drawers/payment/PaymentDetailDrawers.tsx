'use client';

import { openFile, run, send } from '@/components/receivables/model/api';
import { SHP, tlabel } from '@/components/receivables/model/rules';
import { openDrawer } from '@/components/receivables/model/store';
import { arApi } from '@/store/api/arApi';
import type {
  Payment,
  Ticket,
  Tone,
} from '@/components/receivables/model/types';
import {
  fd,
  fds,
  INR,
  iso,
  pdate,
  TODAY,
} from '@/components/receivables/model/util';
import {
  Cancel,
  Drawer,
  Kv,
  LNK,
  MUT,
  Note,
  opts,
  RED,
  SM,
  useForm,
} from '@/components/receivables/ui';
import { cn } from '@/lib/utils';
import { Button } from '@/components/receivables/ui-button';
import { Tag } from '@/components/receivables/ui';
import { CommonFormField } from '@/components/admin/ui/CommonFormField';
import { Input } from '@/components/admin/ui/Input';
import { CommonDropdown } from '@/components/admin/ui/CommonDropdown';
import { CommonCopyButton } from '@/components/admin/ui/CommonCopyButton';
import { Foot } from '@/components/receivables/drawers/payment/payment-mode';
import { PaymentEditDrawer } from '@/components/receivables/drawers/payment/PaymentEditDrawer';

/* ---------- cheques ---------- */
export function ChequeDrawer({
  p: payment,
  clear,
}: {
  t: Ticket;
  p: Payment;
  clear?: boolean;
}) {
  const cheque = payment.chq!;
  const form = useForm({ date: iso(TODAY), reason: 'Insufficient funds' });
  const save = () => {
    const parsedDate = pdate(form.v.date);
    if (
      !form.check({ date: parsedDate ? '' : 'Enter the date' }) ||
      !parsedDate
    )
      return;
    run(
      () =>
        send(
          clear
            ? arApi.endpoints.clearArCheque.initiate({
                paymentId: payment.id,
                clearedOn: form.v.date,
              })
            : arApi.endpoints.bounceArCheque.initiate({
                paymentId: payment.id,
                bouncedOn: form.v.date,
                reason: form.v.reason,
              })
        ),
      clear ? 'Cheque cleared' : 'Cheque marked bounced'
    );
  };
  const date = (
    <CommonFormField
      label={clear ? 'Cleared on' : 'Bounced on'}
      required
      error={form.err.date}
    >
      <Input type="date" max={iso(TODAY)} {...form.input('date')} />
    </CommonFormField>
  );
  return (
    <Drawer
      title={clear ? 'Mark cheque cleared' : 'Mark cheque bounced'}
      foot={
        <Foot label={clear ? 'Mark cleared' : 'Mark bounced'} onClick={save} />
      }
    >
      {clear ? (
        <Note kind="ctx">
          Cheque {cheque.no} · {cheque.bank} · {INR(payment.amt)}
        </Note>
      ) : (
        <>
          <Note kind="warn">
            Cheque {cheque.no} for {INR(payment.amt)} will not count as paid.
            The ticket stays open and the overdue clock keeps running.
          </Note>
          <CommonFormField label="Reason" required>
            <CommonDropdown
              options={opts([
                'Insufficient funds',
                'Signature mismatch',
                'Stale cheque',
                'Payment stopped by drawer',
                'Other',
              ])}
              {...form.select('reason')}
            />
          </CommonFormField>
        </>
      )}
      {date}
    </Drawer>
  );
}

/* ---------- payment detail and edit ---------- */
export function PaymentDetailDrawer({
  t: ticket,
  p: payment,
}: {
  t: Ticket;
  p: Payment;
}) {
  const cheque = payment.chq;
  const status: [Tone, string] = payment.withBalance
    ? ['green', 'Paid with balance']
    : !cheque
      ? ['green', 'Received']
      : cheque.status === 'clearing'
        ? ['amber', 'Clearing']
        : cheque.status === 'bounced'
          ? ['red', 'Bounced']
          : ['green', 'Cleared'];
  const canEdit = ticket.srv.canAct && !payment.withBalance;
  return (
    <Drawer
      title={`Payment · ${INR(payment.amt)} · ${fds(payment.on)}`}
      foot={
        <>
          {canEdit && (
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                openDrawer(<PaymentEditDrawer t={ticket} p={payment} />)
              }
            >
              Edit payment
            </Button>
          )}
          {payment.proof?.key && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => openFile(payment.proof!.key!)}
            >
              Open proof
            </Button>
          )}
          <Cancel label="Close" />
        </>
      }
    >
      <Note kind="ctx">
        {tlabel(ticket)} · {SHP(ticket).name}
      </Note>
      <Kv
        w={120}
        rows={[
          [
            'Amount',
            <span key="a" className="tabular-nums">
              {INR(payment.amt)}
            </span>,
          ],
          ['Date', fd(payment.on)],
          [
            'Status',
            <Tag tone={status[0]} label={String(status[1])} key="s" />,
          ],
          [
            'Mode',
            payment.mode === 'Other'
              ? payment.modeOther || 'Other'
              : payment.mode,
          ],
          ['Paid from', payment.from],
          !!payment.payer &&
            payment.payer !== 'Shipper' && ['Paid by', payment.payer],
          cheque
            ? [
                'Cheque',
                <>
                  {cheque.no} · {cheque.bank} · dated {fd(cheque.date)}
                  {cheque.clearedOn && (
                    <>
                      <br />
                      Cleared {fd(cheque.clearedOn)}
                    </>
                  )}
                  {cheque.status === 'bounced' && (
                    <>
                      <br />
                      <span className={RED}>
                        Bounced {fd(cheque.bouncedOn)}: {cheque.bounceReason}
                      </span>
                    </>
                  )}
                </>,
              ]
            : [
                'UTR',
                payment.utr ? (
                  <>
                    <span className="tabular-nums">{payment.utr}</span>
                    <CommonCopyButton value={payment.utr} label={payment.utr} />
                  </>
                ) : (
                  '—'
                ),
              ],
          !!payment.cmb && [
            'Combined payment',
            <>
              <a className={LNK} href={'#combined-' + payment.combined}>
                Combined invoice
              </a>{' '}
              · {INR(payment.cmb.amount)} received, TDS {INR(payment.cmb.tds)}{' '}
              on the whole payment
              {payment.cmb.ded ? `, deduction ${INR(payment.cmb.ded)}` : ''}
            </>,
          ],
          (payment.tds > 0 || !!payment.cmb) && [
            'TDS',
            <>
              {INR(payment.tds || 0)}
              {payment.cmb && (
                <span className={cn(SM, MUT)}> this invoice’s share</span>
              )}
            </>,
          ],
          ...payment.ded.map((deduction): [string, string] => [
            'Deduction',
            `${INR(deduction.a)} · ${deduction.r}`,
          ]),
          !!payment.remark && ['Remark', payment.remark],
          ['Recorded by', `${payment.by}, ${fds(payment.on)} ${payment.tm}`],
        ]}
      />
      {!!payment.edits?.length && (
        <div>
          <div className={cn(SM, MUT, 'mb-[8px]')}>Edit history</div>
          {[...payment.edits].reverse().map((editEntry, index) => (
            <div
              key={index}
              className="mb-[8px] rounded-[10px] border border-[#e8edf4] px-[12px] py-[10px] text-[13px]"
            >
              <b>{editEntry.changes.join('; ')}</b>
              <br />
              {editEntry.reason}
              <br />
              <span className={MUT}>
                {fd(editEntry.on)}, {editEntry.tm} · {editEntry.by}
              </span>
            </div>
          ))}
        </div>
      )}
    </Drawer>
  );
}
