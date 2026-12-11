import { ArrowRight } from 'lucide-react';

import { CommonButton } from '@/components/admin/ui/CommonButton';
import {
  EDIT_LOAD_COPY,
  EDIT_LOAD_FIELD_LABELS,
  EDIT_LOAD_SAVABLE_FIELDS,
} from '@/data/tracking-detail';
import { displayEditValue } from '@/lib/loadsmart-ops/mapEditLoad';
import type { EditLoadReviewCardProps } from '@/types/components/tracking';

/** Dark side card listing each edited field as old → new, with Save. */
export function EditLoadReviewCard({
  initial,
  values,
  changed,
  saving,
  onSave,
  onDiscard,
}: EditLoadReviewCardProps) {
  return (
    <aside className="self-start rounded-xl bg-sidebar p-4 text-white shadow-sm lg:sticky lg:top-0">
      <div className="flex items-center justify-between gap-2 border-b border-white/15 pb-3">
        <h4 className="text-[11px] font-bold uppercase tracking-[0.08em] text-white/80">
          {EDIT_LOAD_COPY.reviewTitle}
        </h4>
        <span className="rounded-full bg-primary px-2 py-0.5 text-[11px] font-semibold">
          {changed.length} change{changed.length === 1 ? '' : 's'}
        </span>
      </div>

      {changed.length ? (
        <ul className="mt-3 flex flex-col gap-3">
          {changed.map((key) => (
            <li key={key} className="text-[12px]">
              <div className="flex items-center gap-2 font-semibold">
                {EDIT_LOAD_FIELD_LABELS[key]}
                {EDIT_LOAD_SAVABLE_FIELDS.has(key) ? null : (
                  <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-medium text-white/70">
                    Not saved yet
                  </span>
                )}
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-1.5 text-white/70">
                <span className="line-through">
                  {displayEditValue(key, initial)}
                </span>
                <ArrowRight className="size-3 shrink-0" />
                <span className="font-medium text-white">
                  {displayEditValue(key, values)}
                </span>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-[12px] leading-relaxed text-white/70">
          {EDIT_LOAD_COPY.reviewEmpty}
        </p>
      )}

      {changed.length ? (
        <div className="mt-4 flex flex-col gap-2 border-t border-white/15 pt-4">
          <CommonButton
            label="Save changes"
            isLoading={saving}
            loadingText="Saving…"
            onClick={onSave}
          />
          <CommonButton
            label="Discard"
            variant="ghost"
            disabled={saving}
            className="text-white hover:bg-white/10 hover:text-white"
            onClick={onDiscard}
          />
        </div>
      ) : null}
    </aside>
  );
}
