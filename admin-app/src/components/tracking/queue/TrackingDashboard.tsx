'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import {
  ChevronLeft,
  BellRing,
  ChevronRight,
  Download,
  Inbox,
  RefreshCw,
  Search,
  ShieldCheck,
  User,
} from 'lucide-react';
import { toast } from 'sonner';

import { CommonButton } from '@/components/admin/ui/CommonButton';
import { CommonPagination } from '@/components/admin/ui/CommonPagination';
import {
  CommonSkeleton,
  CommonTableSkeleton,
} from '@/components/admin/ui/CommonSkeleton';
import {
  TrackingAlertsTable,
  alertMatches,
} from '@/components/tracking/queue/TrackingAlertsTable';
import { TrackingApprovalsTable } from '@/components/tracking/queue/TrackingApprovalsTable';
import { TrackingTableRow } from '@/components/tracking/queue/TrackingTableRow';
import {
  TRACKING_CONSOLE_COPY,
  TRACKING_STAGE_FILTERS,
  type TrackingStageFilter,
  type TrackingView,
} from '@/data/tracking-console';
import { TRACKING_PAGE_SIZE } from '@/data/tracking-content';
import { CONSOLE_TEAMS } from '@/data/auth/teams';
import { useConsoleAccess } from '@/hooks/useConsoleAccess';
import { usePagination } from '@/hooks/usePagination';
import { useTrackingLoads } from '@/hooks/useTrackingLoads';
import { getApiErrorMessage } from '@/lib/api/getApiErrorMessage';
import { approvalItems } from '@/lib/loadsmart-ops/approvals';
import { exportTrackingLoads } from '@/lib/loadsmart-ops/exportTracking';
import { cn } from '@/lib/utils';
import { useGetStaffQuery } from '@/store/api/organisationsApi';
import {
  useClaimTrackingLoadMutation,
  useGetTrackingApprovalsQuery,
  useGetTrackingAlertsQuery,
} from '@/store/api/loadsmartOpsApi';
import type { TrackingLoad } from '@/types/components/tracking';

/** Fixed widths so columns don't jump when the view, stage or page changes. */
const TABLE_COLUMNS = [
  { header: 'Load', width: '12%' },
  { header: 'Shipper and route', width: '17%' },
  { header: 'Truck and tracking', width: '15%' },
  { header: 'Stage', width: '16%' },
  { header: 'Location', width: '16%' },
  { header: 'Payment', width: '11%' },
  { header: 'Next step', width: '13%' },
];

const ACTIVE_ITEM =
  'bg-primary/10 font-semibold text-primary shadow-[inset_3px_0_0_hsl(var(--primary))]';

/**
 * Tracking console list ("Tracking · Loadsmart Admin"): views on the left — New loads, My loads
 * with its stages, and Alerts — and the loads table on the right. The server filters by view and
 * stage and gives the counts; search runs over the rows it returned.
 */
export function TrackingDashboard() {
  const router = useRouter();
  // Super Admin's "My loads" is the whole desk, claimed or not.
  const isSuperAdmin = useConsoleAccess().team === CONSOLE_TEAMS.superAdmin;
  const viewLabel = (id: TrackingView) =>
    id === 'mine' && isSuperAdmin
      ? 'All loads'
      : TRACKING_CONSOLE_COPY.views[id];
  const [view, setView] = React.useState<TrackingView>('mine');
  const [stage, setStage] = React.useState<TrackingStageFilter | null>(null);
  const [search, setSearch] = React.useState('');
  const [memberId, setMemberId] = React.useState('');
  // Super Admin's Approvals sits beside the load views.
  const [showApprovals, setShowApprovals] = React.useState(false);
  const approvalsQuery = useGetTrackingApprovalsQuery(undefined, {
    skip: !isSuperAdmin,
  });
  const approvals = React.useMemo(
    () => (approvalsQuery.data ? approvalItems(approvalsQuery.data) : []),
    [approvalsQuery.data]
  );
  const foundApprovals = approvals.filter((item) =>
    [item.title, item.sub, item.reference, item.shipper, item.carrier]
      .join(' ')
      .toLowerCase()
      .includes(search.trim().toLowerCase())
  );
  const members = useGetStaffQuery(
    { team: 'ls_tracking', status: 'active', limit: 100 },
    { skip: !isSuperAdmin }
  );

  const {
    rows: visible,
    counts,
    isLoading,
    isFetching,
    isSwitching,
    isError,
    error,
    refetch,
  } = useTrackingLoads(view, stage, search, memberId || undefined);
  const {
    page,
    setPage,
    pageSize,
    setPageSize,
    totalPages,
    totalItems,
    pageItems,
  } = usePagination(
    visible,
    TRACKING_PAGE_SIZE,
    `${view}-${stage}-${search}-${memberId}`
  );

  const [claimLoad] = useClaimTrackingLoadMutation();
  // The Alerts view lists alerts, one row each (every load's for Super Admin), not loads.
  const isAlerts = view === 'alerts';
  const alertsQuery = useGetTrackingAlertsQuery(undefined, { skip: !isAlerts });
  const alerts = React.useMemo(
    () =>
      (alertsQuery.data ?? []).filter((alert) => alertMatches(alert, search)),
    [alertsQuery.data, search]
  );

  // Switching view or stage shows the skeleton instead of the old stage's rows, so the change
  // is visible straight away and the new rows fade in once they arrive.
  const showSkeleton = isLoading || isSwitching;

  const openView = (
    next: TrackingView,
    nextStage: TrackingStageFilter | null
  ) => {
    setShowApprovals(false);
    setView(next);
    setStage(nextStage);
  };

  const claim = (row: TrackingLoad) =>
    claimLoad(row.id)
      .unwrap()
      .then(() =>
        toast.success(`${row.loadNo} moved to My loads`, {
          description: 'Nobody else in Tracking sees it now.',
        })
      )
      .catch((claimError) =>
        toast.error('Could not claim the load', {
          description: getApiErrorMessage(claimError),
        })
      );

  const handleRefresh = () =>
    Promise.all([
      refetch(),
      isAlerts ? alertsQuery.refetch() : null,
      isSuperAdmin ? approvalsQuery.refetch() : null,
    ])
      .then(() => toast.success('Tracking loads refreshed'))
      .catch((refreshError) =>
        toast.error('Could not refresh loads', {
          description: getApiErrorMessage(refreshError),
        })
      );

  const title = showApprovals
    ? 'Waiting for your approval'
    : viewLabel(view) +
      (view === 'mine' && stage
        ? ` · ${TRACKING_STAGE_FILTERS.find((item) => item.id === stage)?.label}`
        : '');
  const [emptyTitle, emptyText] = search
    ? [
        `No load matches “${search}”`,
        'Search covers LR, load ID, truck, driver, shipper, carrier and city.',
      ]
    : view === 'mine' && isSuperAdmin
      ? ['No loads', 'Loads land here when the shipper accepts the load memo.']
      : TRACKING_CONSOLE_COPY.empty[view];

  const viewButton = (
    id: TrackingView,
    icon: React.ReactNode,
    count: number
  ) => (
    <button
      type="button"
      onClick={() => openView(id, null)}
      className={cn(
        'relative flex w-auto shrink-0 items-center gap-2.5 whitespace-nowrap rounded-lg px-2.5 py-2 text-left text-[13.5px] font-medium text-foreground transition-all duration-200 ease-out hover:bg-muted xl:w-full',
        !showApprovals && view === id && !stage && ACTIVE_ITEM
      )}
    >
      <span className="flex size-4 shrink-0 items-center justify-center">
        {icon}
      </span>
      <span className="truncate">{viewLabel(id)}</span>
      <span
        className={cn(
          'ml-auto min-w-[1.75rem] text-right text-[11.5px] font-bold tabular-nums text-muted-foreground transition-colors',
          !showApprovals && view === id && !stage && 'text-primary'
        )}
      >
        {count}
      </span>
    </button>
  );

  return (
    <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[240px_minmax(0,1fr)]">
      <aside
        aria-label="Views"
        className="flex gap-1.5 overflow-x-auto rounded-2xl border border-border bg-card p-2.5 shadow-sm xl:sticky xl:top-0 xl:flex-col xl:overflow-visible"
      >
        <p className="hidden px-2.5 pb-1.5 pt-3 text-[11px] font-bold uppercase tracking-[0.1em] text-muted-foreground xl:block">
          Queue
        </p>
        {viewButton('new', <Inbox className="size-4" />, counts.new)}
        {viewButton('alerts', <BellRing className="size-4" />, counts.alerts)}
        {isSuperAdmin ? (
          <button
            type="button"
            onClick={() => setShowApprovals(true)}
            className={cn(
              'relative flex w-auto shrink-0 items-center gap-2.5 whitespace-nowrap rounded-lg px-2.5 py-2 text-left text-[13.5px] font-medium text-foreground transition-all duration-200 ease-out hover:bg-muted xl:w-full',
              showApprovals && ACTIVE_ITEM
            )}
          >
            <span className="flex size-4 shrink-0 items-center justify-center">
              <ShieldCheck className="size-4" />
            </span>
            <span className="truncate">Approvals</span>
            <span
              className={cn(
                'ml-auto min-w-[1.75rem] text-right text-[11.5px] font-bold tabular-nums text-muted-foreground',
                showApprovals && 'text-primary'
              )}
            >
              {approvals.length}
            </span>
          </button>
        ) : null}
        <div className="mx-1.5 my-2 hidden h-px bg-border xl:block" />
        {viewButton('mine', <User className="size-4" />, counts.mine)}
        {TRACKING_STAGE_FILTERS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => openView('mine', item.id)}
            className={cn(
              'relative flex w-auto shrink-0 items-center gap-2.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-left text-[13px] text-muted-foreground transition-all duration-200 ease-out hover:bg-muted hover:text-foreground xl:w-full xl:pl-[36px]',
              !showApprovals &&
                view === 'mine' &&
                stage === item.id &&
                ACTIVE_ITEM
            )}
          >
            <span className="truncate">{item.label}</span>
            <span className="ml-auto min-w-[1.75rem] text-right text-[11.5px] font-bold tabular-nums">
              {counts.stages[item.id] ?? 0}
            </span>
          </button>
        ))}
        {isSuperAdmin ? (
          <label className="flex shrink-0 flex-col gap-1 px-2.5 pt-3 text-[11px] font-bold uppercase tracking-[0.1em] text-muted-foreground">
            Tracking member
            <select
              value={memberId}
              onChange={(event) => setMemberId(event.target.value)}
              className="min-h-[38px] rounded-xl border border-border bg-background px-2.5 text-[13.5px] font-medium normal-case tracking-normal text-foreground"
            >
              <option value="">Everyone</option>
              {(members.data?.items ?? []).map((member) => (
                <option key={member.id} value={member.id}>
                  {member.fullName}
                </option>
              ))}
            </select>
          </label>
        ) : null}
      </aside>

      <section
        aria-label={title}
        className="min-w-0 overflow-hidden rounded-2xl border border-border bg-card shadow-sm"
      >
        <div className="flex flex-wrap items-center gap-3.5 border-b border-border px-5 py-4">
          <h2
            key={title}
            className="font-poppins text-[16px] font-semibold duration-200 animate-in fade-in"
          >
            {title}
          </h2>
          {showApprovals ? (
            <span className="text-[13px] tabular-nums text-muted-foreground">
              {foundApprovals.length}{' '}
              {foundApprovals.length === 1 ? 'item' : 'items'}
            </span>
          ) : (isAlerts ? alertsQuery.isLoading : showSkeleton) ? (
            <CommonSkeleton className="h-3.5 w-16" />
          ) : (
            <span className="text-[13px] tabular-nums text-muted-foreground">
              {isAlerts
                ? `${alerts.length} ${alerts.length === 1 ? 'alert' : 'alerts'}`
                : `${totalItems} ${totalItems === 1 ? 'load' : 'loads'}`}
            </span>
          )}
          <div className="flex-1" />
          <label className="flex h-9 min-w-0 flex-1 items-center gap-2 rounded-xl border border-border bg-background px-3 text-[13.5px] leading-5 focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/15 sm:w-[360px] sm:flex-none">
            <span className="sr-only">Search loads</span>
            <Search className="size-4 shrink-0 text-muted-foreground" />
            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={TRACKING_CONSOLE_COPY.searchPlaceholder}
              className="h-full w-full min-w-0 bg-transparent p-0 text-[13.5px] leading-5 outline-none"
            />
          </label>
          <CommonButton
            aria-label="Refresh"
            title="Refresh"
            variant="outline"
            size="sm"
            className="size-9 p-0"
            disabled={isFetching || alertsQuery.isFetching}
            label={
              <RefreshCw
                className={cn(
                  'size-3.5',
                  (isFetching || alertsQuery.isFetching) && 'animate-spin'
                )}
              />
            }
            onClick={handleRefresh}
          />
          {isAlerts || showApprovals ? null : (
            <CommonButton
              aria-label="Export CSV"
              title="Export CSV"
              variant="outline"
              size="sm"
              className="size-9 p-0"
              label={<Download className="size-3.5" />}
              onClick={() => exportTrackingLoads(visible)}
            />
          )}
        </div>

        {showApprovals ? (
          <TrackingApprovalsTable
            items={foundApprovals}
            isLoading={approvalsQuery.isLoading}
            error={approvalsQuery.error}
            search={search.trim()}
          />
        ) : isAlerts ? (
          <TrackingAlertsTable
            alerts={alerts}
            isLoading={alertsQuery.isLoading}
            isError={alertsQuery.isError}
            error={alertsQuery.error}
            search={search}
            onClearSearch={() => setSearch('')}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1080px] table-fixed border-collapse text-left">
              <colgroup>
                {TABLE_COLUMNS.map(({ header, width }) => (
                  <col key={header} style={{ width }} />
                ))}
              </colgroup>
              <thead>
                <tr>
                  {TABLE_COLUMNS.map(({ header }) => (
                    <th
                      key={header}
                      scope="col"
                      className="bg-muted/30 px-3.5 py-2.5 text-left align-middle text-[11px] font-bold uppercase tracking-[0.09em] text-muted-foreground shadow-[0_1.5px_0_hsl(var(--border))]"
                    >
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody
                key={`${view}-${stage}-${page}-${showSkeleton ? 'loading' : 'ready'}`}
                className="duration-200 ease-out animate-in fade-in"
              >
                {showSkeleton ? (
                  <CommonTableSkeleton
                    columns={TABLE_COLUMNS.length}
                    label="Loading loads"
                    className="border-t-0"
                    cellClassName="border-b border-border px-3.5"
                  />
                ) : isError ? (
                  <tr>
                    <td
                      colSpan={TABLE_COLUMNS.length}
                      className="px-5 py-14 text-center"
                    >
                      <h3 className="text-[16px] font-semibold">
                        Could not load Tracking
                      </h3>
                      <p className="mt-1 text-muted-foreground">
                        {getApiErrorMessage(error)}
                      </p>
                    </td>
                  </tr>
                ) : pageItems.length ? (
                  pageItems.map((row) => (
                    <TrackingTableRow
                      key={row.id}
                      row={row}
                      showOwner={!row.isMine}
                      onOpen={() => router.push(`/tracking/${row.id}`)}
                      onClaim={() => claim(row)}
                    />
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan={TABLE_COLUMNS.length}
                      className="px-5 py-14 text-center"
                    >
                      <Inbox className="mx-auto mb-3 size-11 text-border" />
                      <h3 className="text-[16px] font-semibold">
                        {emptyTitle}
                      </h3>
                      <p className="mx-auto mt-1.5 max-w-[44ch] text-muted-foreground">
                        {emptyText}
                      </p>
                      {search ? (
                        <CommonButton
                          label="Clear search"
                          variant="outline"
                          className="mt-3.5"
                          onClick={() => setSearch('')}
                        />
                      ) : view === 'mine' && !stage && !isSuperAdmin ? (
                        <CommonButton
                          label="Open New loads"
                          className="mt-3.5"
                          onClick={() => openView('new', null)}
                        />
                      ) : null}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {!isAlerts && !showApprovals && totalItems > pageSize ? (
          <CommonPagination
            currentPage={page}
            pageSize={pageSize}
            totalRows={totalItems}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
            hidePageSizeSelector
            labels={{
              rowCount: () =>
                `Showing ${(page - 1) * pageSize + 1} - ${(page - 1) * pageSize + pageItems.length} of ${totalItems}`,
              pageCount: () => `Page ${page} of ${totalPages}`,
              previous: (
                <>
                  <ChevronLeft className="size-3.5" />
                  <span className="sr-only">Previous page</span>
                </>
              ),
              next: (
                <>
                  <ChevronRight className="size-3.5" />
                  <span className="sr-only">Next page</span>
                </>
              ),
            }}
          />
        ) : null}
      </section>
    </div>
  );
}
