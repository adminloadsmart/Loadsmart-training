'use client';

import { use } from 'react';

import { RoleGuard } from '@/components/auth/guards/RoleGuard';
import { ShipperDetail } from '@/components/shippers/ShipperDetail';
import { CONSOLE_ACCESS } from '@/data/auth/teams';

export default function ShipperDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);

  return (
    <RoleGuard access={CONSOLE_ACCESS.shippers}>
      <ShipperDetail tenantId={id} />
    </RoleGuard>
  );
}
