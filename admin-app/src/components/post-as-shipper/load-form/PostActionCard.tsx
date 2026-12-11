import { CommonButton } from '@/components/admin/ui/CommonButton';
import { POST_LOAD_COPY } from '@/data/post-load-form-content';
import { missingSectionsLabel, stageProgress } from '@/lib/post-load-form';
import type { PostActionCardProps } from '@/types/components/post-load-form';

export function PostActionCard({ missing, onReview }: PostActionCardProps) {
  const { done, total } = stageProgress(missing);
  const left = total - done;

  return (
    <div className="rounded-[12px] border border-[#E2E8F0] bg-white px-[14px] pb-[14px] pt-[17px]">
      <div className="font-poppins text-[15px] font-semibold leading-[20px] text-[#0F172A]">
        {missing.length === 0
          ? POST_LOAD_COPY.allSectionsDone
          : `${left} ${left === 1 ? POST_LOAD_COPY.sectionLeft : POST_LOAD_COPY.sectionsLeft}`}
      </div>
      <p className="mt-[3px] text-[12.5px] leading-[18px] text-[#475569]">
        {missing.length === 0
          ? POST_LOAD_COPY.allSectionsNote
          : `${POST_LOAD_COPY.finishPrefix} ${missingSectionsLabel(missing)} ${POST_LOAD_COPY.finishSuffix}`}
      </p>
      <CommonButton
        type="button"
        size="lg"
        className="mt-[10px] h-[54px] w-full rounded-[10px] border border-[#E8590C] bg-[#E8590C] font-poppins text-[17px] font-semibold leading-[24px] text-white hover:bg-[#E8590C]/90 disabled:opacity-50 sm:text-[19px]"
        disabled={missing.length > 0}
        onClick={onReview}
        label={POST_LOAD_COPY.postButton}
      />
    </div>
  );
}
