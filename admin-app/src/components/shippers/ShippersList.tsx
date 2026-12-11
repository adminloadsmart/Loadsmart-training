'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Download } from 'lucide-react';
import { toast } from 'sonner';

import { SummaryCards } from '@/components/partners/PartnerParts';
import { AssignSalespersonDrawer } from '@/components/shippers/AssignSalespersonDrawer';
import { CommonSearchInput } from '@/components/admin/ui/CommonSearchInput';
import { CommonTabs } from '@/components/admin/ui/CommonTabs';
import { Pip } from '@/components/admin/ui/Pip';
import { TableLoadingState } from '@/components/admin/ui/TableLoadingState';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { getApiErrorMessage } from '@/lib/api/getApiErrorMessage';
import { inr } from '@/lib/shipper-terms';
import { shipperStatus } from '@/lib/shippers';
import { cn } from '@/lib/utils';
import {
  useGetShipperAccountsQuery,
  useLazyGetShipperAccountsQuery,
} from '@/store/api/loadsmartOpsApi';
import type { ShipperAccountRow } from '@/types/loadsmart-ops';

const TABS = [
  { id: 'all', label: 'All' },
  { id: 'active', label: 'Approved' },
  { id: 'awaiting', label: 'Awaiting' },
  { id: 'suspended', label: 'On Hold' },
  { id: 'rejected', label: 'Rejected' },
] as const;
type TabId = (typeof TABS)[number]['id'];

const PAGE_SIZE = 8;
const TH =
  'px-6 py-4 text-[12px] font-extrabold uppercase tracking-[0.99px] text-foreground';

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

const csvCell = (value: string | number | null) =>
  `"${String(value ?? '').replace(/"/g, '""')}"`;

export function ShippersList() {
  const router = useRouter();
  const [tab, setTab] = React.useState<TabId>('all');
  const [search, setSearch] = React.useState('');
  const [page, setPage] = React.useState(1);
  const term = useDebouncedValue(search.trim(), 300);
  const [exporting, setExporting] = React.useState(false);
  const [fetchPage] = useLazyGetShipperAccountsQuery();
  // The shipper whose salesperson is being assigned or changed.
  const [assigning, setAssigning] = React.useState<ShipperAccountRow | null>(
    null
  );

  const filters = {
    status: tab === 'all' ? undefined : tab,
    search: term || undefined,
  };
  const { data, isLoading, isError, error } = useGetShipperAccountsQuery({
    ...filters,
    page,
    limit: PAGE_SIZE,
  });

  const counts = data?.counts ?? {};
  const summary = data?.summary;
  const total = data?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const exportCsv = async () => {
    setExporting(true);
    try {
      const rows: ShipperAccountRow[] = [];
      for (let next = 1; ; next += 1) {
        const result = await fetchPage({
          ...filters,
          page: next,
          limit: 100,
        }).unwrap();
        rows.push(...result.items);
        if (rows.length >= result.total || !result.items.length) break;
      }
      const lines = [
        [
          'Shipper',
          'City',
          'GSTIN',
          'Salesperson',
          'Loads, 30 d',
          'Outstanding',
          'Status',
        ],
        ...rows.map((row) => [
          row.name,
          row.city,
          row.gstin,
          row.salesName,
          row.loadsLast30Days,
          row.outstanding,
          shipperStatus(row.status).label,
        ]),
      ].map((line) => line.map(csvCell).join(','));
      const url = URL.createObjectURL(
        new Blob([lines.join('\n')], { type: 'text/csv' })
      );
      const link = document.createElement('a');
      link.href = url;
      link.download = 'shippers.csv';
      link.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast.error('Could not export', { description: getApiErrorMessage(err) });
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <SummaryCards
        cards={[
          {
            label: 'Approved',
            value: String(summary?.approved ?? 0),
            note: `${summary?.movedLoadIn30Days ?? 0} moved a load in 30 days`,
          },
          {
            label: 'Awaiting approval',
            value: String(summary?.awaiting ?? 0),
            note: `${summary?.waitingOverADay ?? 0} waiting over a day`,
          },
          {
            label: 'No salesperson',
            value: String(summary?.noSalesperson ?? 0),
            note: 'Shippers with nobody on the account',
          },
          {
            label: 'With overdue invoices',
            value: String(summary?.withOverdue ?? 0),
            note: `${inr(summary?.overdueAmount ?? 0)} overdue`,
          },
        ]}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <CommonTabs
          items={TABS.map((item) => ({
            id: item.id,
            label: item.label,
            count: counts[item.id] ?? 0,
          }))}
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
            placeholder="Search by shipper name, GSTIN, or location…"
            className="min-w-[320px]"
          />
          <button
            type="button"
            onClick={exportCsv}
            disabled={exporting}
            className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-5 py-2.5 text-[14px] font-medium shadow-sm hover:bg-muted/50 disabled:opacity-60"
          >
            <Download className="size-4" />
            {exporting ? 'Exporting…' : 'Export CSV'}
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
        {isLoading ? (
          <TableLoadingState
            label="Loading shippers…"
            className="rounded-none border-0 shadow-none"
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] text-left">
              <thead>
                <tr className="border-b border-border bg-head-table">
                  <th className={TH}>Shipper</th>
                  <th className={TH}>GSTIN</th>
                  <th className={TH}>Salesperson</th>
                  <th className={TH}>Loads, 30 d</th>
                  <th className={TH}>Outstanding</th>
                  <th className={TH}>Status</th>
                </tr>
              </thead>
              <tbody>
                {isError ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-12 text-center">
                      <b className="block text-sm">
                        Could not load the shippers
                      </b>
                      <span className="text-[12px] text-muted-foreground">
                        {getApiErrorMessage(error)}
                      </span>
                    </td>
                  </tr>
                ) : data?.items.length ? (
                  data.items.map((shipper) => {
                    const status = shipperStatus(shipper.status);
                    return (
                      <tr
                        key={shipper.id}
                        className="cursor-pointer border-b border-border transition-colors last:border-b-0 hover:bg-muted/40"
                        onClick={() => router.push(`/shippers/${shipper.id}`)}
                      >
                        <td className="px-6 py-5 align-middle">
                          <div className="text-[15px] font-medium">
                            {shipper.name}
                          </div>
                          <div className="text-[13px] text-muted-foreground">
                            {shipper.city ?? '—'}
                          </div>
                        </td>
                        <td className="px-6 py-5 text-[14px]">
                          {shipper.gstin ?? '—'}
                        </td>
                        <td
                          className="px-6 py-5 text-[14.5px]"
                          // The row opens the shipper; Assign / Change stays on this list.
                          onClick={(event) => event.stopPropagation()}
                        >
                          <span className="inline-flex items-center gap-3">
                            {shipper.salesName ? (
                              <span
                                title={
                                  shipper.salesSource === 'referral'
                                    ? 'From the referral code the shipper signed up with'
                                    : undefined
                                }
                              >
                                {shipper.salesName}
                              </span>
                            ) : (
                              <span className="font-medium text-orange-600">
                                Not assigned
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => setAssigning(shipper)}
                              className="text-[13px] text-primary underline"
                            >
                              {shipper.salesName ? 'Change' : 'Assign'}
                            </button>
                          </span>
                        </td>
                        <td className="px-6 py-5 text-[14.5px] tabular-nums">
                          {shipper.loadsLast30Days}
                        </td>
                        <td className="px-6 py-5 text-[14.5px] tabular-nums">
                          {inr(shipper.outstanding)}
                        </td>
                        <td className="px-6 py-5">
                          <Pip
                            label={status.label}
                            tone={status.tone}
                            dot={false}
                          />
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={6} className="px-5 py-12 text-center">
                      <b className="block text-sm">No shippers found</b>
                      <span className="text-[12px] text-muted-foreground">
                        {term
                          ? 'Nothing matches that search.'
                          : 'No shippers here yet.'}
                      </span>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-6 py-4 text-[14px] text-muted-foreground">
          <span>
            Showing <b className="text-foreground">{data?.items.length ?? 0}</b>{' '}
            of <b className="text-foreground">{total}</b>{' '}
            {plural(total, 'shipper').replace(/^\d+ /, '')}
          </span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage(page - 1)}
              className="rounded-xl border border-border px-4 py-2 disabled:opacity-50"
            >
              Previous
            </button>
            <span>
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
      </div>
      <AssignSalespersonDrawer
        shipper={assigning}
        onClose={() => setAssigning(null)}
      />
    </div>
  );
}
