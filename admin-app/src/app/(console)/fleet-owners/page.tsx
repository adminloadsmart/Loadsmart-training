'use client';

import { RoleGuard } from '@/components/auth/guards/RoleGuard';
import { FleetOwnersList } from '@/components/fleet-owners/FleetOwnersList';
import { CONSOLE_ACCESS } from '@/data/auth/teams';

export default function FleetOwnersPage() {
  return (
    <RoleGuard access={CONSOLE_ACCESS.fleetOwners}>
      <FleetOwnersList />
    </RoleGuard>
  );
}
