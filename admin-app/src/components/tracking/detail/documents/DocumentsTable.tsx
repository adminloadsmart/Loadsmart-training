'use client';

import { Download, Eye } from 'lucide-react';

import { TrackingTag } from '@/components/tracking/ui/TrackingTag';
import { BUTTON, TABLE, TEXT } from '@/data/console-ui';
import {
  DOC_META,
  STATE_PILL,
  docTypeLabel,
  numberOf,
  sourceLabel,
  stateOf,
} from '@/data/tracking-documents';
import { fileNameOf } from '@/lib/loadsmart-ops/files';
import { formatTrackingTime } from '@/lib/loadsmart-ops/format';
import { cn } from '@/lib/utils';
import type {
  TrackingDocument,
  TrackingDocumentId,
} from '@/types/components/tracking';
import type { LoadDocumentFile } from '@/types/loadsmart-ops';

/** The papers on file, each with View and Download. */
export function DocumentsTable({
  documents,
  files,
  extraFiles,
  ewayExpiry,
  downloadingId,
  onView,
  onDownload,
  onOpenExtra,
}: {
  documents: TrackingDocument[];
  files: LoadDocumentFile[];
  /** Register documents that have no row of their own. */
  extraFiles: LoadDocumentFile[];
  ewayExpiry: string;
  downloadingId: TrackingDocumentId | null;
  onView: (doc: TrackingDocument) => Promise<void>;
  onDownload: (doc: TrackingDocument) => Promise<void>;
  onOpenExtra: (file: LoadDocumentFile, save: boolean) => Promise<void>;
}) {
  /** The file on record behind a row of the table. */
  const fileOf = (doc: TrackingDocument) =>
    (doc.docId && files.find((file) => file.id === doc.docId)) || undefined;

  return (
    <div className={cn(TABLE.wrap, TABLE.inset)}>
      <table className={TABLE.base}>
        <thead>
          <tr>
            <th>Document</th>
            <th>Number</th>
            <th>From</th>
            <th>Status</th>
            <th>
              <span className={'sr-only'}>Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {documents.map((doc) => {
            const state = stateOf(doc);
            const number = numberOf(doc);
            const file = fileOf(doc);
            return (
              <tr key={doc.id}>
                <td>
                  <div className={TEXT.strong}>{DOC_META[doc.id].label}</div>
                  {file ? (
                    <div className={TEXT.sub}>{fileNameOf(file.fileKey)}</div>
                  ) : null}
                </td>
                <td className={TEXT.noWrap}>
                  {number ? (
                    <div className={TEXT.mono}>{number}</div>
                  ) : (
                    <span className={TEXT.sub}>—</span>
                  )}
                  {doc.id === 'eway' && ewayExpiry ? (
                    <div className={TEXT.sub}>
                      Valid till{' '}
                      {new Date(ewayExpiry).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                      })}
                    </div>
                  ) : null}
                </td>
                <td className={TEXT.noWrap}>
                  <div>
                    {doc.source === 'tracking' ? 'Tracking' : 'Shipper'}
                  </div>
                  {file?.uploadedAt ? (
                    <div className={TEXT.sub}>
                      {formatTrackingTime(file.uploadedAt)}
                    </div>
                  ) : null}
                </td>
                <td>
                  <TrackingTag
                    label={doc.rejected ? 'Rejected' : STATE_PILL[state].label}
                    tone={doc.rejected ? 'red' : STATE_PILL[state].tone}
                  />
                </td>
                <td className={cn(TABLE.alignRight, TEXT.noWrap)}>
                  <button
                    type="button"
                    className={cn(BUTTON.base, BUTTON.ghost, BUTTON.small)}
                    aria-label={`View ${DOC_META[doc.id].label}`}
                    onClick={() => void onView(doc)}
                  >
                    <Eye />
                  </button>
                  <button
                    type="button"
                    className={cn(BUTTON.base, BUTTON.ghost, BUTTON.small)}
                    aria-label={`Download ${DOC_META[doc.id].label}`}
                    disabled={downloadingId === doc.id}
                    onClick={() => void onDownload(doc)}
                  >
                    <Download />
                  </button>
                </td>
              </tr>
            );
          })}
          {extraFiles.map((file) => {
            const label = docTypeLabel(file.docType);
            const pill =
              file.reviewStatus === 'rejected'
                ? { label: 'Rejected', tone: 'red' as const }
                : STATE_PILL[
                    file.reviewStatus === 'approved' ? 'approved' : 'pending'
                  ];
            return (
              <tr key={file.id}>
                <td>
                  <div className={TEXT.strong}>{label}</div>
                  <div className={TEXT.sub}>{fileNameOf(file.fileKey)}</div>
                </td>
                <td className={TEXT.noWrap}>
                  <span className={TEXT.sub}>—</span>
                </td>
                <td className={TEXT.noWrap}>
                  <div>{sourceLabel(file.source)}</div>
                  {file.uploadedAt ? (
                    <div className={TEXT.sub}>
                      {formatTrackingTime(file.uploadedAt)}
                    </div>
                  ) : null}
                </td>
                <td>
                  <TrackingTag label={pill.label} tone={pill.tone} />
                </td>
                <td className={cn(TABLE.alignRight, TEXT.noWrap)}>
                  <button
                    type="button"
                    className={cn(BUTTON.base, BUTTON.ghost, BUTTON.small)}
                    aria-label={`View ${label}`}
                    onClick={() => void onOpenExtra(file, false)}
                  >
                    <Eye />
                  </button>
                  <button
                    type="button"
                    className={cn(BUTTON.base, BUTTON.ghost, BUTTON.small)}
                    aria-label={`Download ${label}`}
                    onClick={() => void onOpenExtra(file, true)}
                  >
                    <Download />
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
