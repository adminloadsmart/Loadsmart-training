import { CommonButton } from '@/components/admin/ui/CommonButton';
import { CommonInputText } from '@/components/admin/ui/CommonInputText';
import { formatRole } from '@/lib/auth/user';
import { cn } from '@/lib/utils';
import type { CommonButtonProps } from '@/types/components/admin';
import type { CurrentUserProfile } from '@/types/auth';

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

/** The job title to show: a manual override, then the designation, then the role. */
export const roleOrDesignation = (user: CurrentUserProfile) =>
  user.manualDesignation?.trim() ||
  user.designation?.trim() ||
  formatRole(user.role);

const VARIANTS = {
  primary: 'bg-[#2B62DB] text-white hover:bg-[#2B62DB]/90',
  outline:
    'border border-[#E2E8F0] bg-white text-[#334155] shadow-[0px_1px_2px_rgba(0,0,0,0.05)] hover:bg-white',
  danger:
    'border border-[#FAD7D7] bg-[#FFF7F7] text-[#C61010] hover:bg-[#FFF7F7]',
  dangerSolid: 'bg-[#C61010] text-white hover:bg-[#C61010]/90',
  link: 'bg-[#EDF1FA] text-[#2B62DB] hover:bg-[#EDF1FA]',
} as const;

/** CommonButton, recolored to the profile screens' exact spec palette. */
export function PillButton({
  variant,
  className,
  ...props
}: Omit<CommonButtonProps, 'variant'> & { variant: keyof typeof VARIANTS }) {
  return (
    <CommonButton
      variant="ghost"
      className={cn(
        'h-auto rounded-[6px] text-[12px] leading-4 font-semibold',
        VARIANTS[variant],
        className
      )}
      {...props}
    />
  );
}

export function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-[12px] leading-4 font-normal text-[#64748B]">
        {label}
      </span>
      <span className="text-[14px] leading-5 font-semibold text-[#0F172A]">
        {value}
      </span>
    </div>
  );
}

/** A non-editable field, shown as a disabled CommonInputText in edit mode. */
export function ReadOnlyInputField({
  id,
  label,
  value,
}: {
  id: string;
  label: string;
  value: string;
}) {
  return (
    <CommonInputText
      id={id}
      label={label}
      value={value}
      disabled
      readOnly
      labelClassName="text-[12px] leading-4 font-normal text-[#64748B]"
      className="h-[38px] border-[#E2E8F0] bg-[#F1F3F7] text-[14px] font-medium text-[#485465] disabled:opacity-100"
    />
  );
}
