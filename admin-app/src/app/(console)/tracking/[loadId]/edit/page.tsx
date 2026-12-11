'use client';

import { use } from 'react';

import { RoleGuard } from '@/components/auth/guards/RoleGuard';
import { EditLoadScreen } from '@/components/tracking/edit/EditLoadScreen';
import { CONSOLE_ACCESS } from '@/data/auth/teams';

export default function EditTrackingLoadPage({
  params,
}: {
  params: Promise<{ loadId: string }>;
}) {
  const { loadId } = use(params);

  return (
    <RoleGuard access={CONSOLE_ACCESS.trackingLoads}>
      <EditLoadScreen loadId={loadId} />
    </RoleGuard>
  );
}
