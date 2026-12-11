'use client';

import * as React from 'react';
import { motion } from 'framer-motion';
import { Download, SlidersHorizontal } from 'lucide-react';

import { CommonButton } from '@/components/admin/ui/CommonButton';
import {
  CommonDataTable,
  CommonEmptyState,
} from '@/components/admin/ui/CommonDataTable';
import {
  CommonSkeleton,
  CommonTableSkeleton,
} from '@/components/admin/ui/CommonSkeleton';
import { CommonFilterChips } from '@/components/admin/ui/CommonFilterChips';
import { CommonFilterPanel } from '@/components/admin/ui/CommonFilterPanel';
import { CommonPagination } from '@/components/admin/ui/CommonPagination';
import { CommonSearchInput } from '@/components/admin/ui/CommonSearchInput';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from '@/components/admin/ui/Sheet';
import { AllLoadsRow } from '@/components/all-loads/AllLoadsRow';
import { LoadDetailSheet } from '@/components/all-loads/LoadDetailSheet';
import {
  ALL_LOADS_COLUMN_WIDTHS,
  ALL_LOADS_PAGE,
  ALL_LOADS_PAGE_SIZE,
  ALL_LOADS_SORT_ACCESSORS,
  ALL_LOADS_TABLE_HEADERS,
  ALL_LOADS_VIEW_ALL,
  DEFAULT_ALL_LOADS_FILTERS,
} from '@/data/all-loads-content';
import { FILTER_PANEL_LABELS } from '@/data/common/admin-ui';
import { useAllLoads } from '@/hooks/useAllLoads';
import { usePagination } from '@/hooks/usePagination';
import { useTableSort } from '@/hooks/useTableSort';
import { ALL_LOADS_CSV_COLUMNS } from '@/lib/all-loads-filters';
import { getOrderedRevealMotion } from '@/lib/animations';
import { getApiErrorMessage } from '@/lib/api/getApiErrorMessage';
import { exportCsv } from '@/lib/export-csv';
import {
  buildFilterChips,
  countActiveFilters,
  removeFilterValue,
} from '@/lib/filters';
import type { CommonFilterValues } from '@/types/components/admin';
import type { AllLoadsRow as AllLoadsRowData } from '@/types/components/all-loads';

// Read-only view of every load for every team (spec L01). Filters follow the
// shipper app's My Drivers pattern: a side panel on desktop, the same panel in
// a drawer on mobile, and removable chips under the search bar.
export function AllLoadsScreen() {
  const [filters, setFilters] = React.useState<CommonFilterValues>(
    DEFAULT_ALL_LOADS_FILTERS
  );
  const [filtersCollapsed, setFiltersCollapsed] = React.useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = React.useState(false);
  const [search, setSearch] = React.useState('');
  const [selectedRow, setSelectedRow] = React.useState<AllLoadsRowData | null>(
    null
  );

  const { rows, sections, totalLoads, isLoading, isError, error } = useAllLoads(
    filters,
    search
  );
  const { rows: sortedRows, sort } = useTableSort(
    rows,
    ALL_LOADS_SORT_ACCESSORS
  );
  const {
    page,
    setPage,
    pageSize,
    setPageSize,
    totalItems,
    pageItems: pagedRows,
  } = usePagination(
    sortedRows,
    ALL_LOADS_PAGE_SIZE,
    `${JSON.stringify(filters)}-${search}`
  );

  // "All Loads" is the no-view state, so it isn't shown as a chip.
  const chips = buildFilterChips(sections, filters).filter(
    (chip) => chip.value !== ALL_LOADS_VIEW_ALL
  );
  const activeFilterCount = chips.length;

  const panelProps = {
    sections,
    values: filters,
    deferred: true,
  } as const;

  return (
    // Cancels <main>'s padding so the panel sits flush against the nav
    // sidebar at full height (as on My Drivers); the content column takes the
    // padding back and scrolls on its own.
    <div className="-m-4 flex min-h-0 flex-1 sm:-m-6">
      <CommonFilterPanel
        {...panelProps}
        onChange={setFilters}
        collapsed={filtersCollapsed}
        onCollapsedChange={setFiltersCollapsed}
        expandOnHover
        className="hidden self-stretch rounded-none border-y-0 border-l-0 shadow-none lg:flex"
      />

      <div className="flex min-w-0 flex-1 flex-col gap-[18px] overflow-y-auto p-4 sm:p-6">
        <motion.div
          {...getOrderedRevealMotion(0)}
          className="flex flex-col gap-3"
        >
          <div className="flex items-center gap-2">
            <CommonSearchInput
              value={search}
              onChange={setSearch}
              placeholder={ALL_LOADS_PAGE.searchPlaceholder}
              className="ml-0 h-11 min-w-0 flex-1 py-0 sm:max-w-[520px]"
            />
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(true)}
              aria-label={ALL_LOADS_PAGE.openFilters}
              className="relative flex size-11 shrink-0 items-center justify-center rounded-2xl border border-border bg-card text-foreground shadow-sm hover:bg-muted lg:hidden"
            >
              <SlidersHorizontal aria-hidden="true" className="size-4" />
              {countActiveFilters(filters) > 0 ? (
                <span className="absolute -right-1.5 -top-1.5 flex size-4 items-center justify-center rounded-full bg-primary text-[10px] font-semibold leading-none text-primary-foreground">
                  {activeFilterCount}
                </span>
              ) : null}
            </button>
            <CommonButton
              type="button"
              variant="outline"
              onClick={() =>
                exportCsv(
                  ALL_LOADS_PAGE.exportFilename,
                  ALL_LOADS_CSV_COLUMNS,
                  sortedRows
                )
              }
              disabled={sortedRows.length === 0}
              label={
                <>
                  <Download aria-hidden="true" className="size-4" />
                  <span className="hidden sm:inline">
                    {ALL_LOADS_PAGE.exportLabel}
                  </span>
                </>
              }
              aria-label={ALL_LOADS_PAGE.exportLabel}
              className="ml-auto h-11 rounded-2xl bg-card px-3.5 shadow-sm"
            />
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            {isLoading ? (
              <CommonSkeleton className="h-4 w-40" />
            ) : (
              <span className="text-[12.5px] font-semibold text-muted-foreground">
                {ALL_LOADS_PAGE.countLabel(totalItems, totalLoads)}
              </span>
            )}
            <CommonFilterChips
              chips={chips}
              onRemove={(fieldId, value) =>
                setFilters((current) =>
                  removeFilterValue(current, fieldId, value)
                )
              }
              onClearAll={() => setFilters({})}
            />
          </div>
        </motion.div>

        <motion.div
          {...getOrderedRevealMotion(1)}
          className="rounded-2xl border border-border bg-card shadow-sm"
        >
          <CommonDataTable
            headers={ALL_LOADS_TABLE_HEADERS}
            sort={sort}
            columnWidths={ALL_LOADS_COLUMN_WIDTHS}
            minWidth="min-w-[1310px]"
            className="rounded-none border-0 shadow-none"
          >
            {isLoading ? (
              <CommonTableSkeleton
                columns={ALL_LOADS_TABLE_HEADERS.length}
                label="Loading loads"
              />
            ) : isError ? (
              <CommonEmptyState
                colSpan={ALL_LOADS_TABLE_HEADERS.length}
                title="Could not load loads"
                description={getApiErrorMessage(error)}
              />
            ) : pagedRows.length ? (
              pagedRows.map((row) => (
                <AllLoadsRow key={row.id} row={row} onSelect={setSelectedRow} />
              ))
            ) : (
              <CommonEmptyState
                colSpan={ALL_LOADS_TABLE_HEADERS.length}
                title={ALL_LOADS_PAGE.emptyTitle}
                description={ALL_LOADS_PAGE.emptyDescription}
              />
            )}
          </CommonDataTable>
          <p className="border-t border-border px-4 pt-3 text-[12px] text-muted-foreground">
            {ALL_LOADS_PAGE.footnote}
          </p>
          <CommonPagination
            currentPage={page}
            pageSize={pageSize}
            totalRows={totalItems}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
          />
        </motion.div>
      </div>

      <Sheet open={mobileFiltersOpen} onOpenChange={setMobileFiltersOpen}>
        <SheetContent
          side="left"
          className="flex w-[300px] flex-col p-0 lg:hidden"
        >
          <div className="border-b border-border px-5 py-4">
            <SheetTitle>{FILTER_PANEL_LABELS.title}</SheetTitle>
            <SheetDescription className="sr-only">
              {ALL_LOADS_PAGE.openFilters}
            </SheetDescription>
          </div>
          <CommonFilterPanel
            {...panelProps}
            onChange={(next) => {
              setFilters(next);
              setMobileFiltersOpen(false);
            }}
            collapsed={false}
            onCollapsedChange={() => {}}
            hideHeader
            className="static min-h-0 w-full flex-1 rounded-none border-0 shadow-none"
          />
        </SheetContent>
      </Sheet>

      <LoadDetailSheet row={selectedRow} onClose={() => setSelectedRow(null)} />
    </div>
  );
}
