'use client';

import { use } from 'react';

import { RoleGuard } from '@/components/auth/guards/RoleGuard';
import { TrackingLoadDetailScreen } from '@/components/tracking/detail/TrackingLoadDetailScreen';
import { CONSOLE_ACCESS } from '@/data/auth/teams';

export default function TrackingLoadDetailPage({
  params,
}: {
  params: Promise<{ loadId: string }>;
}) {
  const { loadId } = use(params);

  return (
    <RoleGuard access={CONSOLE_ACCESS.trackingLoads}>
      <TrackingLoadDetailScreen loadId={loadId} />
    </RoleGuard>
  );
}
