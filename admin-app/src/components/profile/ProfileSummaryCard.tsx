import * as React from 'react';
import { Camera } from 'lucide-react';

import { formatRole, getInitials } from '@/lib/auth/user';
import type { CurrentUserProfile } from '@/types/auth';
import { PillButton, formatDate, roleOrDesignation } from './shared';

export function ProfileSummaryCard({
  user,
  editing,
  busy,
  fileInputRef,
  onPickPhoto,
  onRemovePhoto,
}: {
  user: CurrentUserProfile;
  editing: boolean;
  busy: boolean;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  onPickPhoto: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onRemovePhoto: () => void;
}) {
  return (
    <div className="flex w-full flex-col items-center rounded-xl border border-[#E2E8F0] bg-white p-6 lg:w-[310px] lg:shrink-0">
      <div className="relative flex size-24 items-center justify-center overflow-hidden rounded-full border border-[#DBEAFE] bg-[#EFF6FF]">
        {user.profilePhotoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- presigned S3 URL, no fixed domain to allowlist
          <img
            src={user.profilePhotoUrl}
            alt={user.fullName ?? 'Profile photo'}
            className="size-full object-cover"
          />
        ) : (
          <span className="text-[24px] leading-8 font-semibold text-[#2563EB]">
            {getInitials(user.fullName) ?? '—'}
          </span>
        )}
      </div>
      <h2 className="mt-4 text-[18px] leading-7 font-semibold text-[#0F172A]">
        {user.fullName || 'Unnamed'}
      </h2>
      <p className="mt-0.5 text-[12px] leading-4 font-normal text-[#64748B]">
        {roleOrDesignation(user)}
      </p>
      <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
        <span className="rounded-[6px] bg-[#EFF6FF] px-2.5 py-0.5 text-[11px] leading-4 font-semibold text-[#2563EB]">
          {formatRole(user.role)}
        </span>
        <span className="flex items-center gap-1.5 rounded-[6px] bg-[#ECFDF5] px-2.5 py-0.5 text-[11px] leading-4 font-semibold text-[#059669]">
          <span className="size-1.5 rounded-full bg-[#059669]" />
          Active
        </span>
      </div>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png"
        className="hidden"
        onChange={onPickPhoto}
      />
      {editing ? (
        <div className="mt-5 flex items-center gap-2">
          <PillButton
            variant="outline"
            disabled={busy}
            onClick={() => fileInputRef.current?.click()}
            className="px-3 py-1.5"
            label={
              <span className="flex items-center gap-1.5">
                <Camera className="size-3.5 text-[#64748B]" strokeWidth={1.4} />
                Upload new photo
              </span>
            }
          />
          {user.profilePhotoUrl ? (
            <PillButton
              variant="danger"
              disabled={busy}
              onClick={onRemovePhoto}
              className="px-2.5 py-1.5 font-medium"
              label="Remove"
            />
          ) : null}
        </div>
      ) : (
        <PillButton
          variant="outline"
          disabled={busy}
          onClick={() => fileInputRef.current?.click()}
          className="mt-5 px-3.5 py-2"
          label={
            <span className="flex items-center gap-1.5">
              <Camera className="size-3.5 text-[#64748B]" strokeWidth={1.4} />
              Change photo
            </span>
          }
        />
      )}

      <div className="mt-6 w-full border-t border-[#F1F5F9] pt-3" />

      <div className="flex w-full flex-col gap-3">
        <div className="flex items-center justify-between">
          <span className="text-[12px] leading-4 font-normal text-[#64748B]">
            Organisation
          </span>
          <span className="text-[12px] leading-4 font-semibold text-[#0F172A]">
            LoadSmart
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-[12px] leading-4 font-normal text-[#64748B]">
            Account type
          </span>
          <span className="text-[12px] leading-4 font-semibold text-[#0F172A]">
            Internal staff
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-[12px] leading-4 font-normal text-[#64748B]">
            Last updated
          </span>
          <span className="text-[12px] leading-4 font-semibold text-[#0F172A]">
            {user.updatedAt !== user.createdAt
              ? formatDate(user.updatedAt)
              : 'Not edited yet'}
          </span>
        </div>
      </div>
    </div>
  );
}
