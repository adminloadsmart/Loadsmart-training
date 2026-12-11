'use client';

import * as React from 'react';
import { toast } from 'sonner';

import { CommonLoader } from '@/components/admin/ui/CommonLoader';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  PASSWORD_MAX,
  PASSWORD_MIN,
  TEAM_MEMBER_COPY as COPY,
  TEAM_MEMBER_ERRORS,
} from '@/data/employees-data';
import { getApiErrorMessage } from '@/lib/api/getApiErrorMessage';
import { useResetTeamMemberPasswordMutation } from '@/store/api/organisationsApi';
import type { Staff } from '@/types/organisation';

import { PasswordField } from './PasswordField';

/**
 * Super Admin's "Reset password": type a new one or leave it empty and the backend generates a
 * strong one. Either way it is emailed to the member's work email (no OTP step), and a failed
 * email changes nothing.
 */
export function ResetPasswordDialog({
  member,
  open,
  onOpenChange,
}: {
  member: Staff;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [password, setPassword] = React.useState('');
  const [error, setError] = React.useState<string | undefined>();
  const [resetPassword, { isLoading }] = useResetTeamMemberPasswordMutation();

  const close = (next: boolean) => {
    if (!next) {
      setPassword('');
      setError(undefined);
    }
    onOpenChange(next);
  };

  const submit = async (event: React.MouseEvent) => {
    // Keep the dialog open until the request finishes.
    event.preventDefault();
    if (
      password &&
      (password.length < PASSWORD_MIN || password.length > PASSWORD_MAX)
    ) {
      setError(TEAM_MEMBER_ERRORS.password);
      return;
    }
    try {
      const result = await resetPassword({
        userId: member.id,
        password: password || undefined,
      }).unwrap();
      toast.success(COPY.resetSuccessTitle, {
        description: COPY.resetSuccessDescription(
          result.emailedTo,
          result.generated
        ),
      });
      close(false);
    } catch (failure) {
      toast.error(COPY.resetFailedTitle, {
        description: getApiErrorMessage(failure),
      });
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={close}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{COPY.resetTitle}</AlertDialogTitle>
          <AlertDialogDescription>
            {COPY.resetDescription(member.fullName, member.email ?? '')}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <PasswordField
          id="tm-reset-password"
          label={COPY.resetPasswordLabel}
          value={password}
          onChange={(value) => {
            setPassword(value);
            setError(undefined);
          }}
          placeholder={COPY.passwordPlaceholder}
          hint={COPY.resetPasswordHint}
          error={error}
          showLabel={COPY.showPassword}
          hideLabel={COPY.hidePassword}
        />
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isLoading}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={submit}
            disabled={isLoading}
            aria-busy={isLoading || undefined}
            className="gap-1.5"
          >
            {isLoading ? (
              <CommonLoader
                className="size-3.5 border-current/30 border-t-current"
                label="Loading"
              />
            ) : null}
            {isLoading ? COPY.resetting : COPY.resetConfirm}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
