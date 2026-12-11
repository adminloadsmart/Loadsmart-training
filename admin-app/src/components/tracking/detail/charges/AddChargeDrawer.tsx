'use client';

import * as React from 'react';
import { toast } from 'sonner';

import {
  TrackingCancelButton,
  TrackingDrawer,
  TrackingField,
  TrackingFileBox,
  TrackingPrimaryButton,
  TrackingRadioCards,
} from '@/components/tracking/ui/TrackingDrawer';
import { CHECK_CARD_CLASSES, INPUT_CLASSES } from '@/data/console-ui';
import {
  CHARGE_PAID_WITH_LABELS,
  CHARGE_REMARK_MAX,
  CHARGE_TYPE_OPTIONS,
} from '@/data/tracking-detail';
import {
  acceptForPurpose,
  validateFileForPurpose,
} from '@/data/upload-policies';
import { usePresignedUpload } from '@/hooks/usePresignedUpload';
import { getApiErrorMessage } from '@/lib/api/getApiErrorMessage';
import { formatInr } from '@/lib/utils';
import {
  useGetPartnerAdvancePreviewQuery,
  useRaiseLoadChargeMutation,
} from '@/store/api/loadsmartOpsApi';
import type { ChargePaidWith, RaiseChargeBody } from '@/types/loadsmart-ops';

/** "Add a charge": head, amount, how the broker gets it, proof and a remark. It goes to the
 *  shipper (or is approved on their behalf after a call), then Super Admin checks it. */
export function AddChargeDrawer({
  loadId,
  reference,
  onClose,
}: {
  loadId: string;
  reference: string;
  onClose: () => void;
}) {
  const [head, setHead] = React.useState('');
  const [amount, setAmount] = React.useState('');
  const [remark, setRemark] = React.useState('');
  const [proof, setProof] = React.useState<File | null>(null);
  const [paidWith, setPaidWith] = React.useState<ChargePaidWith | ''>('');
  const [onBehalf, setOnBehalf] = React.useState(false);
  const [submitted, setSubmitted] = React.useState(false);
  const { upload, isUploading } = usePresignedUpload();
  const [raiseCharge, { isLoading: isRaising }] = useRaiseLoadChargeMutation();
  // Before the advance is approved or paid a charge can ride with it; after, with the balance.
  const preview = useGetPartnerAdvancePreviewQuery(loadId);
  const paidWithOptions = (
    preview.data?.chargePaidWithOptions ?? ['now', 'advance', 'balance']
  ).map((option) => ({
    value: option,
    label: CHARGE_PAID_WITH_LABELS[option],
  }));

  const value = Number(amount) || 0;
  const errors = {
    head: head ? undefined : 'Choose the charge head.',
    amount: value > 0 ? undefined : 'Enter the amount.',
    paidWith: paidWith ? undefined : 'Choose how the broker gets it.',
    remark: head === 'other' && !remark.trim() ? 'Name the charge.' : undefined,
  };
  const show = (key: keyof typeof errors) =>
    submitted ? errors[key] : undefined;

  const pickProof = (file: File | null) => {
    if (!file) return setProof(null);
    const error = validateFileForPurpose(file, 'loads/charge-proof');
    if (error) {
      toast.error('Proof not accepted', { description: error });
      return;
    }
    setProof(file);
  };

  const save = async () => {
    setSubmitted(true);
    if (Object.values(errors).some(Boolean) || !paidWith) return;
    try {
      const proofFileKey = proof
        ? (await upload(proof, 'loads/charge-proof')).key
        : undefined;
      await raiseCharge({
        loadId,
        body: {
          head: head as RaiseChargeBody['head'],
          amount: value,
          ...(remark.trim() ? { remark: remark.trim() } : {}),
          ...(proofFileKey ? { proofFileKey } : {}),
          paidWith,
          ...(onBehalf ? { approveOnBehalf: true } : {}),
        },
      }).unwrap();
      toast.success('Charge added', {
        description: onBehalf
          ? `${formatInr(value)} approved for the shipper; Super Admin checks it next.`
          : `${formatInr(value)} sent to the shipper for approval.`,
      });
      onClose();
    } catch (error) {
      toast.error('Could not add the charge', {
        description: getApiErrorMessage(error),
      });
    }
  };

  return (
    <TrackingDrawer
      open
      onClose={onClose}
      title="Add a charge"
      subtitle={`${reference} · every charge needs the shipper's approval`}
      footer={
        <>
          <TrackingCancelButton onClick={onClose} />
          <TrackingPrimaryButton
            onClick={() => void save()}
            disabled={isRaising || isUploading}
          >
            {isRaising || isUploading
              ? 'Sending…'
              : onBehalf
                ? 'Approve and send to Super Admin'
                : 'Send to shipper'}
          </TrackingPrimaryButton>
        </>
      }
    >
      <TrackingField
        id="charge-head"
        label="Charge head"
        required
        error={show('head')}
      >
        <select
          id="charge-head"
          value={head}
          onChange={(event) => setHead(event.target.value)}
          aria-invalid={Boolean(show('head'))}
          className={INPUT_CLASSES}
        >
          <option value="">Choose</option>
          {CHARGE_TYPE_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label.replace(' (remark required)', '')}
            </option>
          ))}
        </select>
      </TrackingField>
      <TrackingField
        id="charge-amount"
        label="Amount (₹)"
        required
        error={show('amount')}
      >
        <input
          id="charge-amount"
          type="text"
          inputMode="numeric"
          value={amount}
          onChange={(event) => setAmount(event.target.value.replace(/\D/g, ''))}
          aria-invalid={Boolean(show('amount'))}
          className={INPUT_CLASSES}
        />
      </TrackingField>
      <TrackingField
        label="Paid with"
        required
        hint={
          preview.isError
            ? undefined
            : 'Paid now goes to the broker on its own; the others are added to that payment.'
        }
        error={
          show('paidWith') ??
          (preview.isError ? getApiErrorMessage(preview.error) : undefined)
        }
      >
        <TrackingRadioCards
          name="charge-paid-with"
          label="Paid with"
          options={paidWithOptions}
          value={paidWith}
          onChange={setPaidWith}
        />
      </TrackingField>
      <TrackingField label="Proof" hint="Optional. Drivers often pay cash.">
        <TrackingFileBox
          id="charge-proof"
          file={proof}
          accept={acceptForPurpose('loads/charge-proof')}
          onFile={pickProof}
        />
      </TrackingField>
      <TrackingField
        id="charge-remark"
        label={head === 'other' ? 'Charge name' : 'Remark'}
        required={head === 'other'}
        error={show('remark')}
      >
        <textarea
          id="charge-remark"
          value={remark}
          maxLength={CHARGE_REMARK_MAX}
          onChange={(event) => setRemark(event.target.value)}
          placeholder={head === 'other' ? 'What the charge is for' : 'Optional'}
          className={INPUT_CLASSES}
        />
      </TrackingField>
      <label className={CHECK_CARD_CLASSES}>
        <input
          type="checkbox"
          checked={onBehalf}
          onChange={(event) => setOnBehalf(event.target.checked)}
        />
        <span>
          <b>The shipper approved this on a call</b>
          <br />
          Approve it for them now. It goes straight to Super Admin to check.
        </span>
      </label>
    </TrackingDrawer>
  );
}
