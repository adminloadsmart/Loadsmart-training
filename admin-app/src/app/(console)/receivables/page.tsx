'use client';

import { RoleGuard } from '@/components/auth/guards/RoleGuard';
import { ReceivablesScreen } from '@/components/receivables/ReceivablesScreen';
import { CONSOLE_ACCESS } from '@/data/auth/teams';

export default function ReceivablesPage() {
  return (
    <RoleGuard access={CONSOLE_ACCESS.receivables}>
      <ReceivablesScreen />
    </RoleGuard>
  );
}
