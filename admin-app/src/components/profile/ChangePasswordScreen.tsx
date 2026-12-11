'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';

import { CommonLoadingState } from '@/components/admin/ui/CommonLoadingState';
import { getApiErrorMessage } from '@/lib/api/getApiErrorMessage';
import {
  useChangePasswordMutation,
  useGetCurrentUserQuery,
} from '@/store/api/authApi';
import { PasswordField } from './PasswordField';
import {
  PasswordRequirementsCard,
  passwordMeetsRequirements,
} from './PasswordRequirementsCard';
import { SecurityInfoCard } from './SecurityInfoCard';
import { PillButton, roleOrDesignation } from './shared';

export function ChangePasswordScreen() {
  const router = useRouter();
  const { data: user, isLoading } = useGetCurrentUserQuery();
  const [changePassword, { isLoading: isSubmitting }] =
    useChangePasswordMutation();
  const [currentPassword, setCurrentPassword] = React.useState('');
  const [newPassword, setNewPassword] = React.useState('');
  const [confirmPassword, setConfirmPassword] = React.useState('');

  const passwordsMatch =
    confirmPassword.length > 0 && newPassword === confirmPassword;
  const canSubmit =
    currentPassword.length > 0 &&
    passwordMeetsRequirements(newPassword) &&
    passwordsMatch &&
    !isSubmitting;

  const discard = () => {
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
  };

  const submit = async () => {
    if (!canSubmit) return;
    try {
      await changePassword({
        currentPassword,
        newPassword,
        confirmPassword,
      }).unwrap();
      toast.success('Password updated');
      router.push('/profile');
    } catch (error) {
      toast.error('Could not update password', {
        description: getApiErrorMessage(error),
      });
    }
  };

  return (
    <CommonLoadingState isLoading={isLoading}>
      {user ? (
        <div className="flex w-full flex-col">
          <button
            type="button"
            onClick={() => router.back()}
            className="inline-flex w-fit items-center gap-2 py-3 text-[14px] leading-5 font-medium text-[#334155] hover:text-primary"
          >
            <ArrowLeft className="size-4" strokeWidth={1.6} />
            Back
          </button>

          <div className="flex flex-col gap-1 py-5">
            <h1 className="text-[24px] leading-8 font-semibold tracking-[-0.6px] text-[#0F172A]">
              Change Password
            </h1>
            <p className="text-[12px] leading-4 font-normal text-[#64748B]">
              Update your password to keep your {roleOrDesignation(user)}{' '}
              account secure.
            </p>
          </div>

          <div className="flex w-full flex-col items-start gap-5 lg:flex-row">
            <div className="flex w-full flex-col gap-5 rounded-xl border border-[#E2E8F0] bg-white px-6 pb-6 pt-8 lg:max-w-[672px]">
              <PasswordField
                id="cp-current"
                label="Current password"
                placeholder="Enter current password"
                value={currentPassword}
                onChange={setCurrentPassword}
              />
              <PasswordField
                id="cp-new"
                label="New password"
                placeholder="Enter new password"
                value={newPassword}
                onChange={setNewPassword}
              />
              <PasswordField
                id="cp-confirm"
                label="Confirm new password"
                placeholder="Re-enter new password"
                value={confirmPassword}
                onChange={setConfirmPassword}
                error={
                  confirmPassword.length > 0 && !passwordsMatch
                    ? 'Passwords do not match'
                    : undefined
                }
              />

              <div className="flex items-center justify-end gap-2.5 border-t border-[#F1F5F9] pt-2">
                <PillButton
                  variant="outline"
                  disabled={isSubmitting}
                  onClick={discard}
                  className="px-4 py-3"
                  label="Discard"
                />
                <PillButton
                  variant="primary"
                  disabled={!canSubmit}
                  isLoading={isSubmitting}
                  loadingText="Updating…"
                  onClick={submit}
                  className="px-4 py-3"
                  label="Update Password"
                />
              </div>
            </div>

            <div className="flex w-full flex-1 flex-col gap-5">
              <PasswordRequirementsCard password={newPassword} />
              <SecurityInfoCard updatedAt={user.updatedAt} />
            </div>
          </div>
        </div>
      ) : null}
    </CommonLoadingState>
  );
}
