import { POST_LOAD_COPY } from '@/data/post-load-form-content';
import type { DraftBarProps } from '@/types/components/post-load-form';

export function DraftBar({
  hasDraft,
  saving,
  onSave,
  onDiscard,
}: DraftBarProps) {
  return (
    <div className="flex items-center justify-end gap-4">
      {hasDraft ? (
        <button
          type="button"
          onClick={onDiscard}
          className="font-poppins text-[13px] font-semibold text-[#DC2626] transition-colors hover:text-[#B91C1C]"
        >
          {POST_LOAD_COPY.discardDraft}
        </button>
      ) : null}
      <button
        type="button"
        disabled={saving}
        onClick={onSave}
        className="font-poppins text-[13px] font-semibold text-[#0F172A] transition-colors hover:text-[#2B5CE6] disabled:opacity-50"
      >
        {saving ? POST_LOAD_COPY.savingDraft : POST_LOAD_COPY.saveDraft}
      </button>
    </div>
  );
}
