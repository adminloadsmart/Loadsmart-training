'use client';

import * as React from 'react';
import { type ApLoad } from '@/lib/payables/ap-data';
import {
  useRemoveApDeductionMutation,
  useSaveApDeductionMutation,
} from '@/store/api/payablesApi';
import { inr, money } from '@/lib/payables/ap-model';
import { ApDrawer, ApModal, Fld } from '@/components/payables/ui/ApUi';
import { useAp, useApRun } from '@/components/payables/ApStore';
import { MODAL } from '@/data/console-ui';
import { Cancel, Errs, hasErr } from '@/components/payables/drawers/shared';
import { CommonInputText } from '@/components/admin/ui/CommonInputText';
import { CommonButton } from '@/components/admin/ui/CommonButton';
import { CommonTextarea } from '@/components/admin/ui/CommonTextarea';

/* ---------- deduction ---------- */
export function DedForm({
  load,
  deductionId,
  isOpen,
}: {
  load: ApLoad;
  deductionId?: string;
  isOpen: boolean;
}) {
  const { closeAll, toast } = useAp();
  const [saveDeduction] = useSaveApDeductionMutation();
  const { run, busy } = useApRun();
  const deduction = load.deductions.find((x) => x.id === deductionId);
  const loadMoney = money(load);
  const [amount, setAmount] = React.useState(
    deduction ? String(deduction.amount) : ''
  );
  const [reason, setReason] = React.useState(deduction?.reason ?? '');
  const [fieldErrors, setFieldErrors] = React.useState<Errs>({});

  const save = () => {
    const availableCap =
      loadMoney.available + (deduction ? deduction.amount : 0);
    const parsedAmount = Number(amount.trim());
    const trimmedReason = reason.trim();
    const errors: Errs = {
      damt:
        !parsedAmount || parsedAmount <= 0
          ? 'Enter an amount above zero.'
          : !Number.isInteger(parsedAmount)
            ? 'Use whole rupees.'
            : parsedAmount > availableCap
              ? "Can't be more than the balance not yet requested (" +
                inr(availableCap) +
                ').'
              : undefined,
      dreason:
        trimmedReason.length < 3
          ? 'A reason is required for every deduction.'
          : undefined,
    };
    setFieldErrors(errors);
    if (hasErr(errors)) return;
    void run(
      () =>
        saveDeduction({
          loadId: load.id,
          deductionId: deduction?.id,
          body: { amount: parsedAmount, reason: trimmedReason },
        }).unwrap(),
      () => {
        closeAll();
        toast(deduction ? 'Deduction updated' : 'Deduction added');
      }
    );
  };

  return (
    <ApDrawer
      open={isOpen}
      onClose={closeAll}
      title={deduction ? 'Edit deduction' : 'Add deduction'}
      sub={`${load.lr} · ${inr(loadMoney.available)} not yet requested`}
      foot={
        <>
          <Cancel />
          <CommonButton
            size="lg"
            label={deduction ? 'Save changes' : 'Add deduction'}
            isLoading={busy}
            onClick={save}
          />
        </>
      }
    >
      <CommonInputText
        id="damt"
        label="Amount"
        required
        error={fieldErrors.damt}
        type="number"
        inputMode="numeric"
        min={1}
        step={1}
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
      />
      <Fld id="dreason" label="Reason" req err={fieldErrors.dreason}>
        <CommonTextarea
          id="dreason"
          value={reason}
          aria-invalid={Boolean(fieldErrors.dreason)}
          onChange={(e) => setReason(e.target.value)}
        />
      </Fld>
    </ApDrawer>
  );
}

export function DelDedModal({
  load,
  deductionId,
  isOpen,
}: {
  load: ApLoad;
  deductionId: string;
  isOpen: boolean;
}) {
  const { closeAll, toast } = useAp();
  const [removeDeduction] = useRemoveApDeductionMutation();
  const { run, busy } = useApRun();
  const deduction = load.deductions.find((x) => x.id === deductionId);
  if (!deduction) return null;
  const confirm = () =>
    void run(
      () => removeDeduction({ loadId: load.id, deductionId }).unwrap(),
      () => {
        closeAll();
        toast('Deduction removed');
      }
    );
  return (
    <ApModal open={isOpen} onClose={closeAll}>
      <div className={MODAL.body}>
        <h2>Remove this deduction?</h2>
        <p>
          {inr(deduction.amount)} · {deduction.reason}. The balance goes up by
          the same amount.
        </p>
      </div>
      <div className={MODAL.foot}>
        <CommonButton
          variant="outline"
          size="lg"
          label="Keep it"
          onClick={closeAll}
        />
        <CommonButton
          variant="destructive"
          size="lg"
          label="Remove deduction"
          isLoading={busy}
          onClick={confirm}
        />
      </div>
    </ApModal>
  );
}
