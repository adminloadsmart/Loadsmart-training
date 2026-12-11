'use client';

import * as React from 'react';
import Link from 'next/link';
import { LogOut, User, UserRound } from 'lucide-react';

import { LogoutDialog } from '@/components/profile/LogoutDialog';
import { roleOrDesignation } from '@/components/profile/shared';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useAuthActions } from '@/hooks/useAuthActions';
import { getAuthUserDisplayName, getInitials } from '@/lib/auth/user';
import { useGetCurrentUserQuery } from '@/store/api/authApi';
import { useAppSelector } from '@/store/hooks';

export function ProfileMenu() {
  const user = useAppSelector((state) => state.auth.user);
  const isAuthenticated = useAppSelector((state) => state.auth.isAuthenticated);
  const { data: currentUser } = useGetCurrentUserQuery(undefined, {
    skip: !isAuthenticated,
  });
  const { logout, isLoggingOut } = useAuthActions();
  const [confirmingLogout, setConfirmingLogout] = React.useState(false);

  const displayName =
    currentUser?.fullName?.trim() || getAuthUserDisplayName(user);
  const nameForInitials =
    currentUser?.fullName?.trim() ||
    user?.fullName?.trim() ||
    user?.name?.trim() ||
    null;
  const initials = getInitials(nameForInitials);
  const designation = currentUser ? roleOrDesignation(currentUser) : null;
  const email = currentUser?.email?.trim() || null;

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label="Account menu"
            className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-secondary text-[11px] font-bold uppercase tracking-wide text-secondary-foreground outline-none transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:h-9 sm:w-9 sm:text-[12px]"
          >
            {currentUser?.profilePhotoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- presigned S3 URL, no fixed domain to allowlist
              <img
                src={currentUser.profilePhotoUrl}
                alt={displayName}
                className="size-full object-cover"
              />
            ) : (
              (initials ?? <UserRound className="h-[16px] w-[16px]" />)
            )}
          </button>
        </DropdownMenuTrigger>

        <DropdownMenuContent
          align="end"
          sideOffset={8}
          className="w-max min-w-[224px] max-w-[340px] rounded-xl p-0"
        >
          <div className="flex items-center gap-3 px-3.5 py-3.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-secondary text-[13px] font-bold uppercase tracking-wide text-secondary-foreground">
              {currentUser?.profilePhotoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element -- presigned S3 URL, no fixed domain to allowlist
                <img
                  src={currentUser.profilePhotoUrl}
                  alt={displayName}
                  className="size-full object-cover"
                />
              ) : (
                (initials ?? <UserRound className="h-[18px] w-[18px]" />)
              )}
            </span>
            <div className="min-w-0">
              {designation ? (
                <p className="truncate text-[11px] font-medium text-text-secondary">
                  {designation}
                </p>
              ) : null}
              <p className="truncate text-[14px] font-bold text-text-primary">
                {displayName}
              </p>
              {email ? (
                <p className="truncate text-[11.5px] text-text-secondary">
                  {email}
                </p>
              ) : null}
            </div>
          </div>

          <DropdownMenuSeparator className="mx-0 my-0" />

          <div className="p-1.5">
            <DropdownMenuItem asChild>
              <Link
                href="/profile"
                className="gap-3 rounded-lg px-2.5 py-1.5 text-[13.5px] font-medium text-text-primary"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <User className="h-[17px] w-[17px]" />
                </span>
                Profile
              </Link>
            </DropdownMenuItem>

            <DropdownMenuItem
              disabled={isLoggingOut}
              onSelect={(event) => {
                event.preventDefault();
                setConfirmingLogout(true);
              }}
              className="gap-3 rounded-lg px-2.5 py-2.5 text-[13.5px] font-semibold text-error focus:text-error"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-error/10 text-error">
                <LogOut className="h-[17px] w-[17px]" />
              </span>
              {isLoggingOut ? 'Logging Out…' : 'Logout'}
            </DropdownMenuItem>
          </div>
        </DropdownMenuContent>
      </DropdownMenu>

      <LogoutDialog
        open={confirmingLogout}
        onOpenChange={setConfirmingLogout}
        user={currentUser}
        loading={isLoggingOut}
        onConfirm={() => {
          setConfirmingLogout(false);
          void logout();
        }}
      />
    </>
  );
}
