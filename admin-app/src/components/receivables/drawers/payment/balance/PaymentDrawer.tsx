'use client';

import { tlabel } from '@/components/receivables/model/rules';
import type { Ticket } from '@/components/receivables/model/types';
import { INR, iso, TODAY } from '@/components/receivables/model/util';
import {
  Check,
  Drawer,
  G2,
  Note,
  opts,
  STACK,
} from '@/components/receivables/ui';
import { CommonFormField } from '@/components/admin/ui/CommonFormField';
import { Input } from '@/components/admin/ui/Input';
import { CommonTextarea } from '@/components/admin/ui/CommonTextarea';
import { CommonDropdown } from '@/components/admin/ui/CommonDropdown';
import {
  Calc,
  Foot,
  ModeFields,
} from '@/components/receivables/drawers/payment/payment-mode';
import { DeductionsFields } from '@/components/receivables/drawers/payment/balance/DeductionsFields';
import { useBalancePaymentForm } from '@/components/receivables/drawers/payment/balance/useBalancePaymentForm';

/* ---------- balance payment ---------- */
export function PaymentDrawer({ t: ticket }: { t: Ticket }) {
  const {
    load,
    outstandingAmount,
    form,
    deductions,
    setDeductions,
    deductionErrors,
    setProof,
    dup,
    amount,
    tds,
    deductionsTotal,
    difference,
    isCheque,
    save,
    updateDeduction,
  } = useBalancePaymentForm(ticket);

  const remark = (label: string) => (
    <CommonFormField label={label} required error={form.err.rem}>
      <CommonTextarea rows={2} {...form.input('rem')} />
    </CommonFormField>
  );

  return (
    <Drawer
      title="Record payment"
      foot={<Foot label="Record payment" onClick={save} />}
    >
      <Note kind="ctx">
        {tlabel(ticket)} · {ticket.inv?.no} · outstanding{' '}
        <b className="tabular-nums">{INR(outstandingAmount)}</b>
      </Note>
      {load.paidBy === 'consignee' && (
        <CommonFormField label="Paid by" required>
          <CommonDropdown
            options={opts(['Consignee', 'Shipper'])}
            {...form.select('payer')}
          />
        </CommonFormField>
      )}
      <div className={G2}>
        <CommonFormField
          label="Amount received (₹)"
          required
          error={form.err.amt}
        >
          <Input inputMode="numeric" {...form.input('amt')} />
        </CommonFormField>
        <CommonFormField label="Payment date" required error={form.err.dt}>
          <Input type="date" max={iso(TODAY)} {...form.input('dt')} />
        </CommonFormField>
      </div>
      <ModeFields form={form} cheque onProof={setProof} />
      {dup.warning(
        'If it is one payment for several invoices, record it from the combined invoice instead.'
      )}
      <div className={G2}>
        <CommonFormField
          label="TDS held by the payer (₹ amount)"
          error={form.err.tds}
        >
          <Input inputMode="numeric" {...form.input('tds')} />
        </CommonFormField>
      </div>
      <DeductionsFields
        deductions={deductions}
        setDeductions={setDeductions}
        deductionErrors={deductionErrors}
        updateDeduction={updateDeduction}
      />
      <Calc
        rows={[
          ['Outstanding', INR(outstandingAmount)],
          ['Amount received', INR(amount)],
          ['TDS held', '+ ' + INR(tds)],
          ['Other deductions', '+ ' + INR(deductionsTotal)],
        ]}
        total={[
          difference < 0
            ? 'Unexplained shortfall'
            : difference > 0
              ? 'Excess'
              : 'Difference',
          INR(difference),
        ]}
      />
      {isCheque ? (
        <Note>
          A cheque counts once it clears. Close or write off after you mark it
          cleared.
        </Note>
      ) : difference < 0 ? (
        <div className={STACK}>
          <Note kind="warn">
            Short by {INR(-difference)} after TDS and deductions.
          </Note>
          <Check
            type="radio"
            name="dec"
            checked={form.v.dec === 'keep'}
            onChange={() => form.set('dec')('keep')}
          >
            Keep open. The ticket stays as partly paid with {INR(-difference)}{' '}
            to chase.
          </Check>
          <Check
            type="radio"
            name="dec"
            checked={form.v.dec === 'writeoff'}
            onChange={() => form.set('dec')('writeoff')}
          >
            Close and write off {INR(-difference)}
          </Check>
          {remark('Remark on the shortfall')}
        </div>
      ) : difference > 0 ? (
        <div className={STACK}>
          <Note kind="warn">
            Excess of {INR(difference)}. Excess is not refunded or adjusted,
            only noted. The ticket closes as excess.
          </Note>
          {remark('Remark on the excess')}
        </div>
      ) : (
        <Note kind="good">Fully settled. The ticket closes as paid.</Note>
      )}
    </Drawer>
  );
}
