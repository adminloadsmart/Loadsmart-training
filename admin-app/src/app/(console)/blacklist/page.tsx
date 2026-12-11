'use client';

import { RoleGuard } from '@/components/auth/guards/RoleGuard';
import { BlacklistScreen } from '@/components/blacklist/BlacklistScreen';
import { CONSOLE_ACCESS } from '@/data/auth/teams';

export default function BlacklistPage() {
  return (
    <RoleGuard access={CONSOLE_ACCESS.blacklist}>
      <BlacklistScreen />
    </RoleGuard>
  );
}
