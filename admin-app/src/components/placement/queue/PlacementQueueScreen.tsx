'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Search,
  Target,
  X,
} from 'lucide-react';
import { toast } from 'sonner';

import { CommonPagination } from '@/components/admin/ui/CommonPagination';
import { PlacementActionStrip } from '@/components/placement/queue/PlacementActionStrip';
import { PlacementQueueRow } from '@/components/placement/queue/PlacementQueueRow';
import {
  PageTabs,
  PlButton,
  PlCard,
  PlEmpty,
} from '@/components/placement/ui/pl';
import { CONSOLE_TEAMS } from '@/data/auth/teams';
import { LIST_TABLE_MIN_HEIGHT } from '@/data/common/admin-ui';
import {
  ACTION_COUNT_CARDS,
  PLACEMENT_QUEUE_HEADERS,
  PLACEMENT_QUEUE_PAGE,
  QUEUE_PAGE_SIZE,
  QUEUE_POLL_MS,
  QUEUE_TAB_LABELS,
  QUEUE_VIEW_LABELS,
} from '@/data/placement-v2-content';
import { useConsoleAccess } from '@/hooks/useConsoleAccess';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useNow } from '@/hooks/useNow';
import { downloadAuthedFile } from '@/lib/api/downloadAuthedFile';
import { getApiErrorMessage } from '@/lib/api/getApiErrorMessage';
import { cn } from '@/lib/utils';
import { useAppSelector } from '@/store/hooks';
import {
  placementQueueParams,
  useGetPlacementQueueQuery,
} from '@/store/api/placementApi';
import {
  QUEUE_TABS,
  type ActionCount,
  type LoadPageTab,
  type PlacementQueueArgs,
  type PlacementQueueRow as Row,
  type QueueTab,
  type QueueView,
} from '@/types/placement-v2';
import { CommonTableSkeleton } from '@/components/admin/ui/CommonSkeleton';

/** My loads' filters, as the prototype lists them ("Active" first). */
const MY_FILTERS: QueueTab[] = [...QUEUE_TABS];

/**
 * Placement console v2 — the work queue (ADM-PLC-001, handover prototype): four action cards that
 * filter the list, New loads / My loads / All loads (Super Admin has no My loads), My loads'
 * status filters, search, and the table sorted by reporting time. Updated every 15 seconds.
 */
export function PlacementQueueScreen() {
  const router = useRouter();
  const now = useNow();
  const accessToken = useAppSelector((state) => state.auth.accessToken);
  const userId = useAppSelector((state) => state.auth.user?.id ?? null);
  const { team } = useConsoleAccess();
  const isSuperAdmin = team === CONSOLE_TEAMS.superAdmin;
  const [view, setView] = React.useState<QueueView>(
    isSuperAdmin ? 'all' : 'mine'
  );
  const [tab, setTab] = React.useState<QueueTab>('all_active');
  const [action, setAction] = React.useState<ActionCount | null>(null);
  const [search, setSearch] = React.useState('');
  const [pageSize, setPageSize] = React.useState(QUEUE_PAGE_SIZE);
  const [exporting, setExporting] = React.useState(false);
  const debounced = useDebouncedValue(search.trim(), 300);

  // "Unclaimed loads" lists every unclaimed load, whichever view is open.
  const effectiveView: QueueView = action === 'unclaimed' ? 'new' : view;
  // My loads' status filters; Super Admin (no My loads) gets them on All loads.
  const showTabs =
    effectiveView === 'mine' || (isSuperAdmin && effectiveView === 'all');
  const filters: PlacementQueueArgs = {
    view: effectiveView,
    ...(showTabs ? { tab } : {}),
    ...(action && action !== 'unclaimed' ? { action } : {}),
    // The backend takes a search of 2 characters or more.
    ...(debounced.length >= 2 ? { q: debounced } : {}),
  };
  // A new filter starts from the first page: the page is kept against the filters it was for.
  const filterKey = JSON.stringify(filters);
  const [paging, setPaging] = React.useState({ key: filterKey, page: 1 });
  const page = paging.key === filterKey ? paging.page : 1;
  const setPage = (next: number) => setPaging({ key: filterKey, page: next });

  const { data, isLoading, isError, error, isFetching } =
    useGetPlacementQueueQuery(
      { ...filters, page, limit: pageSize },
      { pollingInterval: QUEUE_POLL_MS, skipPollingIfUnfocused: true }
    );

  const openLoad = (row: Row, target?: LoadPageTab) =>
    router.push(
      `/placement/${row.sourcingId}${target ? `?tab=${target}` : ''}`
    );

  const onExport = async () => {
    setExporting(true);
    try {
      await downloadAuthedFile(
        'loadsmart-ops/placement/queue/export',
        placementQueueParams(filters),
        accessToken,
        `placement-queue-${new Date().toISOString().slice(0, 10)}.xlsx`
      );
    } catch (exportError) {
      toast.error(getApiErrorMessage(exportError));
    } finally {
      setExporting(false);
    }
  };

  const changeView = (next: QueueView) => {
    setView(next);
    setTab('all_active');
    setAction(null);
  };

  const rows = data?.items ?? [];
  const total = data?.total ?? 0;
  const views = (
    isSuperAdmin ? ['new', 'all'] : ['new', 'mine', 'all']
  ) as QueueView[];
  const viewTitle =
    QUEUE_VIEW_LABELS[effectiveView] +
    (showTabs && tab !== 'all_active' ? ` · ${QUEUE_TAB_LABELS[tab]}` : '');
  const actionLabel = action
    ? ACTION_COUNT_CARDS.find((card) => card.id === action)?.label
    : null;

  return (
    <div className="flex h-full min-h-0 flex-col gap-5">
      <div className="shrink-0">
        <PlacementActionStrip
          counts={data?.actionCounts}
          active={action}
          onSelect={setAction}
          isLoading={isLoading}
        />
      </div>

      <PlCard
        className="flex min-h-0 flex-1 flex-col overflow-hidden"
        bodyClassName="flex min-h-0 flex-1 flex-col p-0"
        style={{ minHeight: LIST_TABLE_MIN_HEIGHT }}
      >
        <div className="shrink-0 flex flex-col gap-3 border-b border-[#E8EDF4] px-5 pt-3.5">
          <PageTabs
            className="border-b-0"
            value={effectiveView}
            onChange={changeView}
            items={views.map((id) => ({
              id,
              label: QUEUE_VIEW_LABELS[id],
              count: data?.viewCounts?.[id],
            }))}
          />
          {showTabs ? (
            <div
              role="group"
              aria-label="Status filters"
              className="flex flex-wrap gap-2 pb-3.5"
            >
              {MY_FILTERS.map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full border-[1.5px] px-3 py-1.5 text-[13px] font-semibold',
                    tab === id
                      ? 'border-primary bg-blue-50 text-[#1D4FD8]'
                      : 'border-[#E8EDF4] bg-white text-[#5C6779] hover:border-[#BFD3F5]'
                  )}
                >
                  {QUEUE_TAB_LABELS[id]}
                  <span className="text-[11px] font-bold">
                    {data?.tabCounts[id] ?? 0}
                  </span>
                </button>
              ))}
            </div>
          ) : null}
        </div>

        <div className="shrink-0 flex flex-wrap items-center gap-2.5 border-b border-[#E8EDF4] px-5 py-3">
          <h2 className="font-poppins text-[16px] font-semibold text-foreground">
            {viewTitle}
          </h2>
          <span className="text-[13px] text-[#64748B]">
            {total} load{total === 1 ? '' : 's'}
            {actionLabel ? ` · ${actionLabel}` : ''}
          </span>
          {action ? (
            <PlButton kind="ghost" small onClick={() => setAction(null)}>
              Clear
            </PlButton>
          ) : null}
          <span className="flex-1" />
          <div className="flex items-center gap-2">
            <div className="group relative w-[340px] min-w-0 max-w-full">
              <Search className="pointer-events-none absolute left-[11px] top-1/2 size-[14.4px] -translate-y-1/2 text-[#64748B] transition-colors group-focus-within:text-primary" />
              <input
                type="search"
                aria-label="Search loads"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Escape') setSearch('');
                }}
                placeholder={PLACEMENT_QUEUE_PAGE.searchPlaceholder}
                className={cn(
                  'h-[34px] w-full truncate rounded-[9.9px] border-[1.5px] border-[#E8EDF4] bg-white pl-[32px] text-[12.15px] outline-none transition-colors placeholder:text-[#94A3B8] focus:border-primary focus:shadow-[0_0_0_3.6px_#DBEAFE] [&::-webkit-search-cancel-button]:hidden',
                  search ? 'pr-8' : 'pr-3'
                )}
              />
              {search ? (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setSearch('')}
                  className="absolute right-2 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded-md text-[#64748B] hover:bg-slate-100 hover:text-foreground"
                >
                  <X className="size-3.5" />
                </button>
              ) : null}
            </div>
            <PlButton
              kind="line"
              isLoading={exporting}
              onClick={() => void onExport()}
            >
              <Download />
              {PLACEMENT_QUEUE_PAGE.export}
            </PlButton>
          </div>
        </div>

        <div
          className={cn(
            'min-h-0 flex-1 overflow-auto',
            isFetching && !isLoading && 'opacity-90'
          )}
        >
          {isError ? (
            <PlEmpty icon={<Target />} title="Could not load the work queue">
              {getApiErrorMessage(error)}
            </PlEmpty>
          ) : isLoading || rows.length ? (
            <table className="w-full min-w-[1180px] border-collapse">
              <thead className="sticky top-0 z-10">
                <tr>
                  {PLACEMENT_QUEUE_HEADERS.map((header) => (
                    <th
                      key={header}
                      className={cn(
                        'whitespace-nowrap bg-[#FBFCFE] px-3.5 py-[11px] text-left text-[11px] font-bold uppercase tracking-[0.09em] text-[#64748B] shadow-[0_1.5px_0_#E8EDF4]',
                        header === 'Price' && 'text-right'
                      )}
                    >
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <CommonTableSkeleton
                    columns={PLACEMENT_QUEUE_HEADERS.length}
                    label="Loading the queue"
                  />
                ) : null}
                {rows.map((row) => (
                  <PlacementQueueRow
                    key={row.sourcingId}
                    row={row}
                    now={now}
                    userId={userId}
                    isSuperAdmin={isSuperAdmin}
                    onOpen={openLoad}
                  />
                ))}
              </tbody>
            </table>
          ) : (
            <PlEmpty icon={<Target />} title={PLACEMENT_QUEUE_PAGE.emptyTitle}>
              {effectiveView === 'new'
                ? PLACEMENT_QUEUE_PAGE.emptyNew
                : PLACEMENT_QUEUE_PAGE.emptyMine}
            </PlEmpty>
          )}
        </div>

        {rows.length ? (
          <CommonPagination
            className="shrink-0"
            currentPage={page}
            pageSize={pageSize}
            totalRows={total}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
            labels={{
              rowCount: () => (
                <>
                  <b className="text-foreground">{total}</b> loads
                </>
              ),
              pageCount: () =>
                `Page ${page} of ${Math.max(1, Math.ceil(total / pageSize))}`,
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

        <div className="shrink-0 border-t border-[#E8EDF4] bg-[#FBFCFE] px-5 py-3 text-[12.5px] text-[#64748B]">
          {view === 'mine'
            ? PLACEMENT_QUEUE_PAGE.footer
            : PLACEMENT_QUEUE_PAGE.footerNewest}
        </div>
      </PlCard>
    </div>
  );
}
