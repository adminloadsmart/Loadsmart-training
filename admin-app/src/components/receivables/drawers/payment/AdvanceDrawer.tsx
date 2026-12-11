'use client';

import * as React from 'react';
import { run, send } from '@/components/receivables/model/api';
import { arApi } from '@/store/api/arApi';
import {
  advExpected,
  chargeable,
  L,
  outstanding,
  tlabel,
} from '@/components/receivables/model/rules';
import type { Ticket } from '@/components/receivables/model/types';
import {
  INR,
  iso,
  num,
  pdate,
  TODAY,
} from '@/components/receivables/model/util';
import { Drawer, G2, Note, useForm } from '@/components/receivables/ui';
import { CommonFormField } from '@/components/admin/ui/CommonFormField';
import { Input } from '@/components/admin/ui/Input';
import { CommonTextarea } from '@/components/admin/ui/CommonTextarea';
import {
  Foot,
  MODE_INIT,
  modeErrors,
  ModeFields,
  paymentBody,
  useDuplicate,
} from '@/components/receivables/drawers/payment/payment-mode';

/* ---------- advance ---------- */
export function AdvanceDrawer({ t: ticket }: { t: Ticket }) {
  const load = L(ticket),
    expectedAdvance = advExpected(load),
    due = outstanding(ticket),
    // What the shipper reported in the app prefills the form.
    reported = ticket.reported;
  const form = useForm({
    ...MODE_INIT,
    rem: '',
    amt: String(reported?.amount ?? due),
    dt: iso(reported?.paidOn ?? TODAY),
    utr: reported?.utr ?? '',
  });
  const [proof, setProof] = React.useState<File | null>(null);
  const dup = useDuplicate();
  const save = () => {
    const amount = num(form.v.amt),
      paidOn = pdate(form.v.dt);
    const isValid = form.check({
      amt:
        amount <= 0
          ? 'Enter the amount received'
          : load.transport > 0 && amount > chargeable(load)
            ? 'More than the whole freight for this load'
            : '',
      dt: !paidOn
        ? 'Enter the payment date'
        : paidOn > TODAY
          ? 'Cannot be in the future'
          : '',
      ...modeErrors(form.v),
      excess:
        amount > due && !form.v.rem ? 'Add a remark on the extra amount' : '',
    });
    if (!isValid || !paidOn) return;
    run(
      () =>
        dup.guard(async () =>
          send(
            arApi.endpoints.recordArPayment.initiate({
              ticketId: ticket.id,
              body: {
                ...(await paymentBody(form.v, proof, reported?.proofKey)),
                amount,
                paidOn: iso(paidOn),
                excessRemark: form.v.rem || undefined,
                confirmDifferentUtr: dup.confirmed || undefined,
              },
            })
          )
        ),
      'Advance recorded'
    );
  };
  return (
    <Drawer
      title="Record advance"
      foot={<Foot label="Record advance" onClick={save} />}
    >
      <Note kind="ctx">
        {tlabel(ticket)} · advance due {INR(expectedAdvance)} ({load.adv}% of{' '}
        {INR(load.transport)})
      </Note>
      {reported && (
        <Note>
          The shipper reported {INR(reported.amount)} in the app. Check it
          against the bank before recording.
        </Note>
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
      <ModeFields form={form} cheque={false} onProof={setProof} />
      {num(form.v.amt) > due && (
        <CommonFormField
          label="Remark on the extra amount"
          required
          error={form.err.excess}
        >
          <CommonTextarea rows={2} {...form.input('rem')} />
        </CommonFormField>
      )}
      {dup.warning()}
    </Drawer>
  );
}
