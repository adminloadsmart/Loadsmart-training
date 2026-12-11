'use client';

import * as React from 'react';
import { toast } from 'sonner';

import {
  TrackingCancelButton,
  TrackingDrawer,
  TrackingField,
  TrackingPrimaryButton,
} from '@/components/tracking/ui/TrackingDrawer';
import { getApiErrorMessage } from '@/lib/api/getApiErrorMessage';
import {
  useLogLoadCallMutation,
  useUpdateTrackingStatusMutation,
} from '@/store/api/loadsmartOpsApi';
import { INPUT_CLASSES } from '@/data/console-ui';

export type ManualStage =
  | 'in_transit_loading'
  | 'reached_loading'
  | 'in_transit_unloading'
  | 'reached_unloading';

const STAGE_LABELS: Record<ManualStage, string> = {
  in_transit_loading: 'in transit for loading',
  reached_loading: 'reached loading point',
  in_transit_unloading: 'in transit for unloading',
  reached_unloading: 'reached unloading point',
};

const AFTER: Record<ManualStage, string> = {
  in_transit_loading: 'The shipper sees the new stage in the app.',
  reached_loading: 'The shipper is told the truck has reached.',
  in_transit_unloading:
    'The public tracking link goes to the shipper, broker and receiver.',
  reached_unloading: 'The shipper sees the new stage in the app.',
};

/**
 * "Mark …" — confirms a manual stage move in the side drawer, with an optional note from the
 * driver call. The note goes into the load's call log (the status API takes no note).
 */
export function MarkStageDrawer({
  loadId,
  reference,
  fromLabel,
  to,
  onClose,
}: {
  loadId: string;
  reference: string;
  /** The current stage, e.g. "In transit for unloading". */
  fromLabel: string;
  to: ManualStage;
  onClose: () => void;
}) {
  const [note, setNote] = React.useState('');
  const [updateStatus, { isLoading: marking }] =
    useUpdateTrackingStatusMutation();
  const [logCall, { isLoading: logging }] = useLogLoadCallMutation();
  const label = STAGE_LABELS[to];
  const busy = marking || logging;

  const confirm = async () => {
    try {
      await updateStatus({ loadId, toStatus: to }).unwrap();
    } catch (error) {
      toast.error(`Could not mark ${label}`, {
        description: getApiErrorMessage(error),
      });
      return;
    }
    if (note.trim()) {
      await logCall({
        loadId,
        body: {
          contact: 'driver',
          outcome: 'connected',
          note: `Marked ${label}: ${note.trim()}`.slice(0, 1000),
        },
      })
        .unwrap()
        .catch(() =>
          toast.error('The stage moved, but the note was not saved')
        );
    }
    toast.success(`Marked ${label}`, { description: reference });
    onClose();
  };

  return (
    <TrackingDrawer
      open
      onClose={() => !busy && onClose()}
      title={`Mark ${label}`}
      subtitle={`${reference} · now ${fromLabel.toLowerCase()}`}
      footer={
        <>
          <TrackingCancelButton onClick={() => !busy && onClose()} />
          <TrackingPrimaryButton disabled={busy} onClick={() => void confirm()}>
            {busy ? 'Saving…' : `Mark ${label}`}
          </TrackingPrimaryButton>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <p className="text-[13px] text-muted-foreground">
          {reference} moves from {fromLabel.toLowerCase()} to {label}.{' '}
          {AFTER[to]}
        </p>
        <TrackingField id="mark-note" label="Note from the driver call">
          <textarea
            id="mark-note"
            className={INPUT_CLASSES}
            rows={4}
            value={note}
            maxLength={900}
            placeholder="Optional"
            onChange={(event) => setNote(event.target.value)}
          />
        </TrackingField>
      </div>
    </TrackingDrawer>
  );
}
