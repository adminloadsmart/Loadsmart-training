'use client';

import { use } from 'react';

import { RoleGuard } from '@/components/auth/guards/RoleGuard';
import { ApLoadPage } from '@/components/payables/load/ApLoadPage';
import { CONSOLE_ACCESS } from '@/data/auth/teams';

export default function PayablesLoadPage({
  params,
}: {
  params: Promise<{ loadId: string }>;
}) {
  const { loadId } = use(params);

  return (
    <RoleGuard access={CONSOLE_ACCESS.payables}>
      <ApLoadPage id={decodeURIComponent(loadId)} />
    </RoleGuard>
  );
}
