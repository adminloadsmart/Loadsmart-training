'use client';

import { RoleGuard } from '@/components/auth/guards/RoleGuard';
import { SettingsScreen } from '@/components/settings/SettingsScreen';
import { CONSOLE_ACCESS } from '@/data/auth/teams';

export default function SettingsPage() {
  return (
    <RoleGuard access={CONSOLE_ACCESS.settings}>
      <SettingsScreen />
    </RoleGuard>
  );
}
