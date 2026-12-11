'use client';

import { use } from 'react';

import { RoleGuard } from '@/components/auth/guards/RoleGuard';
import { EmployeeFormScreen } from '@/components/employees/EmployeeFormScreen';
import { CONSOLE_ACCESS } from '@/data/auth/teams';

export default function EditEmployeePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);

  return (
    <RoleGuard access={CONSOLE_ACCESS.teamMembers}>
      <EmployeeFormScreen employeeId={id} />
    </RoleGuard>
  );
}
