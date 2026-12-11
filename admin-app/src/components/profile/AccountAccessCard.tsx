import Link from 'next/link';
import { Info } from 'lucide-react';

import { formatRole } from '@/lib/auth/user';
import type { CurrentUserProfile } from '@/types/auth';
import { Field, PillButton } from './shared';

export function AccountAccessCard({ user }: { user: CurrentUserProfile }) {
  return (
    <div className="w-full rounded-xl border border-[#E2E8F0] bg-white p-6">
      <div className="flex items-start justify-between gap-4 border-b border-[#F1F5F9] pb-4">
        <div className="flex flex-col gap-0.5">
          <h3 className="text-[14px] leading-5 font-semibold text-[#0F172A]">
            Account & access
          </h3>
          <p className="text-[12px] leading-4 font-normal text-[#64748B]">
            Managed by your administrator.
          </p>
        </div>
        <Info
          className="mt-0.5 size-4 shrink-0 text-[#64748B]"
          strokeWidth={1.2}
        />
      </div>
      <div className="grid grid-cols-1 gap-x-10 gap-y-5 py-5 sm:grid-cols-2">
        <Field label="Assigned role" value={formatRole(user.role)} />
        <Field label="Department" value={user.department || '—'} />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#F1F5F9] pt-5">
        <div className="flex flex-col gap-0.5">
          <h4 className="text-[14px] leading-5 font-semibold text-[#0F172A]">
            Password & security
          </h4>
          <p className="text-[12px] leading-4 font-normal text-[#64748B]">
            {user.hasPassword
              ? 'Last changed 3 months ago.'
              : 'No password set — you sign in with an OTP.'}
          </p>
        </div>
        <Link href="/profile/change-password">
          <PillButton
            variant="link"
            className="px-3.5 py-3"
            label="Change Password"
          />
        </Link>
      </div>
    </div>
  );
}
