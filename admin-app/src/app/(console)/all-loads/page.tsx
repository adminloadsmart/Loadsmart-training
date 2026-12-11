'use client';

import { RoleGuard } from '@/components/auth/guards/RoleGuard';
import { AllLoadsScreen } from '@/components/all-loads/AllLoadsScreen';
import { CONSOLE_ACCESS } from '@/data/auth/teams';

export default function AllLoadsPage() {
  return (
    <RoleGuard access={CONSOLE_ACCESS.allLoads}>
      <AllLoadsScreen />
    </RoleGuard>
  );
}
