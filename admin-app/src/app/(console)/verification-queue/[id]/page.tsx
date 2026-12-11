'use client';

import { use } from 'react';

import { RoleGuard } from '@/components/auth/guards/RoleGuard';
import { VerificationReview } from '@/components/verification-queue/VerificationReview';
import { CONSOLE_ACCESS } from '@/data/auth/teams';
import { showVerificationToast } from '@/lib/verificationQueueToast';

export default function VerificationReviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);

  return (
    <RoleGuard access={CONSOLE_ACCESS.verificationQueue}>
      <VerificationReview appId={id} onToast={showVerificationToast} />
    </RoleGuard>
  );
}
