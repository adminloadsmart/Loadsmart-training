'use client';

import * as React from 'react';
import { format } from 'date-fns';
import { Download, Eye, FileText } from 'lucide-react';
import { toast } from 'sonner';

import { CommonButton } from '@/components/admin/ui/CommonButton';
import { CommonSectionCard } from '@/components/admin/ui/CommonSectionCard';
import { Pip } from '@/components/admin/ui/Pip';
import { getApiErrorMessage } from '@/lib/api/getApiErrorMessage';
import { useLazyGetFileByKeyQuery } from '@/store/api/storageApi';
import type { PipTone } from '@/types/common';
import type { PlacementMemoLatest } from '@/types/loadsmart-ops';

const STATUS: Record<string, { label: string; tone: PipTone }> = {
  sent: { label: 'Sent to shipper', tone: 'blue' },
  accepted: { label: 'Accepted', tone: 'green' },
  expired: { label: 'Expired', tone: 'red' },
  superseded: { label: 'Replaced by a newer version', tone: 'muted' },
  withdrawn: { label: 'Withdrawn', tone: 'muted' },
};

const stamp = (value: string) => format(new Date(value), "d MMM '·' h:mm a");

/** The memo PDF that went to the shipper — Placement can open or download the same file. */
export function MemoDocumentCard({
  memo,
}: {
  memo: PlacementMemoLatest | null;
}) {
  const [resolve] = useLazyGetFileByKeyQuery();
  const [busy, setBusy] = React.useState<'view' | 'download' | null>(null);

  if (!memo) return null;
  const status = STATUS[memo.status] ?? STATUS.sent;

  const open = async (mode: 'view' | 'download') => {
    if (!memo.pdfFileKey) return;
    setBusy(mode);
    let downloadUrl: string | null = null;
    try {
      ({ downloadUrl } = await resolve(memo.pdfFileKey).unwrap());
      if (!downloadUrl) throw new Error('The memo file is not available yet');
      if (mode === 'view') {
        window.open(downloadUrl, '_blank', 'noopener,noreferrer');
        return;
      }
      // Pull the bytes so the browser saves the file instead of opening it.
      const blob = await (await fetch(downloadUrl)).blob();
      const href = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = href;
      link.download = `${memo.reference}.pdf`;
      link.click();
      URL.revokeObjectURL(href);
    } catch (error) {
      // The browser may block reading the file (CORS) — open it instead so it can still be saved.
      if (mode === 'download' && downloadUrl) {
        window.open(downloadUrl, '_blank', 'noopener,noreferrer');
        return;
      }
      toast.error('Could not open the memo', {
        description: getApiErrorMessage(error),
      });
    } finally {
      setBusy(null);
    }
  };

  return (
    <CommonSectionCard
      title="Memo sent to the shipper"
      description="The PDF the shipper sees and accepts"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <FileText className="size-8 text-muted-foreground" />
          <div>
            <div className="text-[13px] font-semibold text-foreground">
              {memo.reference}
            </div>
            <div className="text-[11.5px] text-muted-foreground">
              Sent {stamp(memo.sentAt)}
              {memo.status === 'sent'
                ? ` · expires ${stamp(memo.expiresAt)}`
                : ''}
              {memo.acceptedAt ? ` · accepted ${stamp(memo.acceptedAt)}` : ''}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Pip
            label={status.label}
            tone={status.tone}
            dot={false}
            highContrast
          />
          <CommonButton
            label={
              <>
                <Eye className="size-3.5" />
                View
              </>
            }
            variant="outline"
            size="xs"
            onClick={() => void open('view')}
            disabled={!memo.pdfFileKey || busy !== null}
          />
          <CommonButton
            label={
              <>
                <Download className="size-3.5" />
                Download
              </>
            }
            variant="outline"
            size="xs"
            onClick={() => void open('download')}
            disabled={!memo.pdfFileKey || busy !== null}
          />
        </div>
      </div>
    </CommonSectionCard>
  );
}
