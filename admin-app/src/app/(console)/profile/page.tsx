'use client';

import { RoleGuard } from '@/components/auth/guards/RoleGuard';
import { ProfileScreen } from '@/components/profile/ProfileScreen';
import { CONSOLE_ACCESS } from '@/data/auth/teams';

export default function ProfilePage() {
  return (
    <RoleGuard access={CONSOLE_ACCESS.console}>
      <ProfileScreen />
    </RoleGuard>
  );
}
