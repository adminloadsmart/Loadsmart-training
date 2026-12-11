'use client';

import { Suspense } from 'react';

import { RoleGuard } from '@/components/auth/guards/RoleGuard';
import { DriversList } from '@/components/drivers/DriversList';
import { CONSOLE_ACCESS } from '@/data/auth/teams';

export default function DriversPage() {
  return (
    <RoleGuard access={CONSOLE_ACCESS.drivers}>
      {/* DriversList reads ?brokerId= (useSearchParams). */}
      <Suspense>
        <DriversList />
      </Suspense>
    </RoleGuard>
  );
}
