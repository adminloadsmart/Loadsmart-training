'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence } from 'framer-motion';

import { ReviewPanel } from '@/components/verification-queue/ReviewPanel';
import type { AuthRole } from '@/data/auth/roles';
import { UNSCOPED_DATE_RANGE } from '@/data/common/admin-ui';
import { useOrganisationApps } from '@/hooks/useOrganisationApps';
import { useAppSelector } from '@/store/hooks';
import type { VerificationReviewProps } from '@/types/components/verification-queue';

export function VerificationReview({
  appId,
  onToast,
}: VerificationReviewProps) {
  const router = useRouter();
  const role = useAppSelector((state) => state.auth.role) as AuthRole;
  const [notifications, setNotifications] = React.useState<string[]>([]);

  // Badge counts on the reassignment dropdowns/Role-wise assignment card —
  // unscoped by date (not the shared DEFAULT_DATE_RANGE) so they agree with
  // the Employees screen's "Live workload" column, which is also computed
  // from an unscoped organisation fetch. The individual application being
  // reviewed is fetched separately, by id, inside ReviewPanel.
  const { apps } = useOrganisationApps(UNSCOPED_DATE_RANGE, '');

  const handleBack = React.useCallback(() => {
    router.push('/verification-queue');
  }, [router]);

  const handleNotify = React.useCallback((msg: string) => {
    setNotifications((prev) => [msg, ...prev]);
  }, []);

  return (
    <div className="flex flex-col gap-0 relative">
      <AnimatePresence>
        <ReviewPanel
          appId={appId}
          key="verification-queue-review"
          apps={apps}
          onBack={handleBack}
          onToast={onToast}
          onNotify={handleNotify}
          role={role}
        />
      </AnimatePresence>
    </div>
  );
}
