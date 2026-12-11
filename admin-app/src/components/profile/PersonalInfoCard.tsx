import { CommonInputText } from '@/components/admin/ui/CommonInputText';
import type { CurrentUserProfile } from '@/types/auth';
import { Field, ReadOnlyInputField, roleOrDesignation } from './shared';

export function PersonalInfoCard({
  user,
  editing,
  name,
  busy,
  onNameChange,
}: {
  user: CurrentUserProfile;
  editing: boolean;
  name: string;
  busy: boolean;
  onNameChange: (value: string) => void;
}) {
  return (
    <div className="w-full rounded-xl border border-[#E2E8F0] bg-white p-6">
      <div className="flex flex-col gap-0.5 border-b border-[#F1F5F9] pb-4">
        <h3 className="text-[14px] leading-5 font-semibold text-[#0F172A]">
          Personal information
        </h3>
        <p className="text-[12px] leading-4 font-normal text-[#64748B]">
          Your name and contact information.
        </p>
      </div>
      <div className="grid grid-cols-1 gap-x-10 gap-y-5 pt-5 sm:grid-cols-2">
        {editing ? (
          <CommonInputText
            id="pf-name"
            label="Full name"
            value={name}
            disabled={busy}
            onChange={(event) => onNameChange(event.target.value)}
            labelClassName="text-[12px] leading-4 font-normal text-[#64748B]"
            className="h-[38px] border-[#E2E8F0] text-[14px] font-medium text-[#0F172A] focus-visible:ring-[#2563EB]"
          />
        ) : (
          <Field label="Full name" value={user.fullName || '—'} />
        )}
        {editing ? (
          <ReadOnlyInputField
            id="pf-email"
            label="Email address"
            value={user.email || '—'}
          />
        ) : (
          <Field label="Email address" value={user.email || '—'} />
        )}
        {editing ? (
          <ReadOnlyInputField
            id="pf-mobile"
            label="Mobile number"
            value={user.phoneNumber || 'Not added'}
          />
        ) : (
          <Field
            label="Mobile number"
            value={user.phoneNumber || 'Not added'}
          />
        )}
        {editing ? (
          <ReadOnlyInputField
            id="pf-designation"
            label="Designation"
            value={roleOrDesignation(user)}
          />
        ) : (
          <Field label="Designation" value={roleOrDesignation(user)} />
        )}
      </div>
    </div>
  );
}
