import { RoleGuard } from '@/components/auth/guards/RoleGuard';
import { EmployeeFormScreen } from '@/components/employees/EmployeeFormScreen';
import { CONSOLE_ACCESS } from '@/data/auth/teams';

export default async function NewEmployeePage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string }>;
}) {
  const { role } = await searchParams;

  return (
    <RoleGuard access={CONSOLE_ACCESS.teamMembers}>
      <EmployeeFormScreen initialRole={role} />
    </RoleGuard>
  );
}
