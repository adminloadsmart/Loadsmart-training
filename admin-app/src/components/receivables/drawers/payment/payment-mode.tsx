'use client';

import * as React from 'react';
import { upload } from '@/components/receivables/model/api';
import { getApiErrorMessage } from '@/lib/api/getApiErrorMessage';
import type { ArMode, ArPaymentBody } from '@/types/ar-api';
import {
  days,
  iso,
  MODES,
  pdate,
  TODAY,
} from '@/components/receivables/model/util';
import {
  Check,
  FileInput,
  G2,
  MLine,
  Note,
  opts,
  useForm,
} from '@/components/receivables/ui';

export { Foot } from '@/components/receivables/ui';
import { CommonFormField } from '@/components/admin/ui/CommonFormField';
import { Input } from '@/components/admin/ui/Input';
import { CommonDropdown } from '@/components/admin/ui/CommonDropdown';

export const MODE_INIT = {
  mode: 'NEFT',
  from: 'Company account',
  modeOther: '',
  utr: '',
  chequeNumber: '',
  chequeBank: '',
  chequeDate: iso(TODAY),
};

export type ModeKey = keyof typeof MODE_INIT;

// Any form that contains the mode fields (method syntax keeps it assignable).
export type ModeForm = {
  v: typeof MODE_INIT;
  err: Record<string, string>;
  set(k: ModeKey): (x: string) => void;
  input(k: ModeKey): ReturnType<ReturnType<typeof useForm>['input']>;
  select(k: ModeKey): ReturnType<ReturnType<typeof useForm>['select']>;
};

export function modeErrors(values: typeof MODE_INIT) {
  const errors: Record<string, string> = {};
  if (values.mode === 'Other' && !values.modeOther)
    errors.modeOther = 'Describe how it was paid';
  if (values.mode === 'Cheque') {
    const parsedDate = pdate(values.chequeDate);
    if (!/^\d{6}$/.test(values.chequeNumber))
      errors.chequeNumber = 'Cheque numbers have 6 digits';
    if (!values.chequeBank) errors.chequeBank = 'Enter the bank';
    if (!parsedDate) errors.chequeDate = 'Enter the cheque date';
    else if (days(TODAY, parsedDate) > 0)
      errors.chequeDate =
        'A post-dated cheque can be recorded on or after its date';
  } else if (!/^[A-Za-z0-9]{6,}$/.test(values.utr.trim()))
    errors.utr =
      'Enter the UTR or transaction ID (at least 6 letters or digits)';
  return errors;
}

/** The mode fields as the API takes them; the proof is uploaded first. */
export async function paymentBody(
  values: typeof MODE_INIT,
  proof: File | null,
  fallbackProofKey?: string | null
): Promise<
  Pick<
    ArPaymentBody,
    | 'mode'
    | 'modeNote'
    | 'paidFrom'
    | 'utrReference'
    | 'cheque'
    | 'proofFileKey'
  >
> {
  const isCheque = values.mode === 'Cheque';
  return {
    mode: values.mode.toLowerCase() as ArMode,
    modeNote: values.mode === 'Other' ? values.modeOther : undefined,
    paidFrom: values.from,
    utrReference: isCheque ? undefined : values.utr.trim(),
    cheque: isCheque
      ? {
          number: values.chequeNumber,
          bank: values.chequeBank,
          date: values.chequeDate,
        }
      : undefined,
    proofFileKey: proof
      ? await upload(proof, 'loads/payment-proof')
      : (fallbackProofKey ?? undefined),
  };
}

export function ModeFields({
  form,
  cheque,
  onProof,
}: {
  form: ModeForm;
  cheque: boolean;
  onProof: (x: File | null) => void;
}) {
  const mode = form.v.mode;
  return (
    <>
      <div className={G2}>
        <CommonFormField label="Mode" required>
          <CommonDropdown
            options={opts(cheque ? MODES : MODES.filter((x) => x !== 'Cheque'))}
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
      {mode === 'Other' && (
        <CommonFormField
          label="Describe the mode"
          required
          error={form.err.modeOther}
        >
          <Input {...form.input('modeOther')} />
        </CommonFormField>
      )}
      {mode === 'Cheque' ? (
        <div className={G2}>
          <CommonFormField
            label="Cheque number"
            required
            error={form.err.chequeNumber}
          >
            <Input
              inputMode="numeric"
              maxLength={6}
              {...form.input('chequeNumber')}
            />
          </CommonFormField>
          <CommonFormField
            label="Bank and branch"
            required
            error={form.err.chequeBank}
          >
            <Input {...form.input('chequeBank')} />
          </CommonFormField>
          <CommonFormField
            label="Cheque date"
            required
            error={form.err.chequeDate}
          >
            <Input type="date" {...form.input('chequeDate')} />
          </CommonFormField>
        </div>
      ) : (
        <CommonFormField
          label="UTR or transaction ID"
          required
          error={form.err.utr}
        >
          <Input
            placeholder="e.g. HDFCR52026120500417"
            autoComplete="off"
            {...form.input('utr')}
          />
        </CommonFormField>
      )}
      <CommonFormField label="Proof (optional)">
        <FileInput accept=".pdf,.jpg,.jpeg,.png" onFile={onProof} />
      </CommonFormField>
    </>
  );
}

// The server refuses a UTR already on another ticket until the person confirms it is a
// different payment.
export function useDuplicate() {
  const [used, setUsed] = React.useState(false);
  const [confirmed, setOk] = React.useState(false);
  const guard = async (change: () => Promise<unknown>) => {
    try {
      await change();
    } catch (error) {
      if (getApiErrorMessage(error as never).includes('UTR is already'))
        setUsed(true);
      throw error;
    }
  };
  const warning = (extra = '') =>
    used && (
      <Note kind="warn">
        This UTR is already recorded on another ticket.{extra && ' ' + extra}
        <div className="mt-[8px]">
          <Check checked={confirmed} onChange={setOk}>
            It is a different payment, record it anyway
          </Check>
        </div>
      </Note>
    );
  return { guard, warning, confirmed };
}

export function Calc({
  rows,
  total,
  after,
}: {
  rows: [string, string][];
  total: [string, string];
  after?: [string, string][];
}) {
  return (
    <div className="rounded-[15px] border border-[#e8edf4] bg-white p-[20px] shadow-[0_1px_2px_rgba(17,24,39,0.05),0_5.4px_18px_-6px_rgba(30,58,138,0.08)]">
      {rows.map(([label, value]) => (
        <MLine key={label} a={label} b={value} />
      ))}
      <MLine a={total[0]} b={total[1]} tot />
      {after?.map(([label, value], index) => (
        <MLine
          key={label}
          a={label}
          b={value}
          tot={index === after.length - 1}
        />
      ))}
    </div>
  );
}
