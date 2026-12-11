'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Download } from 'lucide-react';

import { CommonSearchInput } from '@/components/admin/ui/CommonSearchInput';
import { CommonTabs } from '@/components/admin/ui/CommonTabs';
import {
  ListFooter,
  SummaryCards,
  TH,
  Tag,
} from '@/components/partners/PartnerParts';
import {
  FLEET_OWNER_TABS,
  FLEET_OWNERS,
  FLEET_STATUS_GROUP,
  fleetOwnerStats,
  type FleetTabId,
} from '@/data/fleet-owners-data';
import { cn } from '@/lib/utils';

export function FleetOwnersList() {
  const router = useRouter();
  const [tab, setTab] = React.useState<FleetTabId>('all');
  const [search, setSearch] = React.useState('');

  const stats = fleetOwnerStats();
  const rows = FLEET_OWNERS.filter((row) => {
    if (tab !== 'all' && FLEET_STATUS_GROUP[row.status.label] !== tab)
      return false;
    const q = search.trim().toLowerCase();
    return (
      !q ||
      [row.name, row.contact, row.phone, row.base, row.lanes]
        .join(' ')
        .toLowerCase()
        .includes(q)
    );
  });

  return (
    <div className="flex flex-col gap-6">
      <SummaryCards cards={stats.cards} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <CommonTabs
          items={FLEET_OWNER_TABS.map((t) => ({
            ...t,
            count: stats.count(t.id),
          }))}
          activeId={tab}
          onSelect={setTab}
          className="max-w-full overflow-x-auto"
        />
        <div className="flex flex-wrap items-center gap-3">
          <CommonSearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search by fleet owner, contact, base or truck…"
            className="min-w-[320px]"
          />
          <button
            type="button"
            className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-5 py-2.5 text-[14px] font-medium hover:bg-muted/50"
          >
            <Download className="size-4" />
            Export CSV
          </button>
        </div>
      </div>

      <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1040px] text-left">
            <thead>
              <tr className="border-b border-border bg-head-table">
                <th className={TH}>Fleet owner</th>
                <th className={TH}>Base</th>
                <th className={TH}>Trucks</th>
                <th className={TH}>Preferred lanes</th>
                <th className={TH}>TDS</th>
                <th className={TH}>Trucker sales</th>
                <th className={TH}>Rating</th>
                <th className={TH}>Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.length ? (
                rows.map((row) => (
                  <tr
                    key={row.id}
                    onClick={() => router.push(`/fleet-owners/${row.id}`)}
                    className="cursor-pointer border-b border-border transition-colors last:border-b-0 hover:bg-muted/40"
                  >
                    <td className="px-6 py-5">
                      <div className="text-[15px] font-medium">{row.name}</div>
                      <div className="text-[13px] text-muted-foreground">
                        {row.contact} ·{' '}
                        <span className="text-primary">{row.phone}</span>
                      </div>
                    </td>
                    <td className="px-6 py-5 text-[14.5px]">{row.base}</td>
                    <td className="px-6 py-5 text-[14.5px] tabular-nums">
                      {row.trucks}
                    </td>
                    <td className="px-6 py-5 text-[14.5px]">{row.lanes}</td>
                    <td className="px-6 py-5 text-[14.5px]">{row.tds}</td>
                    <td className="px-6 py-5 text-[14.5px]">{row.sales}</td>
                    <td className="px-6 py-5 text-[14.5px] tabular-nums">
                      {row.rating ?? '—'}
                    </td>
                    <td className="px-6 py-5">
                      <Tag
                        label={row.status.label}
                        tone={row.status.tone}
                        pill
                      />
                      {row.note ? (
                        <div
                          className={cn(
                            'mt-1 text-[13px]',
                            row.note.tone === 'orange'
                              ? 'text-orange-600'
                              : 'text-muted-foreground'
                          )}
                        >
                          {row.note.text}
                        </div>
                      ) : null}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={8}
                    className="px-6 py-12 text-center text-[13px] text-muted-foreground"
                  >
                    No fleet owners match.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <ListFooter
          text={`Showing ${rows.length} of ${FLEET_OWNERS.length} fleet owners`}
          note="Trucks verified daily via Vahan & Sarathi API"
          pages={1}
        />
      </section>
    </div>
  );
}
