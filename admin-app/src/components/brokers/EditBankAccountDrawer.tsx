'use client';

import * as React from 'react';
import { toast } from 'sonner';

import { CommonButton } from '@/components/admin/ui/CommonButton';
import { CommonInputText } from '@/components/admin/ui/CommonInputText';
import { CommonSideDrawer } from '@/components/admin/ui/CommonSideDrawer';
import { getApiErrorMessage } from '@/lib/api/getApiErrorMessage';
import { useUpdateBrokerMutation } from '@/store/api/loadsmartOpsApi';
import type { BrokerBank, BrokerDetail } from '@/types/loadsmart-ops';

type Props = {
  broker: BrokerDetail;
  open: boolean;
  onClose: () => void;
};

type Form = Record<keyof BrokerBank | 'confirmAccountNumber', string>;
type Errors = Partial<Record<keyof Form, string>>;

const toForm = (b: BrokerDetail): Form => ({
  accountName:
    b.bank.accountName ?? (b.bank.accountNumber ? '' : b.contactName),
  bankName: b.bank.bankName ?? '',
  accountNumber: b.bank.accountNumber ?? '',
  confirmAccountNumber: b.bank.accountNumber ?? '',
  ifsc: b.bank.ifsc ?? '',
  upiId: b.bank.upiId ?? '',
});

/** Same rules as the backend (broker.validators.ts → bank). */
function validate(form: Form): Errors {
  const errors: Errors = {};
  const name = form.accountName.trim();
  if (!name) errors.accountName = 'Enter the account holder name.';
  else if (name.length < 3 || !/[A-Za-z]/.test(name))
    errors.accountName = 'Enter the full account holder name.';
  else if (!/^[A-Za-z0-9 .&'(),/-]+$/.test(name))
    errors.accountName = "Use letters, digits, spaces and . & ' ( ) , / -";

  const bank = form.bankName.trim();
  if (!bank) errors.bankName = 'Enter the bank name.';
  else if (bank.length < 2 || !/^[A-Za-z .&()-]+$/.test(bank))
    errors.bankName = 'Use letters, spaces and . & ( ) -';

  if (!form.accountNumber) errors.accountNumber = 'Enter the account number.';
  else if (!/^\d{9,18}$/.test(form.accountNumber))
    errors.accountNumber = 'Account number must be 9–18 digits.';

  if (!form.confirmAccountNumber)
    errors.confirmAccountNumber = 'Re-enter the account number.';
  else if (form.confirmAccountNumber !== form.accountNumber)
    errors.confirmAccountNumber = "Account numbers don't match.";

  if (!form.ifsc) errors.ifsc = 'Enter the IFSC.';
  else if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(form.ifsc))
    errors.ifsc = 'Enter a valid 11-character IFSC, e.g. HDFC0001234.';

  const upi = form.upiId.trim();
  if (upi && !/^[A-Za-z0-9._-]{2,256}@[A-Za-z]{2,64}$/.test(upi))
    errors.upiId = 'Enter a valid UPI ID, e.g. name@okhdfc.';
  return errors;
}

const digitsOnly = (v: string) => v.replace(/\D/g, '');

export function EditBankAccountDrawer({ broker, open, onClose }: Props) {
  const [updateBroker, { isLoading }] = useUpdateBrokerMutation();
  const [form, setForm] = React.useState<Form>(() => toForm(broker));
  const [submitted, setSubmitted] = React.useState(false);
  const isNew = !broker.bank.accountNumber;

  const [wasOpen, setWasOpen] = React.useState(false);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setForm(toForm(broker));
      setSubmitted(false);
    }
  }

  // Errors show after the first Save, then update as the fields change.
  const errors = submitted ? validate(form) : {};
  const set = (key: keyof Form, value: string) =>
    setForm((f) => ({ ...f, [key]: value }));

  const submit = async () => {
    setSubmitted(true);
    if (Object.keys(validate(form)).length > 0) return;
    try {
      await updateBroker({
        brokerId: broker.id,
        body: {
          bank: {
            accountName: form.accountName.trim(),
            bankName: form.bankName.trim(),
            accountNumber: form.accountNumber,
            ifsc: form.ifsc,
            upiId: form.upiId.trim() || null,
          },
        },
      }).unwrap();
      toast.success(isNew ? 'Bank account added' : 'Bank account saved');
      onClose();
    } catch (error) {
      toast.error('Could not save the bank account', {
        description: getApiErrorMessage(error),
      });
    }
  };

  return (
    <CommonSideDrawer
      open={open}
      onClose={onClose}
      title={isNew ? 'Add bank account' : 'Edit bank account'}
      description="Carrier advance and balance payouts go to this account."
      footer={
        <div className="flex w-full justify-end gap-2">
          <CommonButton label="Cancel" variant="outline" onClick={onClose} />
          <CommonButton
            label={isLoading ? 'Saving…' : 'Save bank account'}
            onClick={submit}
            disabled={isLoading}
          />
        </div>
      }
    >
      <div className="flex flex-col gap-5 px-5 pb-5">
        <CommonInputText
          id="bank-account-name"
          label="Account holder name"
          required
          maxLength={150}
          autoComplete="off"
          value={form.accountName}
          error={errors.accountName}
          onChange={(e) => set('accountName', e.target.value)}
        />
        <CommonInputText
          id="bank-name"
          label="Bank name"
          required
          maxLength={100}
          placeholder="e.g. HDFC Bank"
          value={form.bankName}
          error={errors.bankName}
          onChange={(e) => set('bankName', e.target.value)}
        />
        <CommonInputText
          id="bank-account-number"
          label="Account number"
          required
          inputMode="numeric"
          autoComplete="off"
          maxLength={18}
          placeholder="9–18 digits"
          value={form.accountNumber}
          error={errors.accountNumber}
          onChange={(e) => set('accountNumber', digitsOnly(e.target.value))}
        />
        <CommonInputText
          id="bank-account-number-confirm"
          label="Confirm account number"
          required
          inputMode="numeric"
          autoComplete="off"
          maxLength={18}
          value={form.confirmAccountNumber}
          error={errors.confirmAccountNumber}
          onChange={(e) =>
            set('confirmAccountNumber', digitsOnly(e.target.value))
          }
        />
        <CommonInputText
          id="bank-ifsc"
          label="IFSC"
          required
          maxLength={11}
          autoComplete="off"
          placeholder="HDFC0001234"
          value={form.ifsc}
          error={errors.ifsc}
          onChange={(e) =>
            set('ifsc', e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))
          }
        />
        <CommonInputText
          id="bank-upi"
          label="UPI ID"
          maxLength={100}
          autoComplete="off"
          placeholder="name@okhdfc (optional)"
          value={form.upiId}
          error={errors.upiId}
          onChange={(e) => set('upiId', e.target.value.replace(/\s/g, ''))}
        />
      </div>
    </CommonSideDrawer>
  );
}
