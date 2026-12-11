'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Download, MessageCircle } from 'lucide-react';
import { toast } from 'sonner';

import { CommonSearchInput } from '@/components/admin/ui/CommonSearchInput';
import { CommonTabs } from '@/components/admin/ui/CommonTabs';
import { CommonTableSkeleton } from '@/components/admin/ui/CommonSkeleton';
import { SummaryCards, TH, Tag } from '@/components/partners/PartnerParts';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { getApiErrorMessage } from '@/lib/api/getApiErrorMessage';
import {
  BROKER_STATUS as STATUS,
  brokerStatusLabel as statusLabel,
  formatPhone,
} from '@/lib/brokers';
import { exportCsv, type CsvColumn } from '@/lib/export-csv';
import { cn } from '@/lib/utils';
import {
  useGetBrokersQuery,
  useLazyGetBrokersQuery,
} from '@/store/api/loadsmartOpsApi';
import type { BrokerListItem } from '@/types/loadsmart-ops';

const TABS = [
  { id: 'all', label: 'All' },
  { id: 'approved', label: 'Approved' },
  { id: 'awaiting_approval', label: 'Awaiting' },
  { id: 'on_hold', label: 'On Hold' },
  { id: 'rejected', label: 'Rejected' },
] as const;
type TabId = (typeof TABS)[number]['id'];

const PAGE_SIZE = 10;
const EXPORT_PAGE_SIZE = 100;

const laneText = (b: BrokerListItem) =>
  `${b.lane.origin} ⇢ ${b.lane.destinations.join(', ')}`;

/** The line under the status tag: late original PODs first, else not on WhatsApp. */
function statusNote(
  b: BrokerListItem
): { text: string; tone: 'red' | 'muted' } | null {
  if (b.pendingOriginalPods > 0) {
    const n = b.pendingOriginalPods;
    return { text: `${n} POD${n === 1 ? '' : 's'} past 15 days`, tone: 'red' };
  }
  if (!b.isOnWhatsapp) return { text: 'Not on WhatsApp', tone: 'muted' };
  return null;
}

const CSV_COLUMNS: CsvColumn<BrokerListItem>[] = [
  { header: 'Broker', value: (b) => b.brokerName },
  { header: 'Contact', value: (b) => b.contactName },
  { header: 'Phone', value: (b) => b.phone },
  { header: 'On WhatsApp', value: (b) => (b.isOnWhatsapp ? 'Yes' : 'No') },
  { header: 'Email', value: (b) => b.email ?? '' },
  { header: 'Base', value: (b) => b.base },
  { header: 'Sources (trucks)', value: (b) => b.truckSources.join(', ') },
  { header: 'Lanes', value: (b) => b.lane.label },
  { header: 'TDS', value: (b) => `${b.tdsPercent}%` },
  { header: 'Loads, 30 d', value: (b) => b.loadsLast30Days },
  { header: 'Rating', value: (b) => b.rating ?? '' },
  { header: 'Status', value: statusLabel },
  { header: 'Original PODs past 15 days', value: (b) => b.pendingOriginalPods },
];

export function BrokersList() {
  const router = useRouter();
  const [tab, setTab] = React.useState<TabId>('all');
  const [search, setSearch] = React.useState('');
  const [page, setPage] = React.useState(1);
  const term = useDebouncedValue(search.trim(), 300);
  const [exporting, setExporting] = React.useState(false);
  const [fetchPage] = useLazyGetBrokersQuery();

  const filters = {
    status: tab === 'all' ? undefined : tab,
    search: term || undefined,
  };
  const { data, isLoading, isFetching, isError, error } = useGetBrokersQuery({
    ...filters,
    page,
    limit: PAGE_SIZE,
  });

  const summary = data?.summary;
  const total = data?.total ?? 0;
  const pages = Math.max(1, data?.totalPages ?? 1);
  const rows = data?.items ?? [];

  const onExport = async () => {
    setExporting(true);
    try {
      const all: BrokerListItem[] = [];
      for (let next = 1; ; next += 1) {
        const result = await fetchPage({
          ...filters,
          page: next,
          limit: EXPORT_PAGE_SIZE,
        }).unwrap();
        all.push(...result.items);
        if (next >= result.totalPages || !result.items.length) break;
      }
      exportCsv('brokers.csv', CSV_COLUMNS, all);
    } catch (err) {
      toast.error('Could not export', { description: getApiErrorMessage(err) });
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <SummaryCards
        loading={isLoading}
        cards={[
          {
            label: 'Approved',
            value: String(summary?.approved.count ?? 0),
            note: `${summary?.approved.placedLoadLast30Days ?? 0} placed a load in 30 days`,
          },
          {
            label: 'Awaiting approval',
            value: String(summary?.awaitingApproval.count ?? 0),
            note: 'Waiting on the Approval team',
          },
          {
            label: 'On hold',
            value: String(summary?.onHold.count ?? 0),
            note: 'KYC or PAN discrepancy',
            accent: true,
          },
          {
            label: 'Original POD past 15 days',
            value: String(summary?.originalPodsPast15Days.count ?? 0),
            note: `Across ${summary?.originalPodsPast15Days.brokers ?? 0} brokers`,
          },
          {
            label: 'On WhatsApp',
            value: String(summary?.onWhatsapp.count ?? 0),
            note: `${summary?.onWhatsapp.notOnWhatsapp ?? 0} not on WhatsApp`,
          },
        ]}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <CommonTabs
          items={TABS.map((t) => ({
            id: t.id,
            label: t.label,
            count: data?.tabs[t.id] ?? 0,
          }))}
          isLoading={isLoading}
          activeId={tab}
          onSelect={(id) => {
            setTab(id);
            setPage(1);
          }}
          className="max-w-full overflow-x-auto"
        />
        <div className="flex flex-wrap items-center gap-3">
          <CommonSearchInput
            value={search}
            onChange={(value) => {
              setSearch(value);
              setPage(1);
            }}
            placeholder="Search by broker name, contact, base or lane…"
            className="min-w-[320px]"
          />
          <button
            type="button"
            onClick={onExport}
            disabled={exporting}
            className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-5 py-2.5 text-[14px] font-medium shadow-sm hover:bg-muted/50 disabled:opacity-60"
          >
            <Download className="size-4" />
            {exporting ? 'Exporting…' : 'Export CSV'}
          </button>
        </div>
      </div>

      <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
        <div
          className={cn(
            'overflow-x-auto transition-opacity',
            isFetching && !isLoading && 'opacity-60'
          )}
        >
          <table className="w-full min-w-[1080px] text-left">
            <thead>
              <tr className="border-b border-border bg-head-table">
                <th className={TH}>Broker</th>
                <th className={TH}>Base</th>
                <th className={TH}>Sources (trucks)</th>
                <th className={TH}>Lanes</th>
                <th className={TH}>TDS</th>
                <th className={TH}>Loads, 30 d</th>
                <th className={TH}>Rating</th>
                <th className={TH}>Status & compliance</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <CommonTableSkeleton
                  columns={8}
                  rows={8}
                  label="Loading brokers…"
                  className="border-t-0 border-b border-border [&>td]:px-6 [&>td]:py-5"
                />
              ) : isError ? (
                <tr>
                  <td colSpan={8} className="px-6 py-12 text-center">
                    <b className="block text-sm">Could not load the brokers</b>
                    <span className="text-[12px] text-muted-foreground">
                      {getApiErrorMessage(error)}
                    </span>
                  </td>
                </tr>
              ) : rows.length ? (
                rows.map((row) => {
                  const note = statusNote(row);
                  return (
                    <tr
                      key={row.id}
                      onClick={() => router.push(`/brokers/${row.id}`)}
                      className="cursor-pointer border-b border-border transition-colors last:border-b-0 hover:bg-muted/40"
                    >
                      <td className="px-6 py-5">
                        <div className="text-[15px] font-semibold">
                          {row.brokerName}
                        </div>
                        <div className="mt-1 flex items-center gap-2 text-[13.5px] text-muted-foreground">
                          {row.contactName} ·
                          <span className="text-primary">
                            {formatPhone(row.phone)}
                          </span>
                          {row.isOnWhatsapp ? (
                            <MessageCircle
                              className="size-3.5 fill-emerald-500 text-emerald-500"
                              aria-label="On WhatsApp"
                            />
                          ) : null}
                        </div>
                      </td>
                      <td className="px-6 py-5 text-[14.5px]">{row.base}</td>
                      <td className="px-6 py-5 text-[14.5px]">
                        {row.truckSources.join(', ') || '—'}
                      </td>
                      <td className="px-6 py-5 text-[14.5px]">
                        {laneText(row)}
                      </td>
                      <td className="px-6 py-5 text-[14.5px]">
                        {row.tdsPercent}%
                      </td>
                      <td className="px-6 py-5 text-[14.5px] font-semibold tabular-nums">
                        {row.loadsLast30Days}
                      </td>
                      <td className="px-6 py-5 text-[14.5px] tabular-nums">
                        {row.rating?.toFixed(1) ?? '—'}
                      </td>
                      <td className="px-6 py-5">
                        <Tag
                          label={statusLabel(row)}
                          tone={STATUS[row.status].tone}
                          pill
                        />
                        {note ? (
                          <div
                            className={cn(
                              'mt-1 text-[13px]',
                              note.tone === 'red'
                                ? 'text-red-600'
                                : 'text-muted-foreground'
                            )}
                          >
                            {note.text}
                          </div>
                        ) : null}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={8} className="px-6 py-12 text-center">
                    <b className="block text-sm">No brokers found</b>
                    <span className="text-[12px] text-muted-foreground">
                      {term
                        ? 'Nothing matches that search.'
                        : 'No brokers here yet.'}
                    </span>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-6 py-4 text-[14px] text-muted-foreground">
          <span>
            Showing <b className="text-foreground">{rows.length}</b> of{' '}
            <b className="text-foreground">{total}</b> brokers
            <span className="ml-2 text-[13px]">
              · A fleet owner who also brokers is onboarded in each master
              separately.
            </span>
          </span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage(page - 1)}
              className="rounded-xl border border-border px-4 py-2 text-foreground disabled:opacity-50"
            >
              Previous
            </button>
            <span className="text-foreground">
              Page {page} of {pages}
            </span>
            <button
              type="button"
              disabled={page >= pages}
              onClick={() => setPage(page + 1)}
              className="rounded-xl border border-border px-4 py-2 text-foreground disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
