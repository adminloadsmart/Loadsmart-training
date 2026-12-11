'use client';

import { RoleGuard } from '@/components/auth/guards/RoleGuard';
import { ShippersList } from '@/components/shippers/ShippersList';
import { CONSOLE_ACCESS } from '@/data/auth/teams';

export default function ShippersPage() {
  return (
    <RoleGuard access={CONSOLE_ACCESS.shippers}>
      <ShippersList />
    </RoleGuard>
  );
}
