'use client';

import { RoleGuard } from '@/components/auth/guards/RoleGuard';
import { VerificationQueue } from '@/components/verification-queue/VerificationQueue';
import { CONSOLE_ACCESS } from '@/data/auth/teams';
import { showVerificationToast } from '@/lib/verificationQueueToast';

export default function VerificationQueuePage() {
  return (
    <RoleGuard access={CONSOLE_ACCESS.verificationQueue}>
      <VerificationQueue onToast={showVerificationToast} />
    </RoleGuard>
  );
}
