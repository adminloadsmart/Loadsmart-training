'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Download, MessageCircle, Plus, X } from 'lucide-react';
import { toast } from 'sonner';

import { CommonSearchInput } from '@/components/admin/ui/CommonSearchInput';
import { CommonTabs } from '@/components/admin/ui/CommonTabs';
import { CommonTableSkeleton } from '@/components/admin/ui/CommonSkeleton';
import { BrokerDriverDrawer } from '@/components/drivers/BrokerDriverDrawer';
import { SummaryCards, TH, Tag } from '@/components/partners/PartnerParts';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { getApiErrorMessage } from '@/lib/api/getApiErrorMessage';
import {
  DRIVER_STATUS,
  LICENCE_STATE,
  licenceClassLabel,
  licenceValidity,
} from '@/lib/broker-drivers';
import { formatPhone } from '@/lib/brokers';
import { exportCsv, type CsvColumn } from '@/lib/export-csv';
import { formatDateTime } from '@/lib/loadsmart-ops/format';
import { cn } from '@/lib/utils';
import {
  useGetBrokerDriversQuery,
  useLazyGetBrokerDriversQuery,
} from '@/store/api/loadsmartOpsApi';
import type { BrokerDriverListItem } from '@/types/loadsmart-ops';

const TABS = [
  { id: 'all', label: 'All' },
  { id: 'active', label: 'Active' },
  { id: 'inactive', label: 'Inactive' },
] as const;
type TabId = (typeof TABS)[number]['id'];

const PAGE_SIZE = 10;
const EXPORT_PAGE_SIZE = 100;
const COLUMNS = 8;

const CSV_COLUMNS: CsvColumn<BrokerDriverListItem>[] = [
  { header: 'Driver', value: (d) => d.fullName },
  { header: 'Mobile', value: (d) => d.mobile },
  { header: 'On WhatsApp', value: (d) => (d.isOnWhatsapp ? 'Yes' : 'No') },
  { header: 'Broker', value: (d) => d.broker.name },
  { header: 'Licence number', value: (d) => d.licenceNumber },
  { header: 'Date of birth', value: (d) => d.dateOfBirth ?? '' },
  { header: 'Licence class', value: (d) => licenceClassLabel(d) ?? '' },
  {
    header: 'Licence check',
    value: (d) => LICENCE_STATE[d.licence.state].label,
  },
  { header: 'Valid until', value: (d) => d.licence.validUntil ?? '' },
  { header: 'Last truck', value: (d) => d.lastVehicleNumber ?? '' },
  { header: 'Loads, 30 d', value: (d) => d.loadsLast30Days },
  { header: 'Loads, total', value: (d) => d.totalLoads },
  { header: 'Last load', value: (d) => d.lastLoad?.code ?? '' },
  { header: 'Status', value: (d) => DRIVER_STATUS[d.status].label },
];

export function DriversList() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const brokerId = searchParams.get('brokerId') ?? undefined;

  const [tab, setTab] = React.useState<TabId>('all');
  const [search, setSearch] = React.useState('');
  const [page, setPage] = React.useState(1);
  const [addOpen, setAddOpen] = React.useState(false);
  const term = useDebouncedValue(search.trim(), 300);
  const [exporting, setExporting] = React.useState(false);
  const [fetchPage] = useLazyGetBrokerDriversQuery();

  const filters = {
    brokerId,
    status: tab === 'all' ? undefined : tab,
    search: term || undefined,
  };
  const { data, isLoading, isFetching, isError, error } =
    useGetBrokerDriversQuery({ ...filters, page, limit: PAGE_SIZE });

  const summary = data?.summary;
  const total = data?.total ?? 0;
  const pages = Math.max(1, data?.totalPages ?? 1);
  const rows = data?.items ?? [];
  const brokerName = brokerId ? rows[0]?.broker.name : undefined;

  const onExport = async () => {
    setExporting(true);
    try {
      const all: BrokerDriverListItem[] = [];
      for (let next = 1; ; next += 1) {
        const result = await fetchPage({
          ...filters,
          page: next,
          limit: EXPORT_PAGE_SIZE,
        }).unwrap();
        all.push(...result.items);
        if (next >= result.totalPages || !result.items.length) break;
      }
      exportCsv('drivers.csv', CSV_COLUMNS, all);
    } catch (err) {
      toast.error('Could not export', { description: getApiErrorMessage(err) });
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {brokerId ? (
        <div className="flex flex-wrap items-center gap-2 text-[14px]">
          <span className="text-muted-foreground">Showing drivers of</span>
          <Link
            href={`/brokers/${brokerId}`}
            className="font-semibold text-primary hover:underline"
          >
            {brokerName ?? 'this broker'}
          </Link>
          <button
            type="button"
            onClick={() => router.push('/drivers')}
            className="inline-flex items-center gap-1 rounded-lg border border-border px-2 py-1 text-[12.5px] text-muted-foreground hover:bg-muted"
          >
            <X className="size-3.5" />
            All brokers
          </button>
        </div>
      ) : null}

      <SummaryCards
        loading={isLoading}
        cards={[
          {
            label: 'Drivers',
            value: String(summary?.total.count ?? 0),
            note: `${summary?.total.active ?? 0} active`,
          },
          {
            label: 'Licence verified',
            value: String(summary?.verified.count ?? 0),
            note: 'Latest Sarathi or manual check passed',
          },
          {
            label: 'Licence expiring',
            value: String(summary?.expiringIn30Days.count ?? 0),
            note: 'Within the next 30 days',
            accent: true,
          },
          {
            label: 'Needs attention',
            value: String(summary?.needsAttention.count ?? 0),
            note: 'Failed, expired or not checked',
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
            placeholder="Search by driver, mobile, licence or broker…"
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
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-[14px] font-medium text-primary-foreground shadow-sm hover:bg-primary/90"
          >
            <Plus className="size-4" />
            Add driver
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
          <table className="w-full min-w-[1180px] text-left">
            <thead>
              <tr className="border-b border-border bg-head-table">
                <th className={TH}>Driver</th>
                <th className={TH}>Broker</th>
                <th className={TH}>Licence</th>
                <th className={TH}>Licence check</th>
                <th className={TH}>Last truck</th>
                <th className={TH}>Loads, 30 d</th>
                <th className={TH}>Last load</th>
                <th className={TH}>Status</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <CommonTableSkeleton
                  columns={COLUMNS}
                  rows={8}
                  label="Loading drivers…"
                  className="border-t-0 border-b border-border [&>td]:px-6 [&>td]:py-5"
                />
              ) : isError ? (
                <tr>
                  <td colSpan={COLUMNS} className="px-6 py-12 text-center">
                    <b className="block text-sm">Could not load the drivers</b>
                    <span className="text-[12px] text-muted-foreground">
                      {getApiErrorMessage(error)}
                    </span>
                  </td>
                </tr>
              ) : rows.length ? (
                rows.map((row) => {
                  const validity = licenceValidity(row);
                  const licenceClass = licenceClassLabel(row);
                  return (
                    <tr
                      key={row.id}
                      onClick={() => router.push(`/drivers/${row.id}`)}
                      className="cursor-pointer border-b border-border transition-colors last:border-b-0 hover:bg-muted/40"
                    >
                      <td className="px-6 py-5">
                        <div className="text-[15px] font-semibold">
                          {row.fullName}
                        </div>
                        <div className="mt-1 flex items-center gap-2 text-[13.5px]">
                          <span className="text-primary">
                            {formatPhone(row.mobile)}
                          </span>
                          {row.isOnWhatsapp ? (
                            <MessageCircle
                              className="size-3.5 fill-emerald-500 text-emerald-500"
                              aria-label="On WhatsApp"
                            />
                          ) : null}
                        </div>
                      </td>
                      <td className="px-6 py-5 text-[14.5px]">
                        {row.broker.name}
                      </td>
                      <td className="px-6 py-5">
                        <div className="font-mono text-[14px]">
                          {row.licenceNumber}
                        </div>
                        {licenceClass ? (
                          <div className="mt-1 text-[13px] text-muted-foreground">
                            {licenceClass}
                          </div>
                        ) : null}
                      </td>
                      <td className="px-6 py-5">
                        <Tag
                          label={LICENCE_STATE[row.licence.state].label}
                          tone={LICENCE_STATE[row.licence.state].tone}
                          pill
                        />
                        {validity ? (
                          <div
                            className={cn(
                              'mt-1 text-[13px]',
                              validity.tone === 'red'
                                ? 'text-red-600'
                                : validity.tone === 'amber'
                                  ? 'text-amber-600'
                                  : 'text-muted-foreground'
                            )}
                          >
                            {validity.label}
                          </div>
                        ) : null}
                      </td>
                      <td className="px-6 py-5 font-mono text-[14px]">
                        {row.lastVehicleNumber ?? '—'}
                      </td>
                      <td className="px-6 py-5 text-[14.5px] tabular-nums">
                        <span className="font-semibold">
                          {row.loadsLast30Days}
                        </span>
                        <span className="text-muted-foreground">
                          {' '}
                          / {row.totalLoads} total
                        </span>
                      </td>
                      <td className="px-6 py-5 text-[14.5px]">
                        {row.lastLoad ? (
                          <>
                            <div className="font-medium">
                              {row.lastLoad.code ?? '—'}
                            </div>
                            <div className="mt-1 text-[13px] text-muted-foreground">
                              {formatDateTime(row.lastLoad.at, 'd MMM yyyy')}
                            </div>
                          </>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="px-6 py-5">
                        <Tag
                          label={DRIVER_STATUS[row.status].label}
                          tone={DRIVER_STATUS[row.status].tone}
                          pill
                        />
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={COLUMNS} className="px-6 py-12 text-center">
                    <b className="block text-sm">No drivers found</b>
                    <span className="text-[12px] text-muted-foreground">
                      {term
                        ? 'Nothing matches that search.'
                        : 'Drivers appear here once Placement names them on a broker’s load, or when you add one.'}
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
            <b className="text-foreground">{total}</b> drivers
            <span className="ml-2 text-[13px]">
              · A driver who drives for two brokers is listed under each.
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

      <BrokerDriverDrawer
        open={addOpen}
        onClose={() => setAddOpen(false)}
        defaultBrokerId={brokerId}
        onSaved={(driver) => router.push(`/drivers/${driver.id}`)}
      />
    </div>
  );
}
