'use client';

import * as React from 'react';
import { motion } from 'framer-motion';

import { CommonDataTable } from '@/components/admin/ui/CommonDataTable';
import { CommonFilterBar } from '@/components/admin/ui/CommonFilterBar';
import { CommonPagination } from '@/components/admin/ui/CommonPagination';
import { CommonSearchInput } from '@/components/admin/ui/CommonSearchInput';
import { CommonTabs } from '@/components/admin/ui/CommonTabs';
import { LoadBoardRow } from '@/components/load-console/LoadBoardRow';
import {
  getNextStage,
  findLoadForLeg,
  getMarketLegs,
} from '@/data/load-console-data';
import {
  LOAD_BOARD_PAGE_SIZE,
  LOAD_BOARD_STAT_TILES,
  LOAD_BOARD_TABLE_HEADERS,
  LOAD_BOARD_TABS,
} from '@/data/load-console-ui';
import { usePagination } from '@/hooks/usePagination';
import type { LoadBoardProps } from '@/types/components/load-console';
import { getOrderedRevealMotion } from '@/lib/animations';

export function LoadBoard({
  loads,
  activeBoardTab,
  boardSearchQuery,
  onTabChange,
  onSearch,
  onRowClick,
  onPublish,
  onViewBids,
  onSendQuote,
  onOpenLegLifecycle,
}: LoadBoardProps) {
  const marketLegs = getMarketLegs(loads);
  const legsByTab = {
    all: marketLegs,
    topub: marketLegs.filter((leg) => !leg.offer),
    source: marketLegs.filter((leg) => leg.offer && !leg.carrier),
    quoted: marketLegs.filter(
      (leg) => leg.quote && leg.quote.status === 'pending'
    ),
    won: marketLegs.filter(
      (leg) => leg.quote && leg.quote.status === 'accepted'
    ),
    lost: marketLegs.filter(
      (leg) => leg.quote && leg.quote.status === 'rejected'
    ),
  };
  const openBids = marketLegs.reduce(
    (n, leg) => n + leg.bids.filter((bid) => bid.status === 'open').length,
    0
  );

  let rows = legsByTab[activeBoardTab] ?? marketLegs;
  if (boardSearchQuery.trim()) {
    const q = boardSearchQuery.toLowerCase();
    rows = rows.filter((leg) => {
      const load = findLoadForLeg(loads, leg);
      if (!load) return false;
      return (
        leg.id +
        load.shipper.name +
        load.from.city +
        load.to.city +
        load.cargo.commodity
      )
        .toLowerCase()
        .includes(q);
    });
  }

  const {
    page,
    setPage,
    pageSize,
    setPageSize,
    totalItems,
    pageItems: pagedRows,
  } = usePagination(
    rows,
    LOAD_BOARD_PAGE_SIZE,
    `${activeBoardTab}-${boardSearchQuery}`
  );

  return (
    <div className="flex flex-col gap-[18px]">
      {/* Stat cards */}
      <motion.div
        key={`load-console-stats-${activeBoardTab}`}
        className="grid grid-cols-1 gap-[18px] sm:grid-cols-3"
        {...getOrderedRevealMotion(1)}
      >
        {LOAD_BOARD_STAT_TILES.map(({ id, label, color }) => {
          const value =
            id === 'topub'
              ? legsByTab.topub.length
              : id === 'openBids'
                ? openBids
                : legsByTab.quoted.length;
          return (
            <div
              key={id}
              className="rounded-2xl border border-border bg-card px-5 py-[18px] shadow-sm"
            >
              <div
                className={`font-poppins text-[26px] font-bold leading-[1.1] tracking-[-0.03em] ${color}`}
              >
                {value}
              </div>
              <div className="mt-1 text-[12.5px] text-muted-foreground">
                {label}
              </div>
            </div>
          );
        })}
      </motion.div>

      {/* Filter bar */}
      <CommonFilterBar
        motionKey={`load-console-filters-${activeBoardTab}`}
        revealOrder={2}
      >
        <CommonTabs
          items={LOAD_BOARD_TABS.map(({ key, label }) => ({
            id: key,
            label,
            count: legsByTab[key].length,
          }))}
          activeId={activeBoardTab}
          onSelect={onTabChange}
        />
        <CommonSearchInput
          value={boardSearchQuery}
          onChange={onSearch}
          placeholder="Search Load, Shipper or City"
          className="ml-auto"
        />
      </CommonFilterBar>

      {/* Table */}
      {rows.length ? (
        <motion.div
          key={`load-console-table-${activeBoardTab}-${boardSearchQuery}`}
          className="rounded-2xl border border-border bg-card shadow-sm"
          {...getOrderedRevealMotion(4)}
        >
          <CommonDataTable
            headers={LOAD_BOARD_TABLE_HEADERS}
            className="rounded-none border-0 shadow-none"
          >
            {pagedRows.map((leg) => {
              const load = findLoadForLeg(loads, leg);
              if (!load) return null;
              const nextStage = getNextStage(leg);
              let actionLabel: React.ReactNode = 'View';
              let actionVariant: 'cta' | 'pri' | 'line' = 'line';
              let actionFn = () => onRowClick(leg.id);

              if (!leg.offer) {
                actionLabel = 'Price & Publish';
                actionVariant = 'cta';
                actionFn = () => onPublish(leg.id);
              } else if (!leg.carrier) {
                actionLabel = 'View Bids';
                actionVariant = 'pri';
                actionFn = () => onViewBids(leg.id);
              } else if (!leg.quote || leg.quote.status === 'rejected') {
                actionLabel = 'Send Quote';
                actionVariant = 'cta';
                actionFn = () => onSendQuote(leg.id);
              } else if (nextStage) {
                actionLabel = <>{nextStage.label} →</>;
                actionVariant = 'pri';
                actionFn = () => onOpenLegLifecycle(leg.id);
              }

              return (
                <LoadBoardRow
                  key={leg.id}
                  leg={leg}
                  load={load}
                  onRowClick={() => onRowClick(leg.id)}
                  onActionClick={(e) => {
                    e.stopPropagation();
                    actionFn();
                  }}
                  actionLabel={actionLabel}
                  actionVariant={actionVariant}
                />
              );
            })}
          </CommonDataTable>
          <CommonPagination
            currentPage={page}
            pageSize={pageSize}
            totalRows={totalItems}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
          />
        </motion.div>
      ) : (
        <motion.div
          key={`load-console-empty-${activeBoardTab}-${boardSearchQuery}`}
          className="rounded-xl border border-border bg-card p-10 text-center"
          {...getOrderedRevealMotion(4)}
        >
          <b className="block text-sm font-semibold text-foreground">
            Nothing in this View
          </b>
          <span className="text-[12px] text-muted-foreground">
            Legs Appear Here When a Shipper&apos;s Dispatch Sends Them Out.
          </span>
        </motion.div>
      )}
    </div>
  );
}
