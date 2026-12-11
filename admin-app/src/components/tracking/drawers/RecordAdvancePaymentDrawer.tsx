'use client';

import * as React from 'react';
import { toast } from 'sonner';

import { CommonSkeleton } from '@/components/admin/ui/CommonSkeleton';
import {
  TrackingCancelButton,
  TrackingDrawer,
  TrackingField,
  TrackingFileBox,
  TrackingPrimaryButton,
  TrackingRadioCards,
} from '@/components/tracking/ui/TrackingDrawer';
import {
  TRACKING_BOX_CLASSES,
  TRACKING_SECTION_LABEL_CLASSES,
} from '@/data/tracking-ui';
import { usePresignedUpload } from '@/hooks/usePresignedUpload';
import { getApiErrorMessage } from '@/lib/api/getApiErrorMessage';
import { cn, formatInr } from '@/lib/utils';
import { useRecordChargePaymentMutation } from '@/store/api/loadsmartOpsApi';
import { useRecordPartnerPaymentMutation } from '@/store/api/payablesApi';
import type { TrackingDrawerProps } from '@/types/components/tracking';
import { INPUT_CLASSES } from '@/data/console-ui';

type PayMode = 'neft' | 'upi' | 'rtgs';

const MODES: ReadonlyArray<{ value: PayMode; label: string }> = [
  { value: 'neft', label: 'NEFT' },
  { value: 'upi', label: 'UPI' },
  { value: 'rtgs', label: 'RTGS' },
];

/** A UPI reference is 12 digits; a NEFT or RTGS UTR is 16 to 22 letters and digits. */
const utrError = (mode: PayMode, utr: string): string | null => {
  if (!utr) return 'Enter the UTR';
  if (mode === 'upi')
    return /^\d{12}$/.test(utr) ? null : 'A UPI reference is 12 digits';
  return /^[A-Z0-9]{16,22}$/.test(utr)
    ? null
    : `A ${mode.toUpperCase()} UTR is 16 to 22 letters and digits`;
};

/**
 * "Record advance payment" — Tracking records the broker advance Super Admin approved as paid:
 * the mode, the UTR and the payment proof. The truck can then leave the loading point.
 */
export function RecordAdvancePaymentDrawer({
  detail,
  open,
  onClose,
  chargeId,
}: TrackingDrawerProps & {
  /** Records this charge paid now instead of the advance. */
  chargeId?: string;
}) {
  const { load, advance } = detail;
  const charge = chargeId
    ? detail.charges.find((item) => item.id === chargeId)
    : undefined;
  // What is to be paid: the charge as approved (no TDS), or the advance net of TDS.
  const due = chargeId ? charge?.amount : advance?.net;
  const [mode, setMode] = React.useState<PayMode>('neft');
  const [utr, setUtr] = React.useState('');
  const [proof, setProof] = React.useState<File | null>(null);
  const [tried, setTried] = React.useState(false);
  const { upload, isUploading } = usePresignedUpload();
  const [recordPayment, { isLoading: savingAdvance }] =
    useRecordPartnerPaymentMutation();
  const [recordCharge, { isLoading: savingCharge }] =
    useRecordChargePaymentMutation();
  const saving = savingAdvance || savingCharge;

  const cleanUtr = utr.trim().toUpperCase();
  const utrProblem = utrError(mode, cleanUtr);
  const busy = saving || isUploading;
  const tdsPercent =
    advance && advance.gross
      ? Math.round((advance.tds / advance.gross) * 1000) / 10
      : 0;

  const submit = async () => {
    setTried(true);
    if (due === undefined || utrProblem || !proof) return;
    let proofFileKey: string;
    try {
      proofFileKey = (await upload(proof, 'loads/payment-proof')).key;
    } catch (failure) {
      toast.error('Could not upload the proof', {
        description: getApiErrorMessage(failure),
      });
      return;
    }
    try {
      const payment = {
        loadId: load.id,
        utrReference: cleanUtr,
        proofFileKey,
        amount: due,
        mode,
      };
      if (chargeId) {
        await recordCharge({ ...payment, chargeId }).unwrap();
        toast.success('Charge payment recorded');
      } else {
        await recordPayment({ ...payment, type: 'advance' }).unwrap();
        toast.success('Advance payment recorded', {
          description: 'The truck can leave the loading point.',
        });
      }
      onClose();
    } catch (saveError) {
      toast.error('Could not record the payment', {
        description: getApiErrorMessage(saveError),
      });
    }
  };

  return (
    <TrackingDrawer
      open={open}
      onClose={onClose}
      title={chargeId ? 'Record charge payment' : 'Record advance payment'}
      subtitle={[
        detail.elrNumber ?? load.loadNo,
        load.broker,
        chargeId ? charge?.label : advance?.number,
      ]
        .filter(Boolean)
        .join(' · ')}
      footer={
        <>
          <TrackingCancelButton onClick={onClose} />
          <TrackingPrimaryButton
            disabled={busy || due === undefined}
            onClick={() => void submit()}
          >
            {isUploading ? 'Uploading…' : saving ? 'Saving…' : 'Record payment'}
          </TrackingPrimaryButton>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <section className={cn(TRACKING_BOX_CLASSES, 'bg-muted/30')}>
          <h4 className={TRACKING_SECTION_LABEL_CLASSES}>
            {chargeId ? 'Approved charge' : 'Approved advance'}
          </h4>
          {chargeId && charge ? (
            <dl className="mt-3 flex justify-between gap-3 text-[12.5px] tabular-nums">
              <dt className="font-semibold">Amount to pay</dt>
              <dd className="font-bold">{formatInr(charge.amount)}</dd>
            </dl>
          ) : advance ? (
            <dl className="mt-3 flex flex-col gap-2 text-[12.5px] tabular-nums">
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Advance approved</dt>
                <dd className="font-semibold">{formatInr(advance.gross)}</dd>
              </div>
              <div className="flex justify-between gap-3 text-red-600">
                <dt>TDS {tdsPercent ? `${tdsPercent}%` : ''}</dt>
                <dd className="font-semibold">- {formatInr(advance.tds)}</dd>
              </div>
              <div className="flex justify-between gap-3 border-t border-border pt-2">
                <dt className="font-semibold">Amount to pay</dt>
                <dd className="font-bold">{formatInr(advance.net)}</dd>
              </div>
            </dl>
          ) : (
            <div className="mt-3 flex flex-col gap-2.5" role="status">
              <span className="sr-only">Loading the advance</span>
              <CommonSkeleton className="h-3.5 w-[70%]" />
              <CommonSkeleton className="h-3.5 w-[55%]" />
              <CommonSkeleton className="h-4 w-[80%]" />
            </div>
          )}
        </section>

        <TrackingField label="Payment mode" required>
          <TrackingRadioCards
            name="advance-mode"
            label="Payment mode"
            options={MODES}
            value={mode}
            onChange={setMode}
          />
        </TrackingField>

        <TrackingField
          id="advance-utr"
          label="UTR"
          required
          hint={
            mode === 'upi'
              ? '12 digits'
              : '16 to 22 letters and digits, from the bank'
          }
          error={tried && utrProblem ? utrProblem : undefined}
        >
          <input
            id="advance-utr"
            className={INPUT_CLASSES}
            value={utr}
            maxLength={22}
            placeholder={
              mode === 'upi' ? '412345678901' : 'HDFCN52026120812345'
            }
            onChange={(event) => setUtr(event.target.value)}
          />
        </TrackingField>

        <TrackingField
          id="advance-proof"
          label="Proof of payment"
          required
          error={tried && !proof ? 'Attach the payment proof' : undefined}
        >
          <TrackingFileBox
            id="advance-proof"
            file={proof}
            accept="application/pdf,image/png,image/jpeg"
            onFile={setProof}
            invalid={tried && !proof}
          />
        </TrackingField>
      </div>
    </TrackingDrawer>
  );
}
