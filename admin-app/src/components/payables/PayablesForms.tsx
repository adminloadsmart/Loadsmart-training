'use client';

import * as React from 'react';
import { FileCheck, Info, X } from 'lucide-react';
import { toast } from 'sonner';

import { CommonButton } from '@/components/admin/ui/CommonButton';
import { CommonDropdown } from '@/components/admin/ui/CommonDropdown';
import { CommonInputText } from '@/components/admin/ui/CommonInputText';
import { CommonSideDrawer } from '@/components/admin/ui/CommonSideDrawer';
import { Label } from '@/components/admin/ui/Label';
import { FIELD_LABEL_CLASSES } from '@/data/payables-data';
import { usePresignedUpload } from '@/hooks/usePresignedUpload';
import { todayIso } from '@/lib/date';
import { formatInr } from '@/lib/utils';
import type {
  FormDrawerProps,
  InfoNoteProps,
  LabeledDropdownProps,
  RecordPaymentDrawerProps,
  RequestBalanceDrawerProps,
} from '@/types/components/payables';

// Figma "Request carrier balance" and "Record carrier payment" side drawers.

export function InfoNote({ children }: InfoNoteProps) {
  return (
    <p className="flex gap-2 rounded-xl border border-blue-100 bg-[#EAF1FE] px-4 py-3 text-[12.5px] text-[#1E3A8A] sm:col-span-2">
      <Info className="mt-0.5 size-4 shrink-0" />
      {children}
    </p>
  );
}

/** A required dropdown with the drawers' label style. */
export function LabeledDropdown({
  label,
  value,
  options,
  placeholder,
  onChange,
  className,
}: LabeledDropdownProps) {
  return (
    <div className={`flex flex-col gap-1.5 ${className ?? ''}`}>
      <Label className={FIELD_LABEL_CLASSES}>
        {label} <span className="text-destructive">*</span>
      </Label>
      <CommonDropdown
        ariaLabel={label}
        value={value}
        placeholder={placeholder}
        options={options}
        onValueChange={onChange}
      />
    </div>
  );
}

/** The grey "Expected receipt" box at the top of the receipt drawers. */

export function FormDrawer({
  open,
  title,
  subtitle,
  submitLabel,
  canSubmit,
  onClose,
  onSubmit,
  children,
}: FormDrawerProps) {
  return (
    <CommonSideDrawer
      open={open}
      onClose={onClose}
      className="flex flex-col"
      title={title}
      subtitle={subtitle}
    >
      <div className="grid grid-cols-1 gap-4 border-t border-border px-5 py-5 sm:grid-cols-2">
        {children}
      </div>
      <div className="sticky bottom-0 mt-auto flex justify-end gap-2 border-t border-border bg-card px-5 py-4">
        <CommonButton
          variant="outline"
          size="lg"
          label="Cancel"
          onClick={onClose}
        />
        <CommonButton
          size="lg"
          label={submitLabel}
          disabled={!canSubmit}
          onClick={onSubmit}
        />
      </div>
    </CommonSideDrawer>
  );
}

export function RequestBalanceDrawer({
  record,
  preview,
  saving,
  onClose,
  onSubmit,
}: RequestBalanceDrawerProps) {
  // The backend suggests a balance; Super Admin can adjust it before raising the request.
  const holds = preview?.holds ?? [];
  const amount = (value: number | undefined) =>
    value === undefined ? '' : String(value);

  const [amountText, setAmountText] = React.useState('');
  const [deductionText, setDeductionText] = React.useState('');
  // The drawer only opens once its preview has loaded, so re-seed the editable fields
  // whenever a different load's drawer opens (React's "adjust state during render" pattern —
  // https://react.dev/learn/you-might-not-need-an-effect#adjusting-some-state-when-a-prop-changes).
  const [openFor, setOpenFor] = React.useState<string | null>(null);
  if (record && record.loadId !== openFor) {
    setOpenFor(record.loadId);
    setAmountText(amount(preview?.amounts.net));
    setDeductionText(amount(preview?.amounts.deductions));
  }

  const parsedAmount = Number(amountText);
  const parsedDeduction = Number(deductionText);
  const valuesValid =
    amountText !== '' &&
    deductionText !== '' &&
    Number.isFinite(parsedAmount) &&
    Number.isFinite(parsedDeduction);

  return (
    <FormDrawer
      open={record !== null}
      title="Request carrier balance"
      subtitle={record?.loadNo}
      submitLabel="Raise balance request"
      canSubmit={Boolean(preview) && !holds.length && !saving && valuesValid}
      onClose={onClose}
      onSubmit={() =>
        onSubmit({ amount: parsedAmount, deduction: parsedDeduction })
      }
    >
      <CommonInputText
        id="balance-amount"
        label="Balance amount after deductions (₹)"
        labelClassName={FIELD_LABEL_CLASSES}
        required
        type="number"
        value={amountText}
        onChange={(event) => setAmountText(event.target.value)}
      />
      <CommonInputText
        id="balance-deduction"
        label="Agreed deduction (₹)"
        labelClassName={FIELD_LABEL_CLASSES}
        required
        type="number"
        value={deductionText}
        onChange={(event) => setDeductionText(event.target.value)}
      />
      {holds.length ? (
        <p className="rounded-xl border border-amber-200 bg-[#FEF3E2] px-4 py-3 text-[12.5px] text-[#92400E] sm:col-span-2">
          On hold: {holds.join('; ')}.
        </p>
      ) : null}
      <InfoNote>
        The balance request goes to Super Admin for approval before Payables
        records the transfer.
      </InfoNote>
    </FormDrawer>
  );
}

export function RecordPaymentDrawer({
  request,
  saving,
  onClose,
  onSave,
}: RecordPaymentDrawerProps) {
  const [utr, setUtr] = React.useState('');
  const [paidOn, setPaidOn] = React.useState(todayIso);
  const [proof, setProof] = React.useState<File | null>(null);
  const { upload, isUploading } = usePresignedUpload();

  async function submit() {
    let proofFileKey: string | undefined;
    if (proof) {
      try {
        proofFileKey = (await upload(proof, 'loads/payment-proof')).key;
      } catch (failure) {
        toast.error((failure as Error).message || 'Could not upload the file');
        return;
      }
    }
    onSave(utr.trim().toUpperCase(), proofFileKey);
  }

  return (
    <FormDrawer
      open={request !== null}
      title="Record carrier payment"
      subtitle={request ? `${request.id} · ${formatInr(request.net)}` : ''}
      submitLabel={isUploading ? 'Uploading…' : 'Save payment proof'}
      canSubmit={Boolean(utr.trim()) && !saving && !isUploading}
      onClose={onClose}
      onSubmit={submit}
    >
      <CommonInputText
        id="payment-utr"
        label="UTR / transaction reference"
        labelClassName={FIELD_LABEL_CLASSES}
        required
        placeholder="e.g. UTR001"
        value={utr}
        onChange={(event) => setUtr(event.target.value)}
      />
      <CommonInputText
        id="payment-paid-on"
        label="Paid on"
        labelClassName={FIELD_LABEL_CLASSES}
        type="date"
        value={paidOn}
        onChange={(event) => setPaidOn(event.target.value)}
      />
      <CommonInputText
        key={proof ? 'has-file' : 'no-file'}
        id="payment-proof"
        label="Payment advice / proof"
        labelClassName={FIELD_LABEL_CLASSES}
        wrapperClassName="sm:col-span-2"
        type="file"
        accept="image/png,image/jpeg"
        onChange={(event) => setProof(event.target.files?.[0] ?? null)}
      />
      {proof ? (
        <p className="flex items-center gap-1.5 text-[12px] text-muted-foreground sm:col-span-2">
          <FileCheck className="size-3.5 shrink-0 text-emerald-600" />
          <span className="truncate">{proof.name}</span>
          <span className="shrink-0">attached</span>
          <CommonButton
            variant="ghost"
            size="xs"
            label={
              <>
                <X className="size-3.5" />
                Remove
              </>
            }
            onClick={() => setProof(null)}
            className="ml-auto h-auto min-h-0 rounded px-1 py-0 text-[11.5px] font-semibold"
          />
        </p>
      ) : null}
      <InfoNote>
        The UTR and the proof (PNG or JPG, up to 5 MB) are saved. The paid date
        is set when you save.
      </InfoNote>
    </FormDrawer>
  );
}
