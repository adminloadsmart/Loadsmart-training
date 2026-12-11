'use client';

import * as React from 'react';
import { AlertTriangle, Clock } from 'lucide-react';
import { toast } from 'sonner';

import {
  TrackingCancelButton,
  TrackingDrawer,
  TrackingField,
  TrackingFileBox,
  TrackingPrimaryButton,
  TrackingRadioCards,
} from '@/components/tracking/ui/TrackingDrawer';
import { ALERT, INPUT_CLASSES, LAYOUT } from '@/data/console-ui';
import { DELIVERY_ISSUE_OPTIONS } from '@/data/tracking-detail';
import { acceptForPurpose } from '@/data/upload-policies';
import { usePresignedUpload } from '@/hooks/usePresignedUpload';
import { getApiErrorMessage } from '@/lib/api/getApiErrorMessage';
import { cn, formatInr } from '@/lib/utils';
import { useUploadLoadPodMutation } from '@/store/api/loadsmartOpsApi';
import type { DeliveryIssue, PodFile } from '@/types/components/tracking';

/** "Upload POD": front and back, and how it was delivered. Sends the load to Payables and Receivables. */
export function UploadPodDrawer({
  loadId,
  reference,
  existing,
  pendingCharges = [],
  onClose,
}: {
  loadId: string;
  reference: string;
  existing: { front?: PodFile; back?: PodFile };
  /** Charges still waiting for approval — shown as a reminder before the POD is saved. */
  pendingCharges?: { label: string; amount: number; waitingOn: string }[];
  onClose: () => void;
}) {
  const [front, setFront] = React.useState<File | null>(null);
  const [back, setBack] = React.useState<File | null>(null);
  const [outcome, setOutcome] = React.useState<'clean' | 'issues' | ''>('');
  const [issue, setIssue] = React.useState<DeliveryIssue | ''>('');
  const [noted, setNoted] = React.useState('');
  const [submitted, setSubmitted] = React.useState(false);
  const { upload, isUploading } = usePresignedUpload();
  const [uploadPod, { isLoading }] = useUploadLoadPodMutation();

  const errors = {
    front: !front && !existing.front ? 'Attach the POD front.' : undefined,
    back: !back && !existing.back ? 'Attach the POD back.' : undefined,
    outcome: !outcome ? 'Choose with or without issues.' : undefined,
    issue:
      outcome === 'issues' && !issue ? 'Choose the issue type.' : undefined,
    noted:
      outcome === 'issues' && noted.trim().length < 5
        ? 'Write what the receiver noted.'
        : undefined,
  };
  const show = (key: keyof typeof errors) =>
    submitted ? errors[key] : undefined;

  const save = async () => {
    setSubmitted(true);
    if (Object.values(errors).some(Boolean)) return;
    try {
      const frontKey = front
        ? (await upload(front, 'trips/pod')).key
        : existing.front!.fileKey;
      const backKey = back
        ? (await upload(back, 'trips/pod')).key
        : existing.back!.fileKey;
      await uploadPod({
        loadId,
        body: {
          podFileKey: frontKey,
          podBackFileKey: backKey,
          outcome:
            outcome === 'clean' ? 'delivered_ok' : 'delivered_with_issues',
          ...(outcome === 'issues'
            ? { issueType: issue as DeliveryIssue, remark: noted.trim() }
            : {}),
        },
      }).unwrap();
      toast.success(
        outcome === 'clean'
          ? 'Delivered without issues. Sent to Payables and Receivables'
          : 'Delivered with issues. Customer Support takes it up'
      );
      onClose();
    } catch (error) {
      toast.error('Could not record the delivery', {
        description: getApiErrorMessage(error),
      });
    }
  };

  return (
    <TrackingDrawer
      open
      onClose={onClose}
      title="Upload POD"
      subtitle={`${reference} · sends the load to Payables and Receivables`}
      footer={
        <>
          <TrackingCancelButton onClick={onClose} />
          <TrackingPrimaryButton
            onClick={() => void save()}
            disabled={isUploading || isLoading}
          >
            {isUploading || isLoading ? 'Saving…' : 'Save POD'}
          </TrackingPrimaryButton>
        </>
      }
    >
      {pendingCharges.length ? (
        <div className={cn(ALERT.base, ALERT.amber)}>
          <Clock />
          <div>
            {pendingCharges
              .map(
                (charge) =>
                  `${charge.label} ${formatInr(charge.amount)} still waiting for the ${charge.waitingOn === 'shipper' ? "shipper's" : `${charge.waitingOn}'s`} approval.`
              )
              .join(' ')}
          </div>
        </div>
      ) : null}
      <div className={cn(LAYOUT.twoColumns, '!mt-0')}>
        <TrackingField label="POD front" required error={show('front')}>
          <TrackingFileBox
            id="pod-front"
            file={front}
            accept={acceptForPurpose('trips/pod')}
            onFile={setFront}
            hint={
              existing.front ? 'On file. Choose to replace' : 'PDF, JPG or PNG'
            }
            invalid={Boolean(show('front'))}
          />
        </TrackingField>
        <TrackingField label="POD back" required error={show('back')}>
          <TrackingFileBox
            id="pod-back"
            file={back}
            accept={acceptForPurpose('trips/pod')}
            onFile={setBack}
            hint={
              existing.back ? 'On file. Choose to replace' : 'PDF, JPG or PNG'
            }
            invalid={Boolean(show('back'))}
          />
        </TrackingField>
      </div>
      <TrackingField label="Delivery outcome" required error={show('outcome')}>
        <TrackingRadioCards
          name="pod-outcome"
          label="Delivery outcome"
          options={[
            { value: 'clean', label: 'Without issues' },
            { value: 'issues', label: 'With issues' },
          ]}
          value={outcome}
          onChange={setOutcome}
        />
      </TrackingField>
      {outcome === 'issues' ? (
        <>
          <TrackingField
            id="pod-issue"
            label="Issue type"
            required
            error={show('issue')}
          >
            <select
              id="pod-issue"
              value={issue}
              onChange={(event) =>
                setIssue(event.target.value as DeliveryIssue | '')
              }
              className={INPUT_CLASSES}
            >
              <option value="">Choose</option>
              {DELIVERY_ISSUE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </TrackingField>
          <TrackingField
            id="pod-noted"
            label="What the receiver noted"
            required
            error={show('noted')}
          >
            <textarea
              id="pod-noted"
              value={noted}
              onChange={(event) => setNoted(event.target.value)}
              placeholder="For example: 2 cartons crushed, noted on the LR"
              className={INPUT_CLASSES}
            />
          </TrackingField>
          <div
            className={cn(
              ALERT.base,
              ALERT.red,
              '!mt-[16px] !mr-0 !mb-0 !ml-0'
            )}
          >
            <AlertTriangle />
            <div>
              A ticket goes to Customer Support. They handle the issue with the
              shipper.
            </div>
          </div>
        </>
      ) : null}
    </TrackingDrawer>
  );
}
