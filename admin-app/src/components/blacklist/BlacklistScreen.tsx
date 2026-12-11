'use client';

import * as React from 'react';
import { format } from 'date-fns';
import { motion } from 'framer-motion';

import { CommonButton } from '@/components/admin/ui/CommonButton';
import {
  CommonDataTable,
  CommonEmptyState,
} from '@/components/admin/ui/CommonDataTable';
import { CommonFilterBar } from '@/components/admin/ui/CommonFilterBar';
import { CommonPagination } from '@/components/admin/ui/CommonPagination';
import { CommonSearchInput } from '@/components/admin/ui/CommonSearchInput';
import { CommonTabs } from '@/components/admin/ui/CommonTabs';
import { Pip } from '@/components/admin/ui/Pip';
import { TableLoadingState } from '@/components/admin/ui/TableLoadingState';
import { BlacklistDetailDrawer } from '@/components/blacklist/BlacklistDetailDrawer';
import { BlacklistDrawer } from '@/components/blacklist/BlacklistDrawer';
import {
  BLACKLIST_COPY as COPY,
  BLACKLIST_STATUS_TABS,
  BLACKLIST_TABLE_COLUMN_WIDTHS,
  BLACKLIST_TABLE_HEADERS,
  BLACKLIST_TYPE_META,
  BLACKLIST_TYPE_TABS,
} from '@/data/blacklist-content';
import { LIST_TABLE_MIN_HEIGHT } from '@/data/common/admin-ui';
import { getOrderedRevealMotion } from '@/lib/animations';
import { cn } from '@/lib/utils';
import { useGetBlacklistQuery } from '@/store/api/blacklistApi';
import type {
  BlacklistEntry,
  BlacklistPartyType,
  BlacklistStatus,
} from '@/types/blacklist';

const CELL = 'px-4 py-3.5 align-middle';

export const identifierChips = (e: Pick<BlacklistEntry, 'identifiers'>) => {
  const i = e.identifiers;
  return [
    i.gstin ? ['GST', i.gstin] : null,
    i.pan ? ['PAN', i.pan] : null,
    ...i.phones.map((p) => ['Phone', p]),
    i.dlNo ? ['DL', i.dlNo] : null,
    ...(i.vehicles ?? []).map((v) => ['Truck', v]),
  ].filter(Boolean) as Array<[string, string]>;
};

export function IdentifierList({
  entry,
  max,
}: {
  entry: Pick<BlacklistEntry, 'identifiers'>;
  max?: number;
}) {
  const all = identifierChips(entry);
  const shown = max ? all.slice(0, max) : all;
  return (
    <div className="flex flex-wrap gap-1">
      {shown.map(([k, v]) => (
        <span
          key={k + v}
          className="inline-flex items-center gap-1 rounded-md bg-muted px-1.5 py-0.5 text-[11.5px]"
        >
          <span className="font-semibold text-muted-foreground">{k}</span>
          <span className="font-mono">{v}</span>
        </span>
      ))}
      {max && all.length > max ? (
        <span className="text-[11.5px] text-muted-foreground">
          +{all.length - max}
        </span>
      ) : null}
    </div>
  );
}

type TypeTab = BlacklistPartyType | 'all';

export function BlacklistScreen() {
  const { data, isLoading } = useGetBlacklistQuery();
  const [typeTab, setTypeTab] = React.useState<TypeTab>('all');
  const [statusTab, setStatusTab] =
    React.useState<BlacklistStatus>('blacklisted');
  const [search, setSearch] = React.useState('');
  const [page, setPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(10);
  const [addOpen, setAddOpen] = React.useState(false);
  const [openId, setOpenId] = React.useState<string | null>(null);

  const items = data?.items ?? [];
  const q = search.trim().toLowerCase();
  const inStatus = items.filter((e) => e.status === statusTab);
  const rows = inStatus.filter(
    (e) =>
      (typeTab === 'all' || e.partyType === typeTab) &&
      (!q ||
        [e.name, e.detail, e.reason, ...identifierChips(e).map((x) => x[1])]
          .join(' ')
          .toLowerCase()
          .includes(q))
  );
  const pageRows = rows.slice((page - 1) * pageSize, page * pageSize);
  const typeTabs = BLACKLIST_TYPE_TABS.map((t) => ({
    ...t,
    count:
      t.id === 'all'
        ? inStatus.length
        : inStatus.filter((e) => e.partyType === t.id).length,
  }));
  const statusTabs = BLACKLIST_STATUS_TABS.map((t) => ({
    ...t,
    count: items.filter((e) => e.status === t.id).length,
  }));
  const open = items.find((e) => e.id === openId) ?? null;

  const resetKey = `${typeTab}|${statusTab}|${q}`;
  const [prevKey, setPrevKey] = React.useState(resetKey);
  if (prevKey !== resetKey) {
    setPrevKey(resetKey);
    if (page !== 1) setPage(1);
  }

  return (
    <div className="relative flex h-full min-h-0 flex-col gap-[18px]">
      <CommonFilterBar className="shrink-0" revealOrder={0}>
        <CommonTabs
          items={statusTabs}
          activeId={statusTab}
          onSelect={setStatusTab}
        />
        <CommonTabs
          items={typeTabs}
          activeId={typeTab}
          onSelect={setTypeTab}
          className="max-w-full overflow-x-auto"
        />
        <CommonSearchInput
          value={search}
          onChange={setSearch}
          placeholder={COPY.search}
          className="ml-auto"
        />
      </CommonFilterBar>

      <motion.div
        {...getOrderedRevealMotion(1)}
        className="flex flex-1 flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm"
        style={{ minHeight: LIST_TABLE_MIN_HEIGHT }}
      >
        <div className="flex shrink-0 flex-wrap items-center gap-3 border-b border-border px-5 py-4">
          <div>
            <h3 className="font-poppins text-[15px] font-bold">
              {COPY.listTitle}
            </h3>
            <p className="text-[12px] text-muted-foreground">
              {COPY.listSubtitle}
            </p>
          </div>
          <CommonButton
            label={COPY.add}
            onClick={() => setAddOpen(true)}
            className="ml-auto bg-orange-600 hover:bg-orange-700"
          />
        </div>

        {isLoading ? (
          <TableLoadingState
            label="Loading blacklist…"
            className="flex-1 rounded-none border-0 shadow-none"
          />
        ) : (
          <CommonDataTable
            headers={BLACKLIST_TABLE_HEADERS}
            columnWidths={BLACKLIST_TABLE_COLUMN_WIDTHS}
            minWidth="w-full min-w-[1040px]"
            className="rounded-none border-0 shadow-none"
            fillHeight
          >
            {pageRows.length ? (
              pageRows.map((e) => {
                const meta = BLACKLIST_TYPE_META[e.partyType];
                return (
                  <tr
                    key={e.id}
                    onClick={() => setOpenId(e.id)}
                    className="cursor-pointer border-b border-l-[3px] border-border border-l-transparent last:border-b-0 hover:border-l-primary hover:bg-muted/40"
                  >
                    <td className={CELL}>
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-2">
                          <Pip label={meta.label} tone={meta.tone} />
                          <span className="truncate text-[13px] font-semibold">
                            {e.name}
                          </span>
                        </div>
                        <span className="truncate text-[12px] text-muted-foreground">
                          {e.viaBroker
                            ? `Behind ${e.viaBroker.name} · ${e.detail}`
                            : e.detail}
                        </span>
                      </div>
                    </td>
                    <td className={CELL}>
                      <IdentifierList entry={e} max={3} />
                    </td>
                    <td className={CELL}>
                      <div className="text-[12.5px] font-medium">
                        {e.reasonCode}
                      </div>
                      <div className="line-clamp-1 text-[12px] text-muted-foreground">
                        {e.reason}
                      </div>
                    </td>
                    <td className={cn(CELL, 'text-[13px]')}>
                      {e.catches.length ? (
                        <span className="font-semibold text-red-600">
                          {e.catches.length}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className={CELL}>
                      <div className="text-[13px]">{e.blacklistedBy}</div>
                      <div className="text-[12px] text-muted-foreground">
                        {format(new Date(e.blacklistedAt), 'd MMM yyyy')}
                      </div>
                    </td>
                    <td className={CELL}>
                      <Pip
                        label={
                          e.status === 'blacklisted' ? 'Blacklisted' : 'Lifted'
                        }
                        tone={e.status === 'blacklisted' ? 'red' : 'muted'}
                        dot
                      />
                    </td>
                  </tr>
                );
              })
            ) : (
              <CommonEmptyState
                colSpan={BLACKLIST_TABLE_HEADERS.length}
                title={COPY.emptyTitle}
                description={COPY.emptyDescription}
              />
            )}
          </CommonDataTable>
        )}
        {!isLoading ? (
          <>
            <p className="border-t border-border px-4 pt-3 text-[12px] text-muted-foreground">
              {COPY.footnote}
            </p>
            <CommonPagination
              currentPage={page}
              pageSize={pageSize}
              totalRows={rows.length}
              onPageChange={setPage}
              onPageSizeChange={(n) => {
                setPageSize(n);
                setPage(1);
              }}
            />
          </>
        ) : null}
      </motion.div>

      <BlacklistDrawer open={addOpen} onClose={() => setAddOpen(false)} />
      <BlacklistDetailDrawer entry={open} onClose={() => setOpenId(null)} />
    </div>
  );
}
