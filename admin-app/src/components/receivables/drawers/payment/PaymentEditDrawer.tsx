'use client';

import * as React from 'react';
import { run, send, upload } from '@/components/receivables/model/api';
import { arApi } from '@/store/api/arApi';
import type { ArMode, ArPaymentEditBody } from '@/types/ar-api';
import { tlabel } from '@/components/receivables/model/rules';
import { toast } from '@/components/receivables/model/store';
import type { Payment, Ticket } from '@/components/receivables/model/types';
import {
  fd,
  iso,
  MODES,
  num,
  pdate,
  TODAY,
} from '@/components/receivables/model/util';
import {
  Drawer,
  FileInput,
  G2,
  MUT,
  Note,
  opts,
  SM,
  useForm,
} from '@/components/receivables/ui';
import { cn } from '@/lib/utils';
import { CommonFormField } from '@/components/admin/ui/CommonFormField';
import { Input } from '@/components/admin/ui/Input';
import { CommonTextarea } from '@/components/admin/ui/CommonTextarea';
import { CommonDropdown } from '@/components/admin/ui/CommonDropdown';
import {
  Foot,
  useDuplicate,
} from '@/components/receivables/drawers/payment/payment-mode';

export function PaymentEditDrawer({
  t: ticket,
  p: payment,
}: {
  t: Ticket;
  p: Payment;
}) {
  const isCombined = !!payment.combined,
    firstDeduction = payment.ded[0] || { a: 0, r: '' };
  const form = useForm({
    amt: String(payment.amt),
    on: iso(payment.on),
    mode: payment.mode,
    from: payment.from,
    utr: payment.utr,
    tds: String(payment.tds || 0),
    da: String(firstDeduction.a || 0),
    dr: firstDeduction.r || '',
    rem: payment.remark || '',
    why: '',
  });
  const [proof, setProof] = React.useState<File | null>(null);
  const dup = useDuplicate();

  const save = () => {
    const date = pdate(form.v.on);
    const errors: Record<string, string> = {
      why: form.v.why ? '' : 'Give a reason for the edit',
      on: !date || date > TODAY ? 'Enter a valid date' : '',
    };
    // Only what changed goes to the server.
    const body: ArPaymentEditBody = { reason: form.v.why };
    if (form.v.on !== iso(payment.on)) body.paidOn = form.v.on;
    if (form.v.rem !== (payment.remark || '')) body.remark = form.v.rem;
    if (!isCombined) {
      const amount = num(form.v.amt);
      if (amount <= 0) errors.amt = 'Enter the amount';
      if (amount !== payment.amt) body.amount = amount;
      if (ticket.kind === 'B') {
        if (num(form.v.tds) !== (payment.tds || 0))
          body.tdsHeld = num(form.v.tds);
        const deductionAmount = num(form.v.da);
        if (deductionAmount > 0 && !form.v.dr) errors.dr = 'Give a reason';
        if (
          deductionAmount !== (firstDeduction.a || 0) ||
          form.v.dr !== (firstDeduction.r || '')
        )
          body.deductions =
            deductionAmount > 0
              ? [{ amount: deductionAmount, reason: form.v.dr }]
              : [];
      }
    }
    if (!payment.chq) {
      if (!/^[A-Za-z0-9]{6,}$/.test(form.v.utr)) errors.utr = 'Enter the UTR';
      if (form.v.utr !== payment.utr) body.utrReference = form.v.utr;
      if (form.v.mode !== payment.mode) {
        body.mode = form.v.mode.toLowerCase() as ArMode;
        if (form.v.mode === 'Other') body.modeNote = form.v.mode;
      }
      if (form.v.from !== payment.from) body.paidFrom = form.v.from;
    }
    if (!form.check(errors)) return;
    if (Object.keys(body).length === 1 && !proof)
      return toast('Nothing changed');
    run(
      () =>
        dup.guard(async () =>
          send(
            arApi.endpoints.editArPayment.initiate({
              paymentId: payment.id,
              body: {
                ...body,
                proofFileKey: proof
                  ? await upload(proof, 'loads/payment-proof')
                  : undefined,
                confirmDifferentUtr: dup.confirmed || undefined,
              },
            })
          )
        ),
      'Payment updated'
    );
  };

  return (
    <Drawer
      title="Edit payment"
      foot={<Foot label="Save changes" onClick={save} />}
    >
      <Note kind="ctx">
        {tlabel(ticket)} · recorded by {payment.by} on {fd(payment.on)}
        {isCombined && (
          <>
            <br />
            <span className={SM}>
              Part of a combined payment. Date, mode, UTR, remark and proof
              change on every invoice in this payment. Amounts are split across
              invoices and can&apos;t be edited here.
            </span>
          </>
        )}
      </Note>
      <div className={G2}>
        <CommonFormField
          label="Amount received (₹)"
          required={!isCombined}
          error={form.err.amt}
        >
          <Input
            inputMode="numeric"
            disabled={isCombined}
            {...form.input('amt')}
          />
        </CommonFormField>
        <CommonFormField label="Payment date" required error={form.err.on}>
          <Input type="date" max={iso(TODAY)} {...form.input('on')} />
        </CommonFormField>
      </div>
      {payment.chq ? (
        <Note kind="ctx">
          Cheque {payment.chq.no} · {payment.chq.bank}. Cheque details
          can&apos;t be edited.
        </Note>
      ) : (
        <>
          <div className={G2}>
            <CommonFormField label="Mode" required>
              <CommonDropdown
                options={opts(MODES.filter((mode) => mode !== 'Cheque'))}
                {...form.select('mode')}
              />
            </CommonFormField>
            <CommonFormField label="Paid from" required>
              <CommonDropdown
                options={opts(['Company account', 'Individual account'])}
                {...form.select('from')}
              />
            </CommonFormField>
          </div>
          <CommonFormField
            label="UTR or transaction ID"
            required
            error={form.err.utr}
          >
            <Input {...form.input('utr')} />
          </CommonFormField>
        </>
      )}
      {ticket.kind === 'B' && (
        <>
          <div className={G2}>
            <CommonFormField label="TDS held (₹)">
              <Input
                inputMode="numeric"
                disabled={isCombined}
                {...form.input('tds')}
              />
            </CommonFormField>
            <CommonFormField label="Deduction (₹)">
              <Input
                inputMode="numeric"
                disabled={isCombined}
                {...form.input('da')}
              />
            </CommonFormField>
          </div>
          <CommonFormField label="Deduction reason" error={form.err.dr}>
            <Input disabled={isCombined} {...form.input('dr')} />
          </CommonFormField>
        </>
      )}
      {dup.warning()}
      <CommonFormField label="Remark">
        <CommonTextarea rows={2} {...form.input('rem')} />
      </CommonFormField>
      <CommonFormField
        label={
          payment.proof
            ? `Replace proof (now: ${payment.proof.name})`
            : 'Add proof'
        }
      >
        <FileInput accept=".pdf,.jpg,.jpeg,.png" onFile={setProof} />
      </CommonFormField>
      <CommonFormField
        label="Why are you editing this?"
        required
        error={form.err.why}
      >
        <CommonTextarea
          rows={2}
          placeholder="e.g. UTR typed wrong, corrected from the bank statement"
          {...form.input('why')}
        />
      </CommonFormField>
      <div className={cn(SM, MUT)}>
        The change and the reason are saved to the payment&apos;s edit history
        and the ticket&apos;s activity.
      </div>
    </Drawer>
  );
}
