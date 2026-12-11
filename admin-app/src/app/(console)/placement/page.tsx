'use client';

import { RoleGuard } from '@/components/auth/guards/RoleGuard';
import { PlacementQueueScreen } from '@/components/placement/queue/PlacementQueueScreen';
import { CONSOLE_ACCESS } from '@/data/auth/teams';

export default function PlacementPage() {
  return (
    <RoleGuard access={CONSOLE_ACCESS.placementLoads}>
      <PlacementQueueScreen />
    </RoleGuard>
  );
}
