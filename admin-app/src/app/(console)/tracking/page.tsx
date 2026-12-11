'use client';

import { RoleGuard } from '@/components/auth/guards/RoleGuard';
import { TrackingDashboard } from '@/components/tracking/queue/TrackingDashboard';
import { CONSOLE_ACCESS } from '@/data/auth/teams';

export default function TrackingPage() {
  return (
    <RoleGuard access={CONSOLE_ACCESS.trackingLoads}>
      <TrackingDashboard />
    </RoleGuard>
  );
}
