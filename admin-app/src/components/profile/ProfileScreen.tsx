'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';

import { CommonLoadingState } from '@/components/admin/ui/CommonLoadingState';
import { useAuthActions } from '@/hooks/useAuthActions';
import { usePresignedUpload } from '@/hooks/usePresignedUpload';
import { getApiErrorMessage } from '@/lib/api/getApiErrorMessage';
import {
  useGetCurrentUserQuery,
  useUpdateProfileMutation,
} from '@/store/api/authApi';
import { AccountAccessCard } from './AccountAccessCard';
import { LogoutDialog } from './LogoutDialog';
import { PersonalInfoCard } from './PersonalInfoCard';
import { ProfileSummaryCard } from './ProfileSummaryCard';
import { PillButton } from './shared';

export function ProfileScreen() {
  const router = useRouter();
  const { data: user, isLoading } = useGetCurrentUserQuery();
  const { logout, isLoggingOut } = useAuthActions();
  const [updateProfile, { isLoading: isSaving }] = useUpdateProfileMutation();
  const { upload, isUploading } = usePresignedUpload();

  const [editing, setEditing] = React.useState(false);
  const [name, setName] = React.useState('');
  const [confirmingLogout, setConfirmingLogout] = React.useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  // Reset the editable name whenever a fresh user object arrives (first
  // load, or after a save/photo update refetches it) — done during render,
  // per React's guidance, rather than via a setState-in-effect.
  const [syncedUser, setSyncedUser] = React.useState(user);
  if (user !== syncedUser) {
    setSyncedUser(user);
    setName(user?.fullName ?? '');
  }

  const saveName = async () => {
    try {
      await updateProfile({ name: name.trim() }).unwrap();
      toast.success('Profile updated');
      setEditing(false);
    } catch (error) {
      toast.error('Could not update profile', {
        description: getApiErrorMessage(error),
      });
    }
  };

  const handlePhotoPick = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      const fileRecord = await upload(file, 'profile');
      await updateProfile({ profilePhotoKey: fileRecord.key }).unwrap();
      toast.success('Profile photo updated');
    } catch (error) {
      toast.error('Could not upload photo', {
        description:
          error instanceof Error ? error.message : getApiErrorMessage(error),
      });
    }
  };

  const removePhoto = async () => {
    try {
      await updateProfile({ profilePhotoKey: null }).unwrap();
      toast.success('Profile photo removed');
    } catch (error) {
      toast.error('Could not remove photo', {
        description: getApiErrorMessage(error),
      });
    }
  };

  const busy = isSaving || isUploading;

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

          <div className="flex flex-wrap items-start justify-between gap-3 py-5">
            <div className="flex flex-col gap-1">
              <h1 className="text-[24px] leading-8 font-semibold tracking-[-0.6px] text-[#0F172A]">
                My Profile
              </h1>
              <p className="text-[12px] leading-4 font-normal text-[#64748B]">
                Manage your personal information and profile photo.
              </p>
            </div>
            <div className="flex items-center gap-3">
              {editing ? (
                <>
                  <PillButton
                    variant="outline"
                    disabled={busy}
                    className="px-4 py-2.5"
                    onClick={() => {
                      setName(user.fullName ?? '');
                      setEditing(false);
                    }}
                    label="Cancel"
                  />
                  <PillButton
                    variant="primary"
                    disabled={busy || !name.trim()}
                    className="px-4 py-2.5"
                    onClick={saveName}
                    label="Save Changes"
                  />
                </>
              ) : (
                <>
                  <PillButton
                    variant="danger"
                    className="px-4 py-2.5"
                    onClick={() => setConfirmingLogout(true)}
                    label="Logout"
                  />
                  <PillButton
                    variant="primary"
                    className="px-4 py-2.5"
                    onClick={() => setEditing(true)}
                    label="Edit Profile"
                  />
                </>
              )}
            </div>
          </div>

          <div className="flex flex-col items-start gap-5 lg:flex-row">
            <ProfileSummaryCard
              user={user}
              editing={editing}
              busy={busy}
              fileInputRef={fileInputRef}
              onPickPhoto={handlePhotoPick}
              onRemovePhoto={removePhoto}
            />
            <div className="flex min-w-0 w-full flex-1 flex-col gap-5">
              <PersonalInfoCard
                user={user}
                editing={editing}
                name={name}
                busy={busy}
                onNameChange={setName}
              />
              <AccountAccessCard user={user} />
            </div>
          </div>
        </div>
      ) : null}

      <LogoutDialog
        open={confirmingLogout}
        onOpenChange={setConfirmingLogout}
        user={user}
        loading={isLoggingOut}
        onConfirm={() => {
          setConfirmingLogout(false);
          void logout();
        }}
      />
    </CommonLoadingState>
  );
}
