'use client';

import * as React from 'react';
import { Camera, Check, Upload, X } from 'lucide-react';
import { toast } from 'sonner';

import { DeliveredSummary } from '@/components/tracking/detail/pod/DeliveredSummary';
import { PodImages } from '@/components/tracking/detail/pod/PodImages';
import { UploadPodDrawer } from '@/components/tracking/detail/pod/UploadPodDrawer';
import { TrackingTag } from '@/components/tracking/ui/TrackingTag';
import { TrackingEmpty } from '@/components/tracking/ui/TrackingUi';
import {
  BUTTON,
  GATE,
  LAYOUT,
  SECTION_HEADING_CLASSES,
} from '@/data/console-ui';
import { isDeliveredStatus } from '@/data/tracking-console';
import { getApiErrorMessage } from '@/lib/api/getApiErrorMessage';
import { cn } from '@/lib/utils';
import {
  useDecideLoadPodMutation,
  useLazyGetLoadDocumentsQuery,
} from '@/store/api/loadsmartOpsApi';
import type {
  PodDeliveryTabProps,
  PodFile,
  PodReview,
} from '@/types/components/tracking';

/** POD and delivery: upload the POD front and back and record the outcome, or review the driver's. */
export function PodDeliveryTab({
  detail,
  uploadOpen,
  onUploadOpenChange,
}: PodDeliveryTabProps & {
  /** Controlled from the page so the next-step banner's Upload POD can open the drawer. */
  uploadOpen?: boolean;
  onUploadOpenChange?: (open: boolean) => void;
}) {
  const { load, pod } = detail;
  const [review, setReview] = React.useState<PodReview>(
    pod?.review ?? 'pending'
  );
  const [localUploading, setLocalUploading] = React.useState(false);
  const uploading = uploadOpen ?? localUploading;
  const setUploading = onUploadOpenChange ?? setLocalUploading;
  const [files, setFiles] = React.useState<{ front?: PodFile; back?: PodFile }>(
    {}
  );
  const [decidePod] = useDecideLoadPodMutation();
  const [fetchDocuments] = useLazyGetLoadDocumentsQuery();

  const delivered = isDeliveredStatus(load.rawStatus);
  const atDrop = load.rawStatus === 'reached_unloading';
  const fromDriverApp = pod?.source === 'driver-app';

  // The panel gives the POD's register ids; look up the files so they can be shown and reused.
  React.useEffect(() => {
    const frontId = pod?.frontDocId ?? null;
    const backId = pod?.backDocId ?? null;
    if (!frontId && !backId) return;
    let cancelled = false;
    void fetchDocuments(load.id)
      .unwrap()
      .then((list) => {
        if (cancelled) return;
        const front = list.find((item) => item.id === frontId);
        const back = list.find((item) => item.id === backId);
        setFiles({
          front: front
            ? { fileKey: front.fileKey, downloadUrl: front.downloadUrl }
            : undefined,
          back: back
            ? { fileKey: back.fileKey, downloadUrl: back.downloadUrl }
            : undefined,
        });
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [pod?.frontDocId, pod?.backDocId, load.id, fetchDocuments]);

  const decide = async (decision: 'accepted' | 'rejected') => {
    try {
      await decidePod({
        loadId: load.id,
        body: {
          decision,
          ...(decision === 'rejected'
            ? { reason: 'POD not clear — please upload again' }
            : {}),
        },
      }).unwrap();
      setReview(decision === 'accepted' ? 'approved' : 'rejected');
      toast.success(
        decision === 'accepted'
          ? 'POD approved'
          : 'POD rejected. The driver is asked to upload again'
      );
    } catch (error) {
      toast.error('Could not save the decision', {
        description: getApiErrorMessage(error),
      });
    }
  };

  if (delivered) return <DeliveredSummary detail={detail} files={files} />;

  if (!atDrop && !pod) {
    return (
      <TrackingEmpty
        icon={<Camera />}
        title="Not delivered yet"
        text="The POD is uploaded once the truck reaches the unloading point."
        className="py-[30px]"
      />
    );
  }

  const needsReview = fromDriverApp && review === 'pending';
  return (
    <div>
      {pod ? (
        <>
          <div className={GATE.head}>
            <h3 className={cn(SECTION_HEADING_CLASSES, '!m-0')}>POD image</h3>
            <TrackingTag
              label={
                fromDriverApp ? 'From the driver app' : 'Uploaded by Tracking'
              }
              tone="muted"
              dot={false}
            />
            <div className={LAYOUT.spacer} />
            {needsReview ? (
              <>
                <button
                  type="button"
                  className={cn(BUTTON.base, BUTTON.danger, BUTTON.small)}
                  onClick={() => void decide('rejected')}
                >
                  <X />
                  Reject
                </button>
                <button
                  type="button"
                  className={cn(BUTTON.base, BUTTON.green, BUTTON.small)}
                  onClick={() => void decide('accepted')}
                >
                  <Check />
                  Approve
                </button>
              </>
            ) : fromDriverApp ? (
              <TrackingTag
                label={review === 'approved' ? 'POD approved' : 'POD rejected'}
                tone={review === 'approved' ? 'green' : 'red'}
              />
            ) : null}
          </div>
          <PodImages pod={pod} files={files} />
        </>
      ) : null}
      <TrackingEmpty
        icon={pod ? undefined : <Camera />}
        title="The truck is at the drop"
        text={
          needsReview
            ? 'Approve the POD the driver uploaded, then record the delivery outcome.'
            : 'Upload the POD front and back, then record whether it was delivered with or without issues.'
        }
        className="py-[30px]"
      >
        <div className={cn(LAYOUT.buttonRow, '!justify-center !mt-[14px]')}>
          <button
            type="button"
            className={cn(BUTTON.base, BUTTON.primary)}
            disabled={needsReview}
            onClick={() => setUploading(true)}
          >
            <Upload />
            {pod ? 'Record delivery' : 'Upload POD'}
          </button>
        </div>
      </TrackingEmpty>

      {uploading ? (
        <UploadPodDrawer
          loadId={load.id}
          reference={detail.elrNumber ?? load.loadNo}
          existing={files}
          pendingCharges={detail.charges
            .filter((charge) =>
              ['raised', 'queried', 'pending_admin'].includes(charge.status)
            )
            .map((charge) => ({
              label: charge.label,
              amount: charge.amount,
              waitingOn:
                charge.status === 'pending_admin' ? 'Super Admin' : 'shipper',
            }))}
          onClose={() => setUploading(false)}
        />
      ) : null}
    </div>
  );
}
