'use client';

import * as React from 'react';
import { Download, Eye, FileText, Pencil } from 'lucide-react';

import { EditElrDrawer } from '@/components/tracking/drawers/EditElrDrawer';
import {
  ACTIVITY_LIST,
  BUTTON,
  DOCUMENT_ICON,
  ELR_CARD,
  GATE,
  LAYOUT,
  PILL,
  SIDE_LIST_CLASSES,
  TEXT,
} from '@/data/console-ui';
import { ELR_COPIES, revisionTitle } from '@/data/tracking-documents';
import { downloadAs, downloadCopies, openUrl } from '@/lib/loadsmart-ops/files';
import { formatTrackingTime } from '@/lib/loadsmart-ops/format';
import { cn } from '@/lib/utils';
import {
  useGetElrRevisionsQuery,
  useGetLoadDocumentHistoryQuery,
} from '@/store/api/loadsmartOpsApi';
import type { DocumentsTabProps } from '@/types/components/tracking';
import type { LoadDocumentFile } from '@/types/loadsmart-ops';

/** The issued e-LR: its copies, version history and Edit. */
export function ElrCard({
  detail,
  elrNumber,
  files,
}: {
  detail: DocumentsTabProps['detail'];
  elrNumber: string;
  files: LoadDocumentFile[];
}) {
  const { load } = detail;
  const [editingElr, setEditingElr] = React.useState(false);
  const { data: revisions = [] } = useGetElrRevisionsQuery(load.id);
  const { data: history = [] } = useGetLoadDocumentHistoryQuery(load.id);
  const elrFile = files.find((file) => file.docType === 'elr');
  const [downloadingAll, setDownloadingAll] = React.useState(false);
  /** "Loadsmart_LR_PJ000068_v2_Shipper.pdf". */
  const copyFileName = (copy: string) =>
    `Loadsmart_LR_${elrNumber}_v${elrFile?.version ?? 1}_${copy}.pdf`;
  /** Every copy, one after another. Today the backend makes one PDF, so each copy is that PDF. */
  const downloadAll = async () => {
    if (!elrFile?.downloadUrl) return;
    setDownloadingAll(true);
    try {
      await downloadCopies(elrFile.downloadUrl, ELR_COPIES.map(copyFileName));
    } finally {
      setDownloadingAll(false);
    }
  };
  // The history holds user ids; the load's Tracking owner is the one whose name the panel sends.
  const byName = (userId: string | null) =>
    userId && detail.trackingOwner?.id === userId
      ? ` by ${detail.trackingOwner.name}`
      : '';
  const latestRevision = revisions[revisions.length - 1];
  const elrVersion = latestRevision?.revision ?? elrFile?.version;
  /** An older e-LR version's file, matched by its storage key. */
  const historyFile = (fileKey: string | null) =>
    fileKey
      ? (history.find((file) => file.fileKey === fileKey) ??
        files.find((file) => file.fileKey === fileKey))
      : undefined;

  return (
    <>
      <div className={ELR_CARD.base}>
        <div className={GATE.head}>
          <span className={DOCUMENT_ICON.base}>
            <FileText />
          </span>
          <div className="flex-1 min-w-[180px]">
            <div className={TEXT.strong}>
              e-LR <span className={TEXT.mono}>{elrNumber}</span>
              {elrVersion ? (
                <span
                  className={cn(PILL.base, PILL.grey, PILL.noDot, '!ml-[6px]')}
                >
                  Version {elrVersion}
                </span>
              ) : null}
              {latestRevision?.action === 'cancelled' ? (
                <span className={cn(PILL.base, PILL.red, '!ml-[6px]')}>
                  Cancelled
                </span>
              ) : null}
            </div>
            {latestRevision ? (
              <div className={TEXT.sub}>
                {latestRevision.action === 'edited'
                  ? 'Edited'
                  : latestRevision.action === 'cancelled'
                    ? 'Cancelled'
                    : 'Generated'}{' '}
                {formatTrackingTime(latestRevision.createdAt)}
                {byName(latestRevision.createdBy)}
              </div>
            ) : null}
          </div>
          {latestRevision?.action !== 'cancelled' ? (
            <button
              type="button"
              className={cn(BUTTON.base, BUTTON.outline, BUTTON.small)}
              onClick={() => setEditingElr(true)}
            >
              <Pencil />
              Edit e-LR
            </button>
          ) : null}
          <button
            type="button"
            className={cn(BUTTON.base, BUTTON.primary, BUTTON.small)}
            disabled={!elrFile?.downloadUrl || downloadingAll}
            onClick={() => void downloadAll()}
          >
            <Download />
            {downloadingAll
              ? 'Downloading…'
              : `Download all ${ELR_COPIES.length}`}
          </button>
        </div>

        {elrFile ? (
          <ul className={cn(SIDE_LIST_CLASSES, ELR_CARD.copies)}>
            {ELR_COPIES.map((copy) => {
              const name = copyFileName(copy);
              return (
                <li key={copy}>
                  <span className={DOCUMENT_ICON.base}>
                    <FileText />
                  </span>
                  <div className={LAYOUT.fill}>
                    <div className={cn(TEXT.strong, '!text-[13.5px]')}>
                      {copy} Copy
                    </div>
                    <div className={TEXT.sub}>{name}</div>
                  </div>
                  <button
                    type="button"
                    className={cn(BUTTON.base, BUTTON.outline, BUTTON.small)}
                    disabled={!elrFile.downloadUrl}
                    onClick={() => openUrl(elrFile.downloadUrl)}
                  >
                    <Eye />
                    View
                  </button>
                  <button
                    type="button"
                    className={cn(BUTTON.base, BUTTON.ghost, BUTTON.small)}
                    aria-label={`Download the ${copy.toLowerCase()} copy`}
                    disabled={!elrFile.downloadUrl}
                    onClick={() => void downloadAs(elrFile.downloadUrl, name)}
                  >
                    <Download />
                  </button>
                </li>
              );
            })}
          </ul>
        ) : null}

        {revisions.length ? (
          <details className={ELR_CARD.versions}>
            <summary>Version history ({revisions.length})</summary>
            <ul className={ACTIVITY_LIST.base}>
              {[...revisions].reverse().map((revision, index) => {
                const file = historyFile(revision.fileKey);
                const who = byName(revision.createdBy).replace(' by ', '');
                return (
                  <li key={revision.id}>
                    <div>
                      <div>{revisionTitle(revision, index === 0)}</div>
                      <div className={TEXT.sub}>
                        {who ? `${who} · ` : ''}
                        {formatTrackingTime(revision.createdAt)}
                      </div>
                    </div>
                    {file?.downloadUrl ? (
                      <span className={ACTIVITY_LIST.when}>
                        <button
                          type="button"
                          className={cn(
                            BUTTON.base,
                            BUTTON.ghost,
                            BUTTON.small
                          )}
                          onClick={() => openUrl(file.downloadUrl)}
                        >
                          <Eye />
                          View
                        </button>
                      </span>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </details>
        ) : null}
      </div>

      {editingElr ? (
        <EditElrDrawer
          loadId={load.id}
          elrNumber={elrNumber}
          onClose={() => setEditingElr(false)}
        />
      ) : null}
    </>
  );
}
