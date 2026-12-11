'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence } from 'framer-motion';

import { FloorApprovalsPanel } from '@/components/placement/approvals/FloorApprovalsPanel';
import { QueueList } from '@/components/verification-queue/QueueList';
import { CONSOLE_TEAMS } from '@/data/auth/teams';
import { DEFAULT_DATE_RANGE } from '@/data/common/admin-ui';
import { useConsoleAccess } from '@/hooks/useConsoleAccess';
import { useVerificationQueue } from '@/hooks/useOrganisationApps';
import type {
  QueueTab,
  VerificationQueueProps,
} from '@/types/components/verification-queue';
import type { DateRange } from '@/types/common';
import { QUEUE_PAGE_SIZE } from '@/data/verification-queue-data';

export function VerificationQueue({ onToast }: VerificationQueueProps) {
  const router = useRouter();
  const { team } = useConsoleAccess();
  const [tab, setTab] = React.useState<QueueTab>('all');
  const [search, setSearch] = React.useState('');
  const [range, setRange] = React.useState<DateRange>(DEFAULT_DATE_RANGE);

  const [page, setPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(QUEUE_PAGE_SIZE);

  // Any change to what's being listed starts again from page 1.
  const resetKey = `${tab}|${search}|${JSON.stringify(range)}`;
  const [prevResetKey, setPrevResetKey] = React.useState(resetKey);
  if (prevResetKey !== resetKey) {
    setPrevResetKey(resetKey);
    if (page !== 1) setPage(1);
  }

  const { apps, total, summary, isLoading } = useVerificationQueue({
    range,
    search,
    tab,
    page,
    pageSize,
  });

  const handlePageSizeChange = React.useCallback((next: number) => {
    setPageSize(next);
    setPage(1);
  }, []);

  const showToast = React.useCallback(
    (msg: string) => {
      onToast?.(msg);
    },
    [onToast]
  );

  const handleReview = React.useCallback(
    (id: string) => {
      router.push(`/verification-queue/${id}`);
    },
    [router]
  );

  return (
    <div className="relative flex h-full min-h-0 flex-col gap-0">
      {/* Super Admin's Approvals also carries Placement's below-floor prices. */}
      {team === CONSOLE_TEAMS.superAdmin ? <FloorApprovalsPanel /> : null}
      <AnimatePresence>
        <QueueList
          apps={apps}
          total={total}
          summary={summary}
          page={page}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={handlePageSizeChange}
          isLoading={isLoading}
          key="verification-queue-list"
          tab={tab}
          range={range}
          search={search}
          onTabChange={setTab}
          onRangeChange={setRange}
          onSearchChange={setSearch}
          onReview={handleReview}
          onPublish={handleReview}
          onNotify={showToast}
        />
      </AnimatePresence>
    </div>
  );
}
