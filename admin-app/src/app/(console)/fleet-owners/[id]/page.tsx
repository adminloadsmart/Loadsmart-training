'use client';

import { use } from 'react';

import { RoleGuard } from '@/components/auth/guards/RoleGuard';
import { FleetOwnerDetail } from '@/components/fleet-owners/FleetOwnerDetail';
import { CONSOLE_ACCESS } from '@/data/auth/teams';

export default function FleetOwnerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  return (
    <RoleGuard access={CONSOLE_ACCESS.fleetOwners}>
      <FleetOwnerDetail id={id} />
    </RoleGuard>
  );
}
