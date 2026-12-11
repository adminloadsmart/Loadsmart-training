'use client';

import { RoleGuard } from '@/components/auth/guards/RoleGuard';
import { ChangePasswordScreen } from '@/components/profile/ChangePasswordScreen';
import { CONSOLE_ACCESS } from '@/data/auth/teams';

export default function ChangePasswordPage() {
  return (
    <RoleGuard access={CONSOLE_ACCESS.console}>
      <ChangePasswordScreen />
    </RoleGuard>
  );
}
