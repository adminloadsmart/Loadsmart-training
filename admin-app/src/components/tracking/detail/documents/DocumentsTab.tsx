'use client';

import * as React from 'react';
import { FileText } from 'lucide-react';

import { DocumentGate } from '@/components/tracking/detail/documents/DocumentGate';
import { DocumentsTable } from '@/components/tracking/detail/documents/DocumentsTable';
import { ElrCard } from '@/components/tracking/detail/documents/ElrCard';
import { ElrGenerateCard } from '@/components/tracking/detail/documents/ElrGenerateCard';
import { UploadDocumentDrawer } from '@/components/tracking/detail/documents/UploadDocumentDrawer';
import { TrackingEmpty } from '@/components/tracking/ui/TrackingUi';
import { isExtraDocType } from '@/data/tracking-documents';
import { useTrackingDocumentActions } from '@/hooks/useTrackingDocumentActions';
import { useGetLoadDocumentsQuery } from '@/store/api/loadsmartOpsApi';
import type {
  DocumentsTabProps,
  TrackingDocument,
  TrackingDocumentId,
} from '@/types/components/tracking';

/** Documents: the e-LR, the papers the load needs, and everything on file. */
export function DocumentsTab({ detail }: DocumentsTabProps) {
  const { load } = detail;
  const [documents, setDocuments] = React.useState(detail.documents);
  const [shownDocuments, setShownDocuments] = React.useState(detail.documents);
  if (shownDocuments !== detail.documents) {
    setShownDocuments(detail.documents);
    setDocuments(detail.documents);
  }
  const [uploadFor, setUploadFor] = React.useState<
    TrackingDocumentId | 'any' | null
  >(null);
  const { data: files = [] } = useGetLoadDocumentsQuery(load.id);

  const patch = (id: TrackingDocumentId, next: Partial<TrackingDocument>) =>
    setDocuments((current) =>
      current.map((doc) => (doc.id === id ? { ...doc, ...next } : doc))
    );
  const { viewingId, downloadingId, view, download, approve, openExtra } =
    useTrackingDocumentActions(load.id, (id) => patch(id, { approved: true }));
  const onFile = documents.filter((doc) => doc.file);
  const extraFiles = files.filter((file) => isExtraDocType(file.docType));

  return (
    <div>
      {detail.elrNumber ? (
        <ElrCard detail={detail} elrNumber={detail.elrNumber} files={files} />
      ) : (
        <ElrGenerateCard
          load={load}
          invoice={documents.find((doc) => doc.id === 'invoice')}
        />
      )}

      <DocumentGate
        documents={documents}
        viewingId={viewingId}
        onUpload={setUploadFor}
        onView={view}
        onApprove={approve}
      />

      {onFile.length || extraFiles.length ? (
        <DocumentsTable
          documents={onFile}
          files={files}
          extraFiles={extraFiles}
          ewayExpiry={detail.ewayExpiry}
          downloadingId={downloadingId}
          onView={view}
          onDownload={download}
          onOpenExtra={openExtra}
        />
      ) : (
        <TrackingEmpty
          icon={<FileText />}
          title="No documents yet"
          text="Driver papers sent to the Tracking WhatsApp number are uploaded here."
        />
      )}

      {uploadFor ? (
        <UploadDocumentDrawer
          loadId={load.id}
          reference={detail.elrNumber ?? load.loadNo}
          documents={documents}
          initialType={uploadFor === 'any' ? '' : uploadFor}
          initialEwayExpiry={detail.ewayExpiry}
          onClose={() => setUploadFor(null)}
          onUploaded={(id, fileName) =>
            patch(id, {
              file: fileName,
              source: 'tracking',
              approved: true,
              rejected: false,
            })
          }
        />
      ) : null}
    </div>
  );
}
