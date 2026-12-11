'use client';

import * as React from 'react';
import { toast } from 'sonner';

import { AdminReferralView } from '@/components/referral-codes/AdminReferralView';
import { SalesReferralView } from '@/components/referral-codes/SalesReferralView';
import { AUTH_ROLES, type AuthRole } from '@/data/auth/roles';
import { REFERRAL_CODES_PAGE_SIZE } from '@/data/referral-code-data';
import { getApiErrorMessage } from '@/lib/api/getApiErrorMessage';
import { useGetStaffQuery } from '@/store/api/organisationsApi';
import {
  useCreateReferralCodeMutation,
  useDeleteReferralCodeMutation,
  useGetReferralCodesQuery,
  useGetReferralCodesSummaryQuery,
  useSetReferralCodeStatusMutation,
  useUpdateReferralCodeMutation,
} from '@/store/api/referralCodesApi';
import { useAppSelector } from '@/store/hooks';
import type {
  EditReferralValues,
  GenerateReferralValues,
} from '@/types/components/referral-codes';
import type { ReferralCodeSettableStatus } from '@/types/referral-code';

export function ReferralCodesScreen() {
  const role = useAppSelector((state) => state.auth.role) as AuthRole;
  const user = useAppSelector((state) => state.auth.user);
  const isAdmin = role === AUTH_ROLES.platformAdmin;

  const [page, setPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(REFERRAL_CODES_PAGE_SIZE);

  const { data: codesData, isLoading: isCodesLoading } =
    useGetReferralCodesQuery({ page, limit: pageSize }, { skip: !isAdmin });
  const { data: summary } = useGetReferralCodesSummaryQuery(undefined, {
    skip: !isAdmin,
  });
  const { data: salesStaffData, isLoading: isStaffLoading } = useGetStaffQuery(
    { role: 'sales', limit: 100 },
    { skip: !isAdmin }
  );
  const codes = codesData?.items ?? [];
  // Deleting the last code on a later page would leave it empty — step back one.
  if (codesData && codes.length === 0 && page > 1) setPage(page - 1);
  const salesStaff = salesStaffData?.items ?? [];

  const [createReferralCode, { isLoading: isGenerating }] =
    useCreateReferralCodeMutation();
  const [updateReferralCode, { isLoading: isSaving }] =
    useUpdateReferralCodeMutation();
  const [setReferralCodeStatus, { isLoading: isUpdatingStatus }] =
    useSetReferralCodeStatusMutation();
  const [deleteReferralCode, { isLoading: isDeleting }] =
    useDeleteReferralCodeMutation();

  const handleGenerate = async (values: GenerateReferralValues) => {
    try {
      await createReferralCode({
        code: values.code,
        ownerUserId: values.ownerUserId,
        validUntil: values.validUntil,
      }).unwrap();
      toast.success('Referral code is live', {
        description: `Code ${values.code} now attributes signups to the selected salesperson.`,
      });
      return true;
    } catch (error) {
      toast.error('Could not create referral code', {
        description: getApiErrorMessage(error),
      });
      return false;
    }
  };

  const handleEdit = async (id: string, values: EditReferralValues) => {
    try {
      await updateReferralCode({ referralCodeId: id, ...values }).unwrap();
      toast.success('Referral code updated', {
        description: 'The latest code details have been saved.',
      });
      return true;
    } catch (error) {
      toast.error('Could not update referral code', {
        description: getApiErrorMessage(error),
      });
      return false;
    }
  };

  const handleSetStatus = async (
    id: string,
    status: ReferralCodeSettableStatus
  ) => {
    try {
      await setReferralCodeStatus({ referralCodeId: id, status }).unwrap();
      if (status === 'revoked') {
        toast.success('Referral code deactivated', {
          description: 'New signups can no longer use this code.',
        });
      } else {
        toast.success('Referral code reactivated', {
          description: 'The code is live again and can be used at signup.',
        });
      }
      return true;
    } catch (error) {
      toast.error(
        status === 'revoked'
          ? 'Could not deactivate referral code'
          : 'Could not reactivate referral code',
        { description: getApiErrorMessage(error) }
      );
      return false;
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteReferralCode(id).unwrap();
      toast.success('Referral code deleted', {
        description: 'The code has been removed from the referral list.',
      });
      return true;
    } catch (error) {
      toast.error('Could not delete referral code', {
        description: getApiErrorMessage(error),
      });
      return false;
    }
  };

  if (!isAdmin) {
    return <SalesReferralView ownerName={user?.name ?? ''} />;
  }

  return (
    <AdminReferralView
      codes={codes}
      total={codesData?.total ?? 0}
      summary={summary}
      page={page}
      pageSize={pageSize}
      onPageChange={setPage}
      onPageSizeChange={(next) => {
        setPageSize(next);
        setPage(1);
      }}
      isCodesLoading={isCodesLoading}
      salesStaff={salesStaff}
      isStaffLoading={isStaffLoading}
      isGenerating={isGenerating}
      isSaving={isSaving}
      isUpdatingStatus={isUpdatingStatus}
      isDeleting={isDeleting}
      onSetStatus={handleSetStatus}
      onEdit={handleEdit}
      onDelete={handleDelete}
      onGenerate={handleGenerate}
    />
  );
}
