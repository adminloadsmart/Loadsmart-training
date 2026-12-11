'use client';

import { format } from 'date-fns';
import { motion } from 'framer-motion';

import { CommonButton } from '@/components/admin/ui/CommonButton';
import { CommonCopyButton } from '@/components/admin/ui/CommonCopyButton';
import {
  CommonDataTable,
  CommonEmptyState,
} from '@/components/admin/ui/CommonDataTable';
import { CommonDateRangeFilter } from '@/components/admin/ui/CommonDateRangeFilter';
import { CommonFilterBar } from '@/components/admin/ui/CommonFilterBar';
import { CommonPagination } from '@/components/admin/ui/CommonPagination';
import { CommonSearchInput } from '@/components/admin/ui/CommonSearchInput';
import { CommonTabs } from '@/components/admin/ui/CommonTabs';
import { Pip } from '@/components/admin/ui/Pip';
import { TableLoadingState } from '@/components/admin/ui/TableLoadingState';
import { SummaryCards } from '@/components/verification-queue/SummaryCards';
import { getOrderedRevealMotion } from '@/lib/animations';
import { LIST_TABLE_MIN_HEIGHT } from '@/data/common/admin-ui';
import { stageLabel } from '@/data/online-kyc-desk-data';
import {
  buildSummaryCards,
  tabCount,
  vqTabs,
} from '@/data/verification-queue-data';
import {
  QUEUE_TABLE_COLUMN_WIDTHS,
  QUEUE_TABLE_HEADERS,
} from '@/data/verification-queue-ui';
import type { QueueListProps } from '@/types/components/verification-queue';

export function QueueList({
  apps,
  total,
  summary,
  page,
  pageSize,
  onPageChange,
  onPageSizeChange,
  isLoading = false,
  tab,
  range,
  search,
  onTabChange,
  onRangeChange,
  onSearchChange,
  onReview,
  onNotify,
}: QueueListProps) {
  // Search is applied server-side (organization.repository.ts) against
  // name/companyLegalName only — apps is already scoped to that match, so
  // no client-side re-filter here. A local filter on company/id/city/gst
  // would both promise search fields the backend doesn't support and
  // incorrectly drop rows the backend matched on companyLegalName (which
  // isn't even carried onto DeskApplication.company).
  // `apps` is already the server-side page for this tab; counts come from the summary endpoint.
  const tabsWithCounts = vqTabs.map((item) => ({
    ...item,
    count: tabCount(summary, item.id),
  }));

  const summaryCards = buildSummaryCards(summary);

  return (
    <div className="flex h-full min-h-0 flex-col gap-[18px]">
      <SummaryCards cards={summaryCards} />
      <motion.div
        key={`vq-actionbar-${tab}`}
        className="shrink-0"
        {...getOrderedRevealMotion(1)}
      >
        {/* <CommonActionBar
          title={actionBarTitle}
          body={actionBarBody}
          tone={actionBarTone}
          actions={actionBarAction ? [actionBarAction] : []}
        /> */}
      </motion.div>
      <motion.div
        key={`vq-days-${tab}`}
        className="shrink-0"
        {...getOrderedRevealMotion(1)}
      >
        <CommonDateRangeFilter
          title="Applications Received"
          range={range}
          onChange={onRangeChange}
          onNotify={onNotify}
        />
      </motion.div>

      <CommonFilterBar
        className="shrink-0"
        motionKey={`vq-filters-${tab}`}
        revealOrder={2}
      >
        <CommonTabs
          items={tabsWithCounts}
          activeId={tab}
          onSelect={onTabChange}
        />
        <CommonSearchInput
          value={search}
          onChange={onSearchChange}
          placeholder="Search by Company Name"
          className="ml-auto min-w-[320px]"
        />
      </CommonFilterBar>

      {/* {tab === 'partial' ? (
        <div className="flex items-center gap-2 rounded-lg border border-orange-200 bg-orange-50 px-3 py-2.5">
          <span className="h-2 w-2 shrink-0 rounded-full bg-amber-500" />
          <span className="text-[12.5px]">
            <b>Journey ② of ③:</b> online KYC done — with the field agent now.
            It returns to its source verifier for final approval, never to a
            different desk.
          </span>
        </div>
      ) : null} */}

      <motion.div
        key={`vq-table-${tab}`}
        className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm"
        style={{ minHeight: LIST_TABLE_MIN_HEIGHT }}
        {...getOrderedRevealMotion(4)}
      >
        {isLoading ? (
          <TableLoadingState
            label="Loading Verification Queue…"
            className="flex-1 rounded-none border-0 shadow-none"
          />
        ) : (
          <CommonDataTable
            headers={QUEUE_TABLE_HEADERS}
            columnWidths={QUEUE_TABLE_COLUMN_WIDTHS}
            minWidth="w-full min-w-[1460px]"
            className="rounded-none border-0 shadow-none"
            fillHeight
          >
            {apps.length ? (
              apps.map((a) => {
                const stage = stageLabel(a);
                return (
                  <tr
                    key={a.id}
                    className="cursor-pointer border-b border-l-[3px]  transition-colors last:border-b-0 border-l-transparent border-border hover:border-l-primary hover:bg-muted/40"
                    onClick={() => onReview(a.id)}
                  >
                    <td className="max-w-0 whitespace-nowrap px-4 py-4 align-middle">
                      <div className="truncate text-[13.5px]" title={a.company}>
                        {a.company}
                      </div>
                      <div className="flex min-w-0 items-center gap-1 text-[11.5px] text-muted-foreground">
                        {/* GST number, else CIN/Udyam/shop licence — the label says which on hover. */}
                        {a.businessId ? (
                          <>
                            <span
                              className="truncate"
                              title={a.businessId.label}
                            >
                              {a.businessId.value}
                            </span>
                            <CommonCopyButton
                              value={a.businessId.value}
                              label={a.businessId.label}
                            />
                          </>
                        ) : (
                          <span>No Business ID on File</span>
                        )}
                      </div>
                    </td>
                    <td
                      className="truncate px-4 py-4 align-middle text-[13.5px]"
                      title={a.city}
                    >
                      {a.city}
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 align-middle text-[13.5px]">
                      {a.fleet === true
                        ? 'Yes'
                        : a.fleet === false
                          ? 'No'
                          : '—'}
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 align-middle text-[12.5px]">
                      {a.govTone ? (
                        <Pip label={a.gov} tone={a.govTone} highContrast />
                      ) : (
                        a.gov
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 align-middle">
                      {a.referralOk === true ? (
                        <Pip
                          label={`✓ ${a.referral}`}
                          tone="green"
                          highContrast
                        />
                      ) : a.referralOk === false ? (
                        <Pip
                          label={`✗ ${a.referral}`}
                          tone="red"
                          highContrast
                        />
                      ) : (
                        <Pip
                          label="None — Offline Route"
                          tone="amber"
                          highContrast
                        />
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 align-middle">
                      <Pip label={stage.label} tone={stage.tone} highContrast />
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 align-middle">
                      {a.status === 'pending' ? (
                        <Pip label="Pending" tone="amber" highContrast />
                      ) : a.status === 'partial' ? (
                        <Pip label="Partial · KYC" tone="orange" highContrast />
                      ) : a.status === 'approved' ? (
                        <Pip label="Approved" tone="green" highContrast />
                      ) : (
                        <Pip label="Rejected" tone="red" highContrast />
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 align-middle text-[12.5px] text-muted-foreground">
                      {a.createdAt
                        ? format(new Date(a.createdAt), 'd MMM yyyy')
                        : '—'}
                    </td>
                    <td
                      className="whitespace-nowrap px-4 py-4 align-middle"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <CommonButton
                        label="Review →"
                        variant="outline"
                        className="bg-card"
                        onClick={() => onReview(a.id)}
                      />
                    </td>
                  </tr>
                );
              })
            ) : (
              <CommonEmptyState
                colSpan={8}
                title="Nothing in this View"
                description="Try a Different Filter or Date Range."
              />
            )}
          </CommonDataTable>
        )}
        {!isLoading && (
          <CommonPagination
            currentPage={page}
            pageSize={pageSize}
            totalRows={total}
            onPageChange={onPageChange}
            onPageSizeChange={onPageSizeChange}
          />
        )}
      </motion.div>
    </div>
  );
}
