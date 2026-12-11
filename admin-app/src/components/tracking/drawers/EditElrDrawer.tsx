'use client';

import * as React from 'react';
import { toast } from 'sonner';

import {
  TrackingCancelButton,
  TrackingDrawer,
  TrackingField,
  TrackingPrimaryButton,
  TrackingRadioCards,
} from '@/components/tracking/ui/TrackingDrawer';
import { getApiErrorMessage } from '@/lib/api/getApiErrorMessage';
import { useEditLoadElrMutation } from '@/store/api/loadsmartOpsApi';
import type { EditElrBody } from '@/types/loadsmart-ops';
import { FIELD, INPUT_CLASSES, LAYOUT } from '@/data/console-ui';

type Reason = EditElrBody['reason'];

const REASONS: ReadonlyArray<{ value: Reason; label: string }> = [
  { value: 'wrong_details', label: 'Wrong details' },
  { value: 'driver_replaced', label: 'Driver replaced' },
  { value: 'relief_driver', label: 'Relief driver' },
  { value: 'transhipment', label: 'Transhipment' },
];
const DRIVER_REASONS = new Set<Reason>(['driver_replaced', 'relief_driver']);

/** Edit e-LR — a new PDF under the same number, with the reason recorded in its history. */
export function EditElrDrawer({
  loadId,
  elrNumber,
  onClose,
}: {
  loadId: string;
  elrNumber: string;
  onClose: () => void;
}) {
  const [reason, setReason] = React.useState<Reason | ''>('');
  const [packages, setPackages] = React.useState('');
  const [sealNumber, setSealNumber] = React.useState('');
  const [driverName, setDriverName] = React.useState('');
  const [driverMobile, setDriverMobile] = React.useState('');
  const [note, setNote] = React.useState('');
  const [submitted, setSubmitted] = React.useState(false);
  const [editElr, { isLoading }] = useEditLoadElrMutation();

  const driverReason = reason !== '' && DRIVER_REASONS.has(reason);
  const errors = {
    reason: reason ? undefined : 'Choose why the e-LR changes.',
    driverMobile:
      driverMobile && !/^\d{10}$/.test(driverMobile)
        ? 'Enter a 10 digit number.'
        : undefined,
    driver:
      driverReason && !driverName.trim() && !driverMobile
        ? "Enter the new driver's name or mobile. At least one is needed."
        : undefined,
    nothing:
      reason &&
      !driverReason &&
      !packages &&
      !sealNumber.trim() &&
      !driverName.trim() &&
      !driverMobile
        ? 'Change at least one detail.'
        : undefined,
  };
  const show = (key: keyof typeof errors) =>
    submitted ? errors[key] : undefined;

  const handleSave = async () => {
    setSubmitted(true);
    if (!reason || Object.values(errors).some(Boolean)) return;
    try {
      await editElr({
        loadId,
        body: {
          reason,
          ...(note.trim() ? { note: note.trim() } : {}),
          ...(packages ? { packages: Number(packages) } : {}),
          ...(sealNumber.trim() ? { sealNumber: sealNumber.trim() } : {}),
          ...(driverName.trim() ? { driverName: driverName.trim() } : {}),
          ...(driverMobile ? { driverMobile } : {}),
        },
      }).unwrap();
      toast.success('e-LR updated', {
        description: `A new version of ${elrNumber} is ready.`,
      });
      onClose();
    } catch (error) {
      toast.error('Could not update the e-LR', {
        description: getApiErrorMessage(error),
      });
    }
  };

  return (
    <TrackingDrawer
      open
      onClose={onClose}
      title="Edit e-LR"
      subtitle={`${elrNumber} · makes a new version under the same number`}
      footer={
        <>
          <TrackingCancelButton onClick={onClose} />
          <TrackingPrimaryButton onClick={handleSave} disabled={isLoading}>
            {isLoading ? 'Saving…' : 'Save new version'}
          </TrackingPrimaryButton>
        </>
      }
    >
      <TrackingField label="Reason" required error={show('reason')}>
        <TrackingRadioCards
          name="elr-reason"
          label="Reason"
          options={REASONS}
          value={reason}
          onChange={setReason}
        />
      </TrackingField>
      <div className={LAYOUT.twoColumns}>
        <TrackingField id="elr-packages" label="Number of packages">
          <input
            id="elr-packages"
            inputMode="numeric"
            value={packages}
            onChange={(event) =>
              setPackages(event.target.value.replace(/\D/g, '').slice(0, 6))
            }
            className={INPUT_CLASSES}
          />
        </TrackingField>
        <TrackingField id="elr-seal" label="Seal number">
          <input
            id="elr-seal"
            value={sealNumber}
            maxLength={50}
            onChange={(event) => setSealNumber(event.target.value)}
            className={INPUT_CLASSES}
          />
        </TrackingField>
        <TrackingField
          id="elr-driver-name"
          label="Driver name"
          error={show('driver')}
        >
          <input
            id="elr-driver-name"
            value={driverName}
            maxLength={150}
            onChange={(event) => setDriverName(event.target.value)}
            className={INPUT_CLASSES}
          />
        </TrackingField>
        {/* "Name or mobile" marks both fields; its message shows once, under the name. */}
        <TrackingField
          id="elr-driver-mobile"
          label="Driver mobile"
          error={show('driverMobile')}
          className={show('driver') ? FIELD.invalid : undefined}
        >
          <input
            id="elr-driver-mobile"
            type="tel"
            inputMode="numeric"
            value={driverMobile}
            onChange={(event) =>
              setDriverMobile(
                event.target.value.replace(/\D/g, '').slice(0, 10)
              )
            }
            aria-invalid={Boolean(show('driverMobile') || show('driver'))}
            className={INPUT_CLASSES}
          />
        </TrackingField>
      </div>
      <TrackingField
        id="elr-note"
        label="Note"
        hint="Leave a field empty to keep it as it is. The truck number can't change on an e-LR."
        error={show('nothing')}
      >
        <textarea
          id="elr-note"
          value={note}
          maxLength={500}
          onChange={(event) => setNote(event.target.value)}
          className={INPUT_CLASSES}
        />
      </TrackingField>
    </TrackingDrawer>
  );
}
