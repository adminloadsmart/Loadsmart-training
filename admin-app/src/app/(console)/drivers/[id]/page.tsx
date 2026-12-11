'use client';

import { use } from 'react';

import { RoleGuard } from '@/components/auth/guards/RoleGuard';
import { DriverDetail } from '@/components/drivers/DriverDetail';
import { CONSOLE_ACCESS } from '@/data/auth/teams';

export default function DriverDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  return (
    <RoleGuard access={CONSOLE_ACCESS.drivers}>
      <DriverDetail id={id} />
    </RoleGuard>
  );
}
