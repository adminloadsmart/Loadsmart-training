'use client';

import * as React from 'react';
import { toast } from 'sonner';

import {
  DOC_META,
  ROW_DOC_TYPE,
  docTypeLabel,
} from '@/data/tracking-documents';
import { getApiErrorMessage } from '@/lib/api/getApiErrorMessage';
import { downloadAs, openUrl, savedNameOf } from '@/lib/loadsmart-ops/files';
import {
  useLazyGetLoadDocumentsQuery,
  useReviewLoadDocumentMutation,
} from '@/store/api/loadsmartOpsApi';
import type {
  TrackingDocument,
  TrackingDocumentId,
} from '@/types/components/tracking';
import type { LoadDocumentFile } from '@/types/loadsmart-ops';

/** View, download and approve a paper on the load. */
export function useTrackingDocumentActions(
  loadId: string,
  onApproved: (id: TrackingDocumentId) => void
) {
  const [viewingId, setViewingId] = React.useState<TrackingDocumentId | null>(
    null
  );
  const [downloadingId, setDownloadingId] =
    React.useState<TrackingDocumentId | null>(null);
  const [reviewDocument] = useReviewLoadDocumentMutation();
  const [fetchDocuments] = useLazyGetLoadDocumentsQuery();

  /** The row's file with a fresh signed link (links expire, so fetch on each click). */
  const freshFile = async (doc: TrackingDocument) => {
    const files = await fetchDocuments(loadId).unwrap();
    return (
      files.find((item) => item.id === doc.docId) ??
      files
        .filter((item) => ROW_DOC_TYPE[doc.id](item.docType))
        .sort((a, b) => b.version - a.version)[0]
    );
  };

  /** Opens the file on record in a new tab, as a preview. */
  const view = async (doc: TrackingDocument) => {
    const tab = window.open('', '_blank');
    setViewingId(doc.id);
    try {
      const file = await freshFile(doc);
      if (!file?.downloadUrl) {
        tab?.close();
        toast.error(`Could not open ${DOC_META[doc.id].label}`, {
          description: 'No file link is available for this document.',
        });
        return;
      }
      if (tab) {
        tab.opener = null;
        tab.location.href = file.downloadUrl;
      } else window.open(file.downloadUrl, '_blank', 'noopener,noreferrer');
    } catch (error) {
      tab?.close();
      toast.error(`Could not open ${DOC_META[doc.id].label}`, {
        description: getApiErrorMessage(error),
      });
    } finally {
      setViewingId(null);
    }
  };

  /** Saves the file on record to the computer, under its uploaded name. */
  const download = async (doc: TrackingDocument) => {
    setDownloadingId(doc.id);
    try {
      const file = await freshFile(doc);
      if (!file?.downloadUrl) {
        toast.error(`Could not download ${DOC_META[doc.id].label}`, {
          description: 'No file link is available for this document.',
        });
        return;
      }
      await downloadAs(file.downloadUrl, savedNameOf(file.fileKey));
    } catch (error) {
      toast.error(`Could not download ${DOC_META[doc.id].label}`, {
        description: getApiErrorMessage(error),
      });
    } finally {
      setDownloadingId(null);
    }
  };

  /** Views or saves a register document without a row, with a fresh signed link. */
  const openExtra = async (file: LoadDocumentFile, save: boolean) => {
    const tab = save ? null : window.open('', '_blank');
    const label = docTypeLabel(file.docType);
    try {
      const fresh = (await fetchDocuments(loadId).unwrap()).find(
        (item) => item.id === file.id
      );
      if (!fresh?.downloadUrl) throw new Error('No file link is available.');
      if (save) await downloadAs(fresh.downloadUrl, savedNameOf(fresh.fileKey));
      else if (tab) {
        tab.opener = null;
        tab.location.href = fresh.downloadUrl;
      } else openUrl(fresh.downloadUrl);
    } catch (error) {
      tab?.close();
      toast.error(`Could not ${save ? 'download' : 'open'} ${label}`, {
        description: getApiErrorMessage(error),
      });
    }
  };

  const approve = async (doc: TrackingDocument) => {
    if (!doc.docId) {
      toast.error('Reload the load to approve this document');
      return;
    }
    try {
      await reviewDocument({
        loadId,
        documentId: doc.docId,
        body: { decision: 'approved' },
      }).unwrap();
      onApproved(doc.id);
      toast.success(
        `${DOC_META[doc.id].label} approved. The shipper can now see it`
      );
    } catch (error) {
      toast.error(`Could not approve ${DOC_META[doc.id].label}`, {
        description: getApiErrorMessage(error),
      });
    }
  };

  return { viewingId, downloadingId, view, download, approve, openExtra };
}
