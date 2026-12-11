'use client';

import { Suspense, use } from 'react';

import { RoleGuard } from '@/components/auth/guards/RoleGuard';
import { PlacementLoadScreen } from '@/components/placement/load/PlacementLoadScreen';
import { CONSOLE_ACCESS } from '@/data/auth/teams';

/** The placement load page; `id` is the sourcing id (the queue and the alerts link by it). */
export default function PlacementLoadDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);

  return (
    <RoleGuard access={CONSOLE_ACCESS.placementLoads}>
      <Suspense>
        <PlacementLoadScreen sourcingId={id} />
      </Suspense>
    </RoleGuard>
  );
}
