import { AlertTriangle } from 'lucide-react';

import { AlertDialog, AlertDialogContent } from '@/components/ui/alert-dialog';
import type { CurrentUserProfile } from '@/types/auth';
import { PillButton, roleOrDesignation } from './shared';

export function LogoutDialog({
  open,
  onOpenChange,
  user,
  loading,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: CurrentUserProfile | undefined;
  loading: boolean;
  onConfirm: () => void;
}) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="max-w-[448px] gap-6 rounded-xl border border-[#E2E8F0] p-6">
        <div className="flex items-start gap-3.5">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full border border-[#FEE2E2] bg-[#FEF2F2]">
            <AlertTriangle
              className="size-5 text-[#DC2626]"
              strokeWidth={1.5}
            />
          </span>
          <div className="flex flex-col gap-1.5">
            <h3 className="text-[16px] leading-6 font-semibold text-[#0F172A]">
              Log out of LoadSmart?
            </h3>
            <p className="text-[12px] leading-5 font-normal text-[#5A687C]">
              You are currently signed in as{' '}
              {user ? roleOrDesignation(user) : 'this account'}{' '}
              {user?.email ? `(${user.email})` : ''}. You will need to sign back
              in to access the admin console.
            </p>
          </div>
        </div>
        <div className="flex items-center justify-end gap-3">
          <PillButton
            variant="outline"
            disabled={loading}
            onClick={() => onOpenChange(false)}
            className="px-4 py-2"
            label="Cancel"
          />
          <PillButton
            variant="dangerSolid"
            disabled={loading}
            isLoading={loading}
            loadingText="Logging out…"
            onClick={onConfirm}
            className="px-4 py-2 disabled:opacity-60"
            label="Log out"
          />
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}
