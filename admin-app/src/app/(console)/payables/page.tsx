'use client';

import { Suspense } from 'react';

import { RoleGuard } from '@/components/auth/guards/RoleGuard';
import { ApQueue } from '@/components/payables/queue/ApQueue';
import { CONSOLE_ACCESS } from '@/data/auth/teams';

export default function PayablesPage() {
  return (
    <RoleGuard access={CONSOLE_ACCESS.payables}>
      <Suspense>
        <ApQueue />
      </Suspense>
    </RoleGuard>
  );
}
