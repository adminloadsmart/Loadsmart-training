'use client';

import { SH } from '@/components/receivables/data/records';
import type { Combined } from '@/components/receivables/model/types';
import { INR, iso, TODAY } from '@/components/receivables/model/util';
import { Drawer, G2, Note } from '@/components/receivables/ui';
import { CommonFormField } from '@/components/admin/ui/CommonFormField';
import { Input } from '@/components/admin/ui/Input';
import { CommonTextarea } from '@/components/admin/ui/CommonTextarea';
import {
  Calc,
  Foot,
  ModeFields,
} from '@/components/receivables/drawers/payment/payment-mode';
import { CombinedAllocationTable } from '@/components/receivables/drawers/payment/combined/CombinedAllocationTable';
import { useCombinedPaymentForm } from '@/components/receivables/drawers/payment/combined/useCombinedPaymentForm';

export function CombinedPaymentDrawer({ c: combined }: { c: Combined }) {
  const {
    openTickets,
    totalOutstanding,
    form,
    alloc,
    setAlloc,
    allocErr,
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
  } = useCombinedPaymentForm(combined);

  return (
    <Drawer
      title={`Record payment · ${combined.number}`}
      foot={
        <Foot
          label={`Record payment for ${openTickets.length} invoices`}
          onClick={save}
        />
      }
    >
      <Note kind="ctx">
        {SH[combined.sh].name} · {openTickets.length} open invoices ·
        outstanding <b className="tabular-nums">{INR(totalOutstanding)}</b>
      </Note>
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
      {dup.warning()}
      <div className={G2}>
        <CommonFormField
          label="TDS held on the whole payment (₹)"
          error={form.err.tds}
        >
          <Input inputMode="numeric" {...form.input('tds')} />
        </CommonFormField>
        <CommonFormField
          label="Other deduction on the whole payment (₹)"
          error={form.err.ded}
        >
          <Input inputMode="numeric" {...form.input('ded')} />
        </CommonFormField>
      </div>
      {deduction > 0 && (
        <CommonFormField
          label="Reason for the deduction"
          required
          error={form.err.dedr}
        >
          <Input {...form.input('dedr')} />
        </CommonFormField>
      )}
      <CombinedAllocationTable
        openTickets={openTickets}
        alloc={alloc}
        setAlloc={setAlloc}
        allocErr={allocErr}
        onAutoAlloc={autoAlloc}
      />
      <Calc
        rows={[
          ['Amount received', INR(amount)],
          ['TDS on the whole payment', '+ ' + INR(tds)],
          ...(deduction
            ? ([['Deduction on the whole payment', '+ ' + INR(deduction)]] as [
                string,
                string,
              ][])
            : []),
        ]}
        total={['Total to settle', INR(amount + tds + deduction)]}
        after={[
          ['Settled against invoices', INR(settledTotal)],
          ['Left to settle', INR(left)],
        ]}
      />
      {short ? (
        <>
          <Note kind="warn">
            Invoices not fully settled stay open as partly paid.
          </Note>
          <CommonFormField label="Remark" required error={form.err.rem}>
            <CommonTextarea rows={2} {...form.input('rem')} />
          </CommonFormField>
        </>
      ) : (
        left === 0 && (
          <Note kind="good">
            Every invoice is fully settled and will close as paid.
          </Note>
        )
      )}
    </Drawer>
  );
}
