import * as React from 'react';
import { run, send } from '@/components/receivables/model/api';
import { arApi } from '@/store/api/arApi';
import { L, outstanding } from '@/components/receivables/model/rules';
import { toast } from '@/components/receivables/model/store';
import type { Ticket } from '@/components/receivables/model/types';
import {
  iso,
  num,
  pdate,
  sum,
  TODAY,
} from '@/components/receivables/model/util';
import { useForm } from '@/components/receivables/ui';
import {
  MODE_INIT,
  modeErrors,
  paymentBody,
  useDuplicate,
} from '@/components/receivables/drawers/payment/payment-mode';

// All the state and the save handler behind the balance-payment form.
export function useBalancePaymentForm(ticket: Ticket) {
  const load = L(ticket),
    outstandingAmount = outstanding(ticket);
  const form = useForm({
    ...MODE_INIT,
    amt: String(outstandingAmount),
    dt: iso(TODAY),
    tds: '0',
    payer: 'Consignee',
    rem: '',
    dec: 'keep',
  });
  const [deductions, setDeductions] = React.useState([
    { amount: '', reason: '' },
  ]);
  const [deductionErrors, setDeductionErrors] = React.useState<
    Record<string, string>
  >({});
  const [proof, setProof] = React.useState<File | null>(null);
  const dup = useDuplicate();
  const amount = num(form.v.amt),
    tds = num(form.v.tds),
    deductionsTotal = sum(deductions.map((deduction) => num(deduction.amount))),
    difference = amount + tds + deductionsTotal - outstandingAmount,
    isCheque = form.v.mode === 'Cheque';

  const save = () => {
    const paidOn = pdate(form.v.dt);
    const deductionErrorsNext: Record<string, string> = {};
    deductions.forEach((deduction, index) => {
      if (num(deduction.amount) > 0 && !deduction.reason)
        deductionErrorsNext['reason' + index] =
          'Give a reason for this deduction';
      if (num(deduction.amount) < 0)
        deductionErrorsNext['amount' + index] = 'Cannot be negative';
    });
    setDeductionErrors(deductionErrorsNext);
    const isValid = form.check({
      amt: amount <= 0 ? 'Enter the amount received' : '',
      dt: !paidOn
        ? 'Enter the payment date'
        : paidOn > TODAY
          ? 'Cannot be in the future'
          : '',
      tds:
        tds < 0
          ? 'Cannot be negative'
          : tds > amount
            ? 'TDS is more than the amount received'
            : '',
      rem:
        !isCheque && difference !== 0 && !form.v.rem
          ? 'Add a remark explaining the difference'
          : '',
      ...modeErrors(form.v),
    });
    if (!isValid || Object.keys(deductionErrorsNext).length || !paidOn)
      return toast('Check the highlighted fields');
    const finalDeductions = deductions
      .filter((deduction) => num(deduction.amount) > 0)
      .map((deduction) => ({
        amount: num(deduction.amount),
        reason: deduction.reason,
      }));
    run(
      () =>
        dup.guard(async () =>
          send(
            arApi.endpoints.recordArPayment.initiate({
              ticketId: ticket.id,
              body: {
                ...(await paymentBody(form.v, proof)),
                amount,
                paidOn: iso(paidOn),
                tdsHeld: tds || undefined,
                deductions: finalDeductions.length
                  ? finalDeductions
                  : undefined,
                remark: form.v.rem || undefined,
                payer:
                  load.paidBy === 'consignee'
                    ? form.v.payer === 'Consignee'
                      ? 'consignee'
                      : 'shipper'
                    : undefined,
                ifShort:
                  difference < 0
                    ? form.v.dec === 'writeoff'
                      ? 'write_off'
                      : 'keep_open'
                    : undefined,
                writeOffReason:
                  form.v.dec === 'writeoff'
                    ? form.v.rem || undefined
                    : undefined,
                excessRemark:
                  difference > 0 ? form.v.rem || undefined : undefined,
                confirmDifferentUtr: dup.confirmed || undefined,
              },
            })
          )
        ),
      isCheque
        ? 'Cheque recorded. Mark it cleared when the bank confirms'
        : 'Payment recorded'
    );
  };

  const updateDeduction = (
    index: number,
    field: 'amount' | 'reason',
    value: string
  ) =>
    setDeductions(
      deductions.map((deduction, i) =>
        i === index ? { ...deduction, [field]: value } : deduction
      )
    );

  return {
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
  };
}
