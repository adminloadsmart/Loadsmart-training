'use client';

import { use } from 'react';

import { RoleGuard } from '@/components/auth/guards/RoleGuard';
import { TrackingMapScreen } from '@/components/tracking/map/TrackingMapScreen';
import { TrackingSocketProvider } from '@/components/tracking/map/TrackingSocketProvider';
import { CONSOLE_ACCESS } from '@/data/auth/teams';

export default function TrackingLoadMapPage({
  params,
}: {
  params: Promise<{ loadId: string }>;
}) {
  const { loadId } = use(params);

  return (
    <RoleGuard access={CONSOLE_ACCESS.trackingLoads}>
      <TrackingSocketProvider>
        <TrackingMapScreen loadId={loadId} />
      </TrackingSocketProvider>
    </RoleGuard>
  );
}
