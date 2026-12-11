import { ListChecks, Trash2, Truck } from 'lucide-react';

import { CommonButton } from '@/components/admin/ui/CommonButton';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { POST_LOAD_COPY } from '@/data/post-load-form-content';
import type {
  DiscardDraftModalProps,
  DraftSummary,
  SaveDraftModalProps,
} from '@/types/components/post-load-form';

const SUMMARY_CLASSES =
  'rounded-[10px] border border-[#E2E8F0] bg-[#F8FAFC] p-[14px]';

function SummaryProgress({ summary }: { summary: DraftSummary }) {
  return (
    <div
      className="mt-3 h-[6px] overflow-hidden rounded-full bg-[#E2E8F0]"
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={summary.total}
      aria-valuenow={summary.done}
    >
      <div
        className="h-full rounded-full bg-[#2B5CE6] transition-[width]"
        style={{ width: `${(summary.done / summary.total) * 100}%` }}
      />
    </div>
  );
}

/** Shown when the user heads off the page with unsaved changes. */
export function SaveDraftModal({
  open,
  summary,
  saving,
  onSave,
  onLeave,
  onKeepEditing,
}: SaveDraftModalProps) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onKeepEditing()}>
      <DialogContent className="max-w-[440px]">
        <DialogHeader>
          <DialogTitle className="font-poppins text-[20px] font-semibold">
            {POST_LOAD_COPY.saveDraftTitle}
          </DialogTitle>
          <DialogDescription className="text-[13px] leading-[19px]">
            {POST_LOAD_COPY.saveDraftNote}
          </DialogDescription>
        </DialogHeader>
        <div className={SUMMARY_CLASSES}>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <p className="min-w-0 break-words text-[13px] font-semibold">
              {summary.route ?? '-'}
            </p>
            <span className="rounded-full bg-[#EEF3FE] px-2 py-0.5 text-[11.5px] font-semibold text-[#1E46B8]">
              {summary.done} of {summary.total} {POST_LOAD_COPY.completed}
            </span>
          </div>
          <p className="mt-2 flex items-center gap-1.5 text-[12px] text-[#475569]">
            <Truck className="size-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">
              {[summary.cargo, summary.modeLabel].filter(Boolean).join(' · ')}
            </span>
          </p>
          <SummaryProgress summary={summary} />
        </div>
        <div className="flex flex-col gap-2">
          <CommonButton
            type="button"
            size="lg"
            className="w-full"
            disabled={saving}
            onClick={onSave}
            label={
              saving ? POST_LOAD_COPY.savingDraft : POST_LOAD_COPY.saveAndLeave
            }
          />
          <CommonButton
            type="button"
            variant="ghost"
            size="lg"
            className="w-full text-[#DC2626] hover:text-[#B91C1C]"
            disabled={saving}
            onClick={onLeave}
            label={POST_LOAD_COPY.leaveWithoutSaving}
          />
          <CommonButton
            type="button"
            variant="ghost"
            className="w-full"
            disabled={saving}
            onClick={onKeepEditing}
            label={POST_LOAD_COPY.keepEditing}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** "Discard draft": deletes the saved draft and clears the form. */
export function DiscardDraftModal({
  open,
  summary,
  code,
  savedAgo,
  onDiscard,
  onKeep,
}: DiscardDraftModalProps) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onKeep()}>
      <DialogContent className="max-w-[440px]">
        <DialogHeader className="items-center text-center sm:text-center">
          <span
            aria-hidden="true"
            className="flex size-12 items-center justify-center rounded-full bg-[#FEE2E2] text-[#DC2626]"
          >
            <Trash2 className="size-5" />
          </span>
          <DialogTitle className="mt-2 font-poppins text-[20px] font-semibold">
            {POST_LOAD_COPY.discardTitle}
          </DialogTitle>
          <DialogDescription className="text-[13px] leading-[19px]">
            <span className="font-semibold text-foreground">
              {summary.route ?? POST_LOAD_COPY.discardFallback}
            </span>{' '}
            {POST_LOAD_COPY.discardNote}
          </DialogDescription>
        </DialogHeader>
        <div className={SUMMARY_CLASSES}>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <p className="text-[13px] font-semibold">{code ?? '-'}</p>
            <span className="text-[12px] text-[#64748B]">
              {savedAgo ? `${POST_LOAD_COPY.lastSaved} ${savedAgo}` : '-'}
            </span>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] pt-3 text-[12px] text-[#475569]">
            <span className="flex items-center gap-1.5">
              <Truck className="size-3.5" aria-hidden="true" />
              {summary.modeLabel}
            </span>
            <span className="flex items-center gap-1.5">
              <ListChecks className="size-3.5" aria-hidden="true" />
              {summary.done} of {summary.total}{' '}
              {POST_LOAD_COPY.sectionsCompleted}
            </span>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <CommonButton
            type="button"
            variant="outline"
            size="lg"
            onClick={onKeep}
            label={POST_LOAD_COPY.keepDraft}
          />
          <CommonButton
            type="button"
            size="lg"
            className="bg-[#DC2626] hover:bg-[#B91C1C]"
            onClick={onDiscard}
            label={POST_LOAD_COPY.discardDraft}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
