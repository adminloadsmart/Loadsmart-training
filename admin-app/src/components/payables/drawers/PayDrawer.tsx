'use client';

import * as React from 'react';
import { usePresignedUpload } from '@/hooks/usePresignedUpload';
import { TODAY, type ApLoad } from '@/lib/payables/ap-data';
import { useSaveApPaymentMutation } from '@/store/api/payablesApi';
import type { ApApiPaymentMode } from '@/types/ap-api';
import { fmtD, inr2, money } from '@/lib/payables/ap-model';
import {
  ApDrawer,
  DatePick,
  Fld,
  Ic,
  Radios,
} from '@/components/payables/ui/ApUi';
import { useAp, useApRun } from '@/components/payables/ApStore';
import { CARD, FILE_BOX, LAYOUT, STATEMENT, TEXT } from '@/data/console-ui';
import { cn } from '@/lib/utils';
import { Cancel, Errs, hasErr } from '@/components/payables/drawers/shared';
import { CommonInputText } from '@/components/admin/ui/CommonInputText';
import { CommonButton } from '@/components/admin/ui/CommonButton';

/* ---------- payment ---------- */
export function PayForm({
  load,
  requestId,
  paymentId,
  isOpen,
}: {
  load: ApLoad;
  requestId: string;
  paymentId?: string;
  isOpen: boolean;
}) {
  const { closeAll, toast } = useAp();
  const [savePayment] = useSaveApPaymentMutation();
  const { upload } = usePresignedUpload();
  const { run, busy } = useApRun();
  // Kept after the first upload, so a retry doesn't send the file again.
  const uploaded = React.useRef<{ file: File; key: string } | null>(null);
  const request = load.requests.find((x) => x.id === requestId);
  const loadMoney = money(load);
  const payment = request?.payments.find((x) => x.id === paymentId);
  const due = request
    ? loadMoney.reqNet(request) -
      loadMoney.paidNet(request) +
      (payment ? payment.amount : 0)
    : 0;
  const [amount, setAmount] = React.useState(
    String(payment ? payment.amount : due)
  );
  const [utrNumber, setUtrNumber] = React.useState(payment?.utr ?? '');
  const [mode, setMode] = React.useState<'NEFT' | 'RTGS' | 'UPI' | ''>(
    (payment?.mode as 'NEFT' | 'RTGS' | 'UPI') ?? ''
  );
  const [paidOn, setPaidOn] = React.useState(payment ? payment.paidOn : TODAY);
  const [file, setFile] = React.useState<File | null>(null);
  const [fieldErrors, setFieldErrors] = React.useState<Errs>({});
  const bank = load.carrier.bank;
  if (!request || !bank) return null;
  const advice = file ? file.name : (payment?.advice ?? '');

  const save = () => {
    const parsedAmount = Number(amount.trim());
    const trimmedUtr = utrNumber.trim().toUpperCase();
    const errors: Errs = {};
    errors.pamt =
      !parsedAmount || parsedAmount <= 0
        ? 'Enter the amount paid.'
        : parsedAmount > due + 0.001
          ? "Can't be more than " + inr2(due) + ' left on ' + request.no + '.'
          : undefined;
    errors.utr = !trimmedUtr
      ? 'Enter the UTR.'
      : !/^[A-Z0-9]{6,100}$/.test(trimmedUtr)
        ? 'UTR should be at least 6 letters or digits.'
        : undefined;
    errors.pmode = mode ? undefined : 'Choose the payment mode.';
    errors.paidon = !paidOn
      ? 'Enter the date.'
      : paidOn > TODAY
        ? "Date can't be in the future."
        : request.decidedOn && paidOn < request.decidedOn
          ? "Date can't be before the approval on " +
            fmtD(request.decidedOn) +
            '.'
          : undefined;
    errors.adv = advice
      ? undefined
      : 'Attach the payment advice. Record the payment only once it has gone through.';
    setFieldErrors(errors);
    if (hasErr(errors) || !mode) return;
    void run(
      async () => {
        let proofFileKey = payment?.adviceKey ?? '';
        if (file) {
          if (uploaded.current?.file !== file) {
            const sent = await upload(file, 'loads/payment-proof');
            uploaded.current = { file, key: sent.key };
          }
          proofFileKey = uploaded.current.key;
        }
        await savePayment({
          loadId: load.id,
          requestId,
          paymentId: payment?.id,
          body: {
            amount: parsedAmount,
            utrReference: trimmedUtr,
            mode: mode.toLowerCase() as ApApiPaymentMode,
            paidOn,
            proofFileKey,
          },
        }).unwrap();
      },
      () => {
        closeAll();
        toast(payment ? 'Payment updated' : 'Payment recorded');
      }
    );
  };

  return (
    <ApDrawer
      open={isOpen}
      onClose={closeAll}
      title={payment ? 'Edit payment' : 'Record payment'}
      sub={`${request.no} · ${load.lr} · ${inr2(due)} ${payment ? 'can be recorded' : 'to record'}`}
      foot={
        <>
          <Cancel />
          <CommonButton
            size="lg"
            label={payment ? 'Save changes' : 'Record payment'}
            isLoading={busy}
            loadingText="Saving…"
            onClick={save}
          />
        </>
      }
    >
      <div className={cn(CARD.summary, '!mb-[14.4px]')}>
        <div className={STATEMENT.base}>
          <div className={STATEMENT.row}>
            <div className={LAYOUT.fill}>
              Paid to
              <div className={cn(TEXT.sub, STATEMENT.note)}>
                {bank.holder} · {bank.ifsc}
              </div>
            </div>
            <div className={STATEMENT.amount}>
              {bank.bank} ••{bank.last4}
            </div>
          </div>
        </div>
      </div>
      <CommonInputText
        id="pamt"
        label="Amount paid"
        required
        error={fieldErrors.pamt}
        type="number"
        inputMode="decimal"
        step="0.01"
        min="0.01"
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
      />
      <CommonInputText
        id="utr"
        label="UTR or transaction ID"
        required
        error={fieldErrors.utr}
        className="font-mono"
        autoComplete="off"
        value={utrNumber}
        onChange={(e) => setUtrNumber(e.target.value)}
      />
      <Fld id="pmd" group req label="Payment mode" err={fieldErrors.pmode}>
        <Radios
          name="pmode"
          labelledBy="pmd-lab"
          value={mode}
          options={[
            ['NEFT', 'NEFT'],
            ['RTGS', 'RTGS'],
            ['UPI', 'UPI'],
          ]}
          onChange={setMode}
        />
      </Fld>
      <Fld id="paidon" label="Paid on" req err={fieldErrors.paidon}>
        <DatePick
          id="paidon"
          label="Paid on"
          value={paidOn}
          max={TODAY}
          min={request.decidedOn}
          onChange={setPaidOn}
        />
      </Fld>
      <Fld id="adv" group req label="Payment advice" err={fieldErrors.adv}>
        <label data-slot="file" className={FILE_BOX.base} htmlFor="adv">
          <Ic n="upload" />
          <div>
            <div className={FILE_BOX.name}>
              {advice || "Attach the bank's payment advice"}
            </div>
            <div className={TEXT.sub}>
              {payment ? 'Choose a file to replace it · ' : ''}PDF, JPG or PNG
            </div>
          </div>
          <input
            id="adv"
            type="file"
            accept=".pdf,.jpg,.jpeg,.png"
            onChange={(e) => {
              setFile(e.target.files?.[0] ?? null);
              setFieldErrors((prev) => ({ ...prev, adv: undefined }));
            }}
          />
        </label>
      </Fld>
    </ApDrawer>
  );
}
