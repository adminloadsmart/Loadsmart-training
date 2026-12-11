import { RoleGuard } from '@/components/auth/guards/RoleGuard';
import { EmployeesScreen } from '@/components/employees/EmployeesScreen';
import { CONSOLE_ACCESS } from '@/data/auth/teams';

export default function EmployeesPage() {
  return (
    <RoleGuard access={CONSOLE_ACCESS.teamMembers}>
      <EmployeesScreen />
    </RoleGuard>
  );
}
