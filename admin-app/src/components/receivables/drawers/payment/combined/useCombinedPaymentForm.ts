import * as React from 'react';
import { run, send } from '@/components/receivables/model/api';
import { arApi } from '@/store/api/arApi';
import { outstanding } from '@/components/receivables/model/rules';
import { toast } from '@/components/receivables/model/store';
import type { Combined } from '@/components/receivables/model/types';
import {
  INR,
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
import { openOf } from '@/components/receivables/drawers/payment/combined/openOf';

// All the state and the save handler behind the combined-invoice payment form.
export function useCombinedPaymentForm(combined: Combined) {
  const openTickets = openOf(combined);
  const totalOutstanding = sum(openTickets.map(outstanding));
  const form = useForm({
    ...MODE_INIT,
    amt: String(totalOutstanding),
    dt: iso(TODAY),
    tds: '0',
    ded: '0',
    dedr: '',
    rem: '',
  });
  const [alloc, setAlloc] = React.useState<Record<string, string>>(() =>
    Object.fromEntries(
      openTickets.map((ticket) => [ticket.id, String(outstanding(ticket))])
    )
  );
  const [allocErr, setAllocErr] = React.useState<Record<string, string>>({});
  const [proof, setProof] = React.useState<File | null>(null);
  const dup = useDuplicate();
  const amount = num(form.v.amt),
    tds = num(form.v.tds),
    deduction = num(form.v.ded);
  const settledTotal = sum(openTickets.map((ticket) => num(alloc[ticket.id])));
  const short = openTickets.some(
    (ticket) => num(alloc[ticket.id]) < outstanding(ticket)
  );
  const left = amount + tds + deduction - settledTotal;

  const autoAlloc = () => {
    let remaining = amount + tds + deduction;
    const next: Record<string, string> = {};
    openTickets.forEach((ticket) => {
      const allocated = Math.max(0, Math.min(remaining, outstanding(ticket)));
      next[ticket.id] = String(allocated);
      remaining -= allocated;
    });
    setAlloc(next);
  };

  const save = () => {
    const paidOn = pdate(form.v.dt);
    const allocErrors: Record<string, string> = {};
    openTickets.forEach((ticket) => {
      const allocated = num(alloc[ticket.id]);
      // One payment covers every open invoice of the combined invoice.
      if (allocated <= 0)
        allocErrors[ticket.id] = 'Enter what this invoice settles';
      else if (allocated > outstanding(ticket))
        allocErrors[ticket.id] = 'More than outstanding';
    });
    setAllocErr(allocErrors);
    const isValid = form.check({
      amt:
        amount <= 0
          ? 'Enter the amount received'
          : Math.round(settledTotal) !== Math.round(amount + tds + deduction)
            ? `Settled ${INR(settledTotal)} must equal amount + TDS + deduction (${INR(amount + tds + deduction)})`
            : '',
      dt: !paidOn || paidOn > TODAY ? 'Enter a valid date' : '',
      tds: tds < 0 ? 'Cannot be negative' : '',
      ded: deduction < 0 ? 'Cannot be negative' : '',
      dedr: deduction > 0 && !form.v.dedr ? 'Give a reason' : '',
      rem: short && !form.v.rem ? 'Explain the invoices that stay short' : '',
      ...modeErrors(form.v),
    });
    if (!isValid || Object.keys(allocErrors).length || !paidOn)
      return toast('Check the highlighted fields');
    run(
      () =>
        dup.guard(async () =>
          send(
            arApi.endpoints.recordArCombinedPayment.initiate({
              combinedId: combined.id,
              body: {
                ...(await paymentBody(form.v, proof)),
                amount,
                paidOn: iso(paidOn),
                tdsHeld: tds || undefined,
                deduction: deduction || undefined,
                deductionReason: deduction ? form.v.dedr : undefined,
                remark: form.v.rem || undefined,
                settles: openTickets.map((ticket) => ({
                  ticketId: ticket.id,
                  amount: num(alloc[ticket.id]),
                  shortRemark:
                    num(alloc[ticket.id]) < outstanding(ticket)
                      ? form.v.rem
                      : undefined,
                })),
                confirmDifferentUtr: dup.confirmed || undefined,
              },
            })
          )
        ),
      'Payment recorded across invoices'
    );
  };

  return {
    openTickets,
    totalOutstanding,
    form,
    alloc,
    setAlloc,
    allocErr,
    proof,
    setProof,
    dup,
    amount,
    tds,
    deduction,
    settledTotal,
    short,
    left,
    autoAlloc,
    save,
  };
}
