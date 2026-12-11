'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';

import { CommonLoadingState } from '@/components/admin/ui/CommonLoadingState';
import { EmployeeForm } from '@/components/employees/EmployeeForm';
import { STAFF_ASSIGNABLE_ROLES } from '@/data/employees-data';
import { getApiErrorMessage } from '@/lib/api/getApiErrorMessage';
import {
  useCreateStaffMutation,
  useGetStaffMemberQuery,
  useUpdateStaffMutation,
} from '@/store/api/organisationsApi';
import { useGetRolesQuery } from '@/store/api/rolesApi';
import type {
  EmployeeFormScreenProps,
  StaffFormValues,
} from '@/types/components/employees';
import type { StaffRole } from '@/types/organisation';

export function EmployeeFormScreen({
  employeeId,
  initialRole,
}: EmployeeFormScreenProps) {
  const router = useRouter();
  // Fetched by id, so editing works however long the staff list gets.
  const { data: fetchedEmployee, isLoading: isLoadingStaff } =
    useGetStaffMemberQuery(employeeId ?? '', { skip: !employeeId });
  const { data: roles = [] } = useGetRolesQuery({ scope: 'platform' });
  const [createStaff, { isLoading: isCreating }] = useCreateStaffMutation();
  const [updateStaff, { isLoading: isUpdating }] = useUpdateStaffMutation();

  const employee = employeeId ? (fetchedEmployee ?? null) : null;

  const lockRole =
    !employee &&
    initialRole &&
    STAFF_ASSIGNABLE_ROLES.includes(initialRole as StaffRole)
      ? (initialRole as StaffRole)
      : undefined;

  const handleCancel = () => {
    router.push('/employees');
  };

  const handleSave = async (values: StaffFormValues) => {
    // Backend validates email as an optional `z.string().email()` — an empty
    // string fails that check, so the key must be omitted rather than sent
    // as "". JSON.stringify drops properties whose value is `undefined`.
    const email = values.email.trim() || undefined;
    try {
      if (employee) {
        await updateStaff({
          userId: employee.id,
          fullName: values.fullName,
          phoneNumber: values.phoneNumber,
          email,
          coverage: values.coverage,
        }).unwrap();
        toast.success('Employee profile updated', {
          description: `${values.fullName} is now saved with the latest role and contact details.`,
        });
      } else {
        // A sales hire gets their referral code from the backend in the same request.
        const created = await createStaff({ ...values, email }).unwrap();

        if (created.role === 'sales' && !created.referralCode) {
          toast.warning("Employee added, but couldn't generate their code", {
            description: `Generate one for ${created.fullName} from Referral Codes → Code for an Existing Salesperson.`,
          });
        } else {
          toast.success('Employee added to roster', {
            description: created.referralCode
              ? `${created.fullName} is visible in the staff list — referral code ${created.referralCode.code} is active.`
              : `${created.fullName} is visible in the staff list. Login credentials have not been issued yet.`,
          });
        }
      }
      router.push('/employees');
    } catch (error) {
      toast.error('Could not save employee', {
        description: getApiErrorMessage(error),
      });
    }
  };

  return (
    <CommonLoadingState
      isLoading={!!employeeId && isLoadingStaff}
      label="Loading Employee…"
    >
      {employeeId && !employee ? (
        <div className="rounded-xl border border-border bg-card p-10 text-center">
          <b className="text-sm text-foreground">Employee Not Found</b>
        </div>
      ) : (
        <EmployeeForm
          roles={roles}
          submitting={employee ? isUpdating : isCreating}
          employee={employee}
          lockRole={lockRole}
          onCancel={handleCancel}
          onSave={handleSave}
        />
      )}
    </CommonLoadingState>
  );
}
