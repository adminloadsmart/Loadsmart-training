'use client';

import * as React from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ChevronLeft,
  ChevronRight,
  Inbox,
  RefreshCw,
  Search,
  ShieldCheck,
  TriangleAlert,
  User,
} from 'lucide-react';

import { CommonButton } from '@/components/admin/ui/CommonButton';
import { CommonDropdown } from '@/components/admin/ui/CommonDropdown';
import { CommonInputText } from '@/components/admin/ui/CommonInputText';
import { CommonPagination } from '@/components/admin/ui/CommonPagination';
import {
  CommonSkeleton,
  CommonTableSkeleton,
} from '@/components/admin/ui/CommonSkeleton';
import { Pip } from '@/components/admin/ui/Pip';
import { TrackingOwnerAvatar } from '@/components/tracking/ui/TrackingOwnerAvatar';
import { TRACKING_PAGE_SIZE } from '@/data/tracking-content';
import { getApiErrorMessage } from '@/lib/api/getApiErrorMessage';
import { apRow, istDay } from '@/lib/payables/ap-api';
import { TODAY, type ApLoad } from '@/lib/payables/ap-data';
import {
  bucketDays,
  days,
  FILTERS,
  fmtD,
  initials,
  inr,
  inr2,
  penalty,
  SHORT,
  status,
  STATUS,
} from '@/lib/payables/ap-model';
import { cn } from '@/lib/utils';
import {
  useGetApApprovalsQuery,
  useGetApQueueQuery,
} from '@/store/api/payablesApi';
import type { ApApiApproval, ApApiStatus } from '@/types/ap-api';
import type { PipTone } from '@/types/common';

import { useAp, useClaim } from '@/components/payables/ApStore';

type View = 'new' | 'my' | 'approvals';

/** The side filters and the AP statuses they stand for. */
const API_STATUS: Record<string, ApApiStatus> = {
  dwi: 'delivered_with_issues',
  dwo: 'delivered_without_issues',
  transit: 'original_pod_in_transit',
  received: 'original_pod_received',
  lost: 'pod_lost',
  requested: 'payment_requested',
  partly: 'carrier_partially_paid',
  fully: 'carrier_fully_paid',
};

/** Where a list lives: /payables?v=new, ?v=my&f=transit, ?v=all, ?v=approvals. */
export const listHref = (v: string, f?: string) =>
  `/payables?v=${v}${f && f !== 'all' ? `&f=${f}` : ''}`;

/** Fixed widths so columns don't jump when the view, filter or page changes. */
const COLUMNS: Record<View, { header: string; width: string }[]> = {
  new: [
    { header: 'Load', width: '13%' },
    { header: 'Shipper and route', width: '21%' },
    { header: 'Carrier', width: '19%' },
    { header: 'POD image', width: '11%' },
    { header: 'Carrier balance', width: '13%' },
    { header: 'Delivery', width: '15%' },
    { header: 'Next step', width: '8%' },
  ],
  my: [
    { header: 'Load', width: '13%' },
    { header: 'Carrier', width: '23%' },
    { header: 'Original POD', width: '20%' },
    { header: 'In bucket', width: '12%' },
    { header: 'Carrier balance', width: '13%' },
    { header: 'Status', width: '19%' },
  ],
  approvals: [
    { header: 'Request', width: '13%' },
    { header: 'Load', width: '15%' },
    { header: 'Carrier', width: '22%' },
    { header: 'Amount', width: '13%' },
    { header: 'TDS', width: '8%' },
    { header: 'Net to pay', width: '13%' },
    { header: 'Raised by', width: '16%' },
  ],
};

const ACTIVE_ITEM =
  'bg-primary/10 font-semibold text-primary shadow-[inset_3px_0_0_hsl(var(--primary))]';
const CELL = 'border-b border-border px-3.5 py-3 text-left align-top';
const MAIN = 'font-poppins text-[13.5px] font-semibold';
const BOLD = 'truncate text-[13.5px] font-semibold';
const TEXT = 'text-[13px] font-medium';
const SUB = 'text-[12px] text-muted-foreground';
const WARN = 'font-semibold text-red-600';
const PILL = 'px-2.5 py-1 text-[11.5px]';

/** The queue's Pip calls the design's grey "muted". */
const pipTone = (tone: (typeof STATUS)[string]['tone']): PipTone =>
  tone === 'grey' ? 'muted' : tone;

function Tag({ label, tone }: { label: string; tone: PipTone }) {
  return <Pip label={label} tone={tone} highContrast className={PILL} />;
}

const EMPTY: Record<string, [string, string]> = {
  new: [
    'New loads is clear',
    'Loads land here once Tracking uploads the POD image.',
  ],
  approvals: ['Nothing to approve', 'Balance requests raised by AP show here.'],
  all: ['No loads', 'Loads land here once Tracking uploads the POD image.'],
  transit: [
    'No POD in transit',
    'Loads move here once you record how the POD is coming back.',
  ],
  received: [
    'No POD received yet',
    'Loads move here when you mark the original POD received.',
  ],
  lost: ['No lost PODs', ''],
  requested: [
    'No requests waiting',
    'Requests you raise wait here for Super Admin.',
  ],
  partly: ['No part payments', ''],
  fully: ['No loads fully paid yet', ''],
  dwi: [
    'No claimed loads with issues waiting',
    'Loads you claim land here until you record how the POD is coming.',
  ],
  dwo: [
    'No claimed loads waiting',
    'Loads you claim land here until you record how the POD is coming.',
  ],
};

/** The Payables queue, laid out as Tracking's: New loads, My loads (every load for Super
 *  Admin) with its filters, and Balance approvals for Super Admin. */
export function ApQueue() {
  const ap = useAp();
  const {
    isSA,
    members,
    searchQuery,
    setSearchQuery,
    memberFilter,
    setMemberFilter,
  } = ap;
  const router = useRouter();
  const params = useSearchParams();
  const isSuperAdmin = isSA;

  // The prototype's router: an unknown or wrong-seat view falls back to the right one.
  let viewParam = params.get('v') ?? '';
  const fParam = params.get('f') ?? '';
  if (!['new', 'my', 'all', 'approvals'].includes(viewParam))
    viewParam = isSuperAdmin ? 'all' : 'new';
  if (viewParam === 'approvals' && !isSuperAdmin) viewParam = 'new';
  if (viewParam === 'my' && isSuperAdmin) viewParam = 'all';
  if (viewParam === 'all' && !isSuperAdmin) viewParam = 'my';
  const view: View =
    viewParam === 'my' || viewParam === 'all' ? 'my' : (viewParam as View);
  const filter =
    view === 'my' && FILTERS.some((x) => x.id === fParam) ? fParam : 'all';
  const here = listHref(viewParam, filter);

  // A new list starts with an empty search.
  const { lastList, setLastList } = ap;
  React.useEffect(() => {
    if (here !== lastList) {
      setSearchQuery('');
      setLastList(here);
    }
  }, [here, lastList, setSearchQuery, setLastList]);

  const navigate = (href: string) => router.push(href);

  // The server searches once typing pauses, and each list or search starts at page 1.
  const [search, setSearch] = React.useState('');
  const listKey = `${here}|${search}|${memberFilter}`;
  React.useEffect(() => {
    const timer = window.setTimeout(() => setSearch(searchQuery.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [searchQuery]);
  const [paged, setPaged] = React.useState({ key: '', page: 1 });
  const page = paged.key === listKey ? paged.page : 1;
  const setPage = (next: number) => setPaged({ key: listKey, page: next });

  const queue = useGetApQueueQuery({
    view: view === 'my' ? (isSuperAdmin ? 'all' : 'mine') : 'new',
    status: view === 'my' ? API_STATUS[filter] : undefined,
    search: view === 'approvals' ? undefined : search || undefined,
    ownerId: isSuperAdmin && memberFilter !== 'all' ? memberFilter : undefined,
    page,
    limit: TRACKING_PAGE_SIZE,
  });
  const approvals = useGetApApprovalsQuery(undefined, { skip: !isSuperAdmin });
  const data = queue.data;

  const counts: Record<string, number> = {
    new: data?.tabCounts.new ?? 0,
    my: data?.tabCounts.mine ?? 0,
    approvals: data?.tabCounts.approvals ?? 0,
  };
  FILTERS.forEach((filterItem) => {
    counts[filterItem.id] = data?.counts[API_STATUS[filterItem.id]!] ?? 0;
  });

  const queueItems = queue.currentData?.items;
  const needle = search.toLowerCase();
  const rows = React.useMemo(() => (queueItems ?? []).map(apRow), [queueItems]);
  const waiting = React.useMemo(
    () =>
      (approvals.data ?? []).filter(
        (row) =>
          !needle ||
          [
            row.request.requestNumber,
            row.load.code,
            row.load.lrNumber,
            row.shipperName,
            row.carrierName,
          ]
            .join(' ')
            .toLowerCase()
            .includes(needle)
      ),
    [approvals.data, needle]
  );
  const title =
    view === 'new'
      ? 'New loads'
      : view === 'approvals'
        ? 'Balance approvals'
        : (isSuperAdmin ? 'All loads' : 'My loads') +
          (filter !== 'all'
            ? ' · ' + FILTERS.find((f) => f.id === filter)!.label
            : '');

  const isApprovals = view === 'approvals';
  const total = isApprovals ? waiting.length : (queue.currentData?.total ?? 0);
  // The approvals come whole, so they page here; the queue pages on the server.
  const waitingPage = waiting.slice(
    (page - 1) * TRACKING_PAGE_SIZE,
    page * TRACKING_PAGE_SIZE
  );
  const count = isApprovals ? waitingPage.length : rows.length;
  const totalPages = Math.max(1, Math.ceil(total / TRACKING_PAGE_SIZE));
  // Switching view, filter or page shows the skeleton instead of the old rows.
  const showSkeleton = isApprovals ? approvals.isLoading : !queue.currentData;
  const error = isApprovals ? approvals.error : queue.error;
  const isFetching = queue.isFetching || approvals.isFetching;
  const columns = COLUMNS[view];

  const allOrMineView = isSuperAdmin ? 'all' : 'my';
  const myLabel = isSuperAdmin ? 'All loads' : 'My loads';
  const openLoad = (load: ApLoad) => navigate(`/payables/${load.id}`);

  const runClaim = useClaim();
  const claim = (load: ApLoad) => void runClaim(load, () => openLoad(load));
  const refresh = () => {
    void queue.refetch();
    if (isSuperAdmin) void approvals.refetch();
  };

  const viewButton = (
    isActive: boolean,
    href: string,
    icon: React.ReactNode,
    label: string,
    value: number
  ) => (
    <CommonButton
      type="button"
      variant="ghost"
      size="default"
      onClick={() => navigate(href)}
      className={cn(
        'relative h-auto w-auto justify-start gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13.5px] font-medium text-foreground transition-all duration-200 ease-out hover:bg-muted xl:w-full',
        isActive && ACTIVE_ITEM
      )}
      label={
        <>
          <span className="flex size-4 shrink-0 items-center justify-center">
            {icon}
          </span>
          <span className="truncate">{label}</span>
          <span
            className={cn(
              'ml-auto min-w-[1.75rem] text-right text-[11.5px] font-bold tabular-nums text-muted-foreground transition-colors',
              isActive && 'text-primary'
            )}
          >
            {value}
          </span>
        </>
      }
    />
  );

  const [emptyTitle, emptyText] = searchQuery.trim()
    ? [
        `No load matches “${searchQuery.trim()}”`,
        'Search covers LR number, load ID, shipper, carrier and AWB.',
      ]
    : (EMPTY[view === 'my' ? filter : view] ?? ['Nothing here', '']);

  return (
    <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[240px_minmax(0,1fr)]">
      <aside
        aria-label="Views"
        className="flex gap-1.5 overflow-x-auto rounded-2xl border border-border bg-card p-2.5 shadow-sm xl:sticky xl:top-0 xl:flex-col xl:overflow-visible"
      >
        <p className="hidden px-2.5 pb-1.5 pt-3 text-[11px] font-bold uppercase tracking-[0.1em] text-muted-foreground xl:block">
          Queue
        </p>
        {viewButton(
          view === 'new',
          listHref('new'),
          <Inbox className="size-4" />,
          'New loads',
          counts.new!
        )}
        {isSuperAdmin
          ? viewButton(
              isApprovals,
              listHref('approvals'),
              <ShieldCheck className="size-4" />,
              'Balance approvals',
              counts.approvals!
            )
          : null}
        <div className="mx-1.5 my-2 hidden h-px bg-border xl:block" />
        {viewButton(
          view === 'my' && filter === 'all',
          listHref(allOrMineView),
          <User className="size-4" />,
          myLabel,
          counts.my!
        )}
        {FILTERS.map((item) => (
          <CommonButton
            key={item.id}
            type="button"
            variant="ghost"
            size="default"
            onClick={() => navigate(listHref(allOrMineView, item.id))}
            className={cn(
              'relative h-auto w-auto justify-start gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-[13px] text-muted-foreground transition-all duration-200 ease-out hover:bg-muted hover:text-foreground xl:w-full xl:pl-[36px]',
              view === 'my' && filter === item.id && ACTIVE_ITEM
            )}
            label={
              <>
                <span className="truncate">{item.label}</span>
                <span className="ml-auto min-w-[1.75rem] text-right text-[11.5px] font-bold tabular-nums">
                  {counts[item.id]}
                </span>
              </>
            }
          />
        ))}
        {isSuperAdmin ? (
          <div className="flex shrink-0 flex-col gap-1 px-2.5 pt-3 text-[11px] font-bold uppercase tracking-[0.1em] text-muted-foreground">
            <span>AP member</span>
            <CommonDropdown
              value={memberFilter}
              onValueChange={setMemberFilter}
              ariaLabel="AP member"
              triggerClassName="min-h-[38px] w-full rounded-xl border-border bg-background px-2.5 text-[13.5px] font-medium normal-case tracking-normal text-foreground"
              options={[
                { value: 'all', label: 'Everyone' },
                ...members.map((member) => ({
                  value: member.id,
                  label: member.name,
                })),
              ]}
            />
          </div>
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
          {showSkeleton ? (
            <CommonSkeleton className="h-3.5 w-16" />
          ) : (
            <span className="text-[13px] tabular-nums text-muted-foreground">
              {total} {total === 1 ? 'load' : 'loads'}
            </span>
          )}
          <div className="flex-1" />
          <CommonInputText
            id="payables-load-search"
            label="Search loads"
            labelClassName="sr-only"
            wrapperClassName="min-w-0 flex-1 sm:min-w-[280px] sm:flex-none"
            type="text"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Search LR, load ID, shipper, carrier or AWB"
            leadingIcon={<Search className="size-4 shrink-0" />}
            className="h-[38px] rounded-xl border-border bg-background pr-3 text-[13.5px] shadow-none focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-primary/15"
          />
          <CommonButton
            aria-label="Refresh"
            title="Refresh"
            variant="outline"
            size="sm"
            disabled={isFetching}
            label={
              <RefreshCw
                className={cn('size-3.5', isFetching && 'animate-spin')}
              />
            }
            onClick={refresh}
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1080px] table-fixed border-collapse text-left">
            <colgroup>
              {columns.map(({ header, width }) => (
                <col key={header} style={{ width }} />
              ))}
            </colgroup>
            <thead>
              <tr>
                {columns.map(({ header }) => (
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
              key={`${view}-${filter}-${page}-${showSkeleton ? 'loading' : 'ready'}`}
              className="duration-200 ease-out animate-in fade-in"
            >
              {showSkeleton ? (
                <CommonTableSkeleton
                  columns={columns.length}
                  label="Loading loads"
                  className="border-t-0"
                  cellClassName="border-b border-border px-3.5"
                />
              ) : error ? (
                <tr>
                  <td
                    colSpan={columns.length}
                    className="px-5 py-14 text-center"
                  >
                    <TriangleAlert className="mx-auto mb-3 size-11 text-border" />
                    <h3 className="text-[16px] font-semibold">
                      Could not load Payables
                    </h3>
                    <p className="mt-1 text-muted-foreground">
                      {getApiErrorMessage(error)}
                    </p>
                    <CommonButton
                      label="Try again"
                      variant="outline"
                      className="mt-3.5"
                      onClick={refresh}
                    />
                  </td>
                </tr>
              ) : count ? (
                isApprovals ? (
                  waitingPage.map((row) => (
                    <ApprovalRow
                      key={row.request.id}
                      row={row}
                      onOpen={() => navigate(`/payables/${row.load.id}`)}
                    />
                  ))
                ) : view === 'new' ? (
                  rows.map((load) => (
                    <NewRow
                      key={load.id}
                      load={load}
                      onOpen={() => openLoad(load)}
                      onClaim={() => claim(load)}
                    />
                  ))
                ) : (
                  rows.map((load) => (
                    <MyRow
                      key={load.id}
                      load={load}
                      isSuperAdmin={isSuperAdmin}
                      onOpen={() => openLoad(load)}
                    />
                  ))
                )
              ) : (
                <tr>
                  <td
                    colSpan={columns.length}
                    className="px-5 py-14 text-center"
                  >
                    <Inbox className="mx-auto mb-3 size-11 text-border" />
                    <h3 className="text-[16px] font-semibold">{emptyTitle}</h3>
                    <p className="mx-auto mt-1.5 max-w-[44ch] text-muted-foreground">
                      {emptyText}
                    </p>
                    {searchQuery.trim() ? (
                      <CommonButton
                        label="Clear search"
                        variant="outline"
                        className="mt-3.5"
                        onClick={() => setSearchQuery('')}
                      />
                    ) : view === 'my' && filter === 'all' && !isSuperAdmin ? (
                      <CommonButton
                        label="Open New loads"
                        className="mt-3.5"
                        onClick={() => navigate(listHref('new'))}
                      />
                    ) : null}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {total > TRACKING_PAGE_SIZE ? (
          <CommonPagination
            currentPage={page}
            pageSize={TRACKING_PAGE_SIZE}
            totalRows={total}
            onPageChange={setPage}
            onPageSizeChange={() => undefined}
            hidePageSizeSelector
            labels={{
              rowCount: () =>
                `Showing ${(page - 1) * TRACKING_PAGE_SIZE + 1} - ${(page - 1) * TRACKING_PAGE_SIZE + count} of ${total}`,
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

/** Rows open with a click, or Enter when focused. */
function Row({
  onOpen,
  children,
}: {
  onOpen: () => void;
  children: React.ReactNode;
}) {
  return (
    <tr
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(event) => {
        if (event.key === 'Enter' && event.target === event.currentTarget) {
          onOpen();
        }
      }}
      className="cursor-pointer transition-colors hover:bg-primary/5 focus-visible:bg-primary/5 focus-visible:outline-none"
    >
      {children}
    </tr>
  );
}

function LoadCell({ lr, code }: { lr: string; code: string }) {
  return (
    <td className={CELL}>
      <div className={MAIN}>{lr}</div>
      {lr !== code ? <div className={SUB}>{code}</div> : null}
    </td>
  );
}

function NewRow({
  load,
  onOpen,
  onClaim,
}: {
  load: ApLoad;
  onOpen: () => void;
  onClaim: () => void;
}) {
  const daysSincePod = days(load.podAt, TODAY);
  return (
    <Row onOpen={onOpen}>
      <LoadCell lr={load.lr} code={load.code} />
      <td className={CELL}>
        <div className={BOLD} title={load.shipper}>
          {load.shipper}
        </div>
        <div className={SUB}>
          {load.from} → {load.to}
        </div>
      </td>
      <td className={CELL}>
        <div className={TEXT}>{load.carrier.name}</div>
        <div className={SUB}>{load.carrier.type}</div>
      </td>
      <td className={CELL}>
        <div className={TEXT}>{fmtD(load.podAt)}</div>
        <div className={SUB}>
          {daysSincePod === 0
            ? 'Today'
            : daysSincePod + (daysSincePod === 1 ? ' day' : ' days') + ' ago'}
        </div>
      </td>
      <td className={cn(CELL, 'text-[13.5px] font-semibold tabular-nums')}>
        {inr(load.before)}
      </td>
      <td className={CELL}>
        {load.outcome === 'issue' ? (
          <Tag label="With issues" tone="red" />
        ) : (
          <Tag label="Without issues" tone="green" />
        )}
      </td>
      <td className={CELL}>
        <CommonButton
          label="Claim"
          size="sm"
          onClick={(event) => {
            event.stopPropagation();
            onClaim();
          }}
        />
      </td>
    </Row>
  );
}

function PodSummary({ load }: { load: ApLoad }) {
  const nothingYet = !load.pod.method && !load.pod.lost && !load.pod.receivedOn;
  if (status(load) === 'nomethod' || nothingYet)
    return <Tag label="POD details missing" tone="amber" />;
  const how =
    load.pod.method === 'courier'
      ? `${load.pod.courier} · ${load.pod.awb}`
      : 'Driver bringing it';
  let when: React.ReactNode;
  if (load.pod.lost)
    when = (
      <span className={WARN}>
        Lost by {load.pod.lost.by.toLowerCase()} · {fmtD(load.pod.lost.on)}
      </span>
    );
  else if (load.pod.receivedOn) when = `Received ${fmtD(load.pod.receivedOn)}`;
  else {
    const late = load.pod.expected ? days(load.pod.expected, TODAY) : 0;
    when = (
      <>
        Expected {fmtD(load.pod.expected)}
        {late > 0 ? (
          <span className={WARN}>
            {' '}
            · {late} {late === 1 ? 'day' : 'days'} late
          </span>
        ) : null}
      </>
    );
  }
  return (
    <>
      <div className={TEXT}>{how}</div>
      <div className={SUB}>{when}</div>
    </>
  );
}

function MyRow({
  load,
  isSuperAdmin,
  onOpen,
}: {
  load: ApLoad;
  isSuperAdmin: boolean;
  onOpen: () => void;
}) {
  const loadStatus = status(load);
  const daysInBucket = bucketDays(load);
  const podPenalty = penalty(load);
  return (
    <Row onOpen={onOpen}>
      <LoadCell lr={load.lr} code={load.code} />
      <td className={CELL}>
        <div className={BOLD} title={load.carrier.name}>
          {load.carrier.name}
        </div>
        <div className={SUB}>
          {load.shipper} · {load.from} → {load.to}
        </div>
      </td>
      <td className={CELL}>
        <PodSummary load={load} />
      </td>
      <td className={cn(CELL, 'tabular-nums')}>
        <div className={cn(TEXT, podPenalty && !load.pod.receivedOn && WARN)}>
          {daysInBucket} {daysInBucket === 1 ? 'day' : 'days'}
        </div>
        <div className={SUB}>
          {podPenalty === null ? (
            'Penalty on hold'
          ) : podPenalty ? (
            <span className={WARN}>Penalty − {inr(podPenalty)}</span>
          ) : (
            'No penalty'
          )}
        </div>
      </td>
      <td className={cn(CELL, 'text-[13.5px] font-semibold tabular-nums')}>
        {inr(load.before)}
      </td>
      <td className={CELL}>
        <div className="flex flex-wrap gap-1">
          {loadStatus === 'new' ? (
            <Tag label="Not claimed" tone="muted" />
          ) : null}
          {loadStatus === 'nomethod' || loadStatus === 'new' ? (
            load.outcome === 'issue' ? (
              <Tag label="With issues" tone="red" />
            ) : (
              <Tag label="Without issues" tone="green" />
            )
          ) : (
            <Tag
              label={SHORT[loadStatus]!}
              tone={pipTone(STATUS[loadStatus]!.tone)}
            />
          )}
          {load.rejected && loadStatus !== 'requested' ? (
            <Tag label="Request rejected" tone="red" />
          ) : null}
          {load.outcome === 'issue' &&
          loadStatus !== 'nomethod' &&
          loadStatus !== 'new' ? (
            <Tag label="With issues" tone="red" />
          ) : null}
        </div>
        {isSuperAdmin && load.claimedBy ? (
          <div className={cn(SUB, 'mt-1.5 flex items-center gap-1.5')}>
            <TrackingOwnerAvatar
              initials={initials(load.ownerName)}
              className="size-5 text-[9px]"
            />
            {load.ownerName}
          </div>
        ) : null}
      </td>
    </Row>
  );
}

function ApprovalRow({
  row,
  onOpen,
}: {
  row: ApApiApproval;
  onOpen: () => void;
}) {
  const { request, load } = row;
  return (
    <Row onOpen={onOpen}>
      <td className={CELL}>
        <div className={MAIN}>{request.requestNumber}</div>
        <div className={SUB}>{fmtD(istDay(request.raisedAt))}</div>
      </td>
      <LoadCell lr={load.lrNumber ?? load.code} code={load.code} />
      <td className={CELL}>
        <div className={BOLD}>{row.carrierName ?? '—'}</div>
        <div className={SUB}>{row.shipperName ?? '—'}</div>
      </td>
      <td className={cn(CELL, TEXT, 'tabular-nums')}>
        {inr(Number(request.grossAmount))}
      </td>
      <td className={cn(CELL, TEXT, 'tabular-nums')}>
        {Number(request.tdsPercent)}%
      </td>
      <td className={cn(CELL, 'text-[13.5px] font-semibold tabular-nums')}>
        {inr2(Number(request.netAmount))}
      </td>
      <td className={cn(CELL, TEXT)}>{row.raisedByName ?? '—'}</td>
    </Row>
  );
}
