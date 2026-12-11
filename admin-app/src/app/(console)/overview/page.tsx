'use client';

import { RoleGuard } from '@/components/auth/guards/RoleGuard';
import { AnalyticsScreen } from '@/components/analytics/AnalyticsScreen';
import { CONSOLE_ACCESS } from '@/data/auth/teams';

export default function AnalyticsPage() {
  return (
    <RoleGuard access={CONSOLE_ACCESS.analytics}>
      <AnalyticsScreen />
    </RoleGuard>
  );
}
