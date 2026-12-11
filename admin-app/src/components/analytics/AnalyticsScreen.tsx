'use client';

import * as React from 'react';
import { motion } from 'framer-motion';

import { CommonDataTable } from '@/components/admin/ui/CommonDataTable';
import { CommonKpiTile } from '@/components/admin/ui/CommonKpiTile';
import { CommonTabs } from '@/components/admin/ui/CommonTabs';
import { AnalyticsPanel } from '@/components/analytics/AnalyticsPanel';
import { LoadFunnel } from '@/components/analytics/LoadFunnel';
import { LoadsPostedChart } from '@/components/analytics/LoadsPostedChart';
import { ReceivablesAging } from '@/components/analytics/ReceivablesAging';
import {
  ANALYTICS_COPY,
  ANALYTICS_PERIOD_TABS,
  DEFAULT_ANALYTICS_PERIOD,
  LANE_SORT_ACCESSORS,
  LANE_TABLE_HEADERS,
  SHIPPER_SORT_ACCESSORS,
  SHIPPER_TABLE_HEADERS,
  STAGE_SORT_ACCESSORS,
  STAGE_TABLE_HEADERS,
} from '@/data/analytics-content';
import { useAnalytics } from '@/hooks/useAnalytics';
import { useTableSort } from '@/hooks/useTableSort';
import { getOrderedRevealMotion } from '@/lib/animations';
import { getApiErrorMessage } from '@/lib/api/getApiErrorMessage';
import { cn } from '@/lib/utils';
import type { AnalyticsPeriod } from '@/types/components/analytics';

// Tables sit inside a panel, so drop the table's own card chrome.
const EMBEDDED_TABLE_CLASSES = 'rounded-none border-0 shadow-none';
const CELL_CLASSES = 'px-4 py-3 text-[13px] text-foreground';
const NUMERIC_CELL_CLASSES = cn(CELL_CLASSES, 'tabular-nums');

export function AnalyticsScreen() {
  const [period, setPeriod] = React.useState<AnalyticsPeriod>(
    DEFAULT_ANALYTICS_PERIOD
  );
  const { data, isLoading, isError, error, refetch } = useAnalytics(period);
  const {
    kpis,
    dailyLoads,
    funnel,
    stageMedians,
    laneMargins,
    receivables,
    topShippers,
    marginFootnote,
  } = data;
  const stageTable = useTableSort(stageMedians, STAGE_SORT_ACCESSORS);
  const laneTable = useTableSort(laneMargins, LANE_SORT_ACCESSORS);
  const shipperTable = useTableSort(topShippers, SHIPPER_SORT_ACCESSORS);

  return (
    <div className="flex flex-col gap-4">
      <motion.div {...getOrderedRevealMotion(0)}>
        <CommonTabs
          items={ANALYTICS_PERIOD_TABS}
          activeId={period}
          onSelect={setPeriod}
          className="w-fit"
        />
      </motion.div>

      {isError ? (
        <div className="flex items-center justify-between gap-4 rounded-lg border border-error/30 bg-error/5 px-4 py-3 text-[13px] text-error">
          <span>{getApiErrorMessage(error)}</span>
          <button
            type="button"
            onClick={refetch}
            className="font-semibold underline"
          >
            Retry
          </button>
        </div>
      ) : null}
      {isLoading ? (
        <p className="text-[13px] text-muted-foreground">Loading analytics…</p>
      ) : null}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
        {kpis.map((kpi, index) => (
          <CommonKpiTile
            key={kpi.id}
            label={kpi.label}
            value={kpi.value}
            trend={kpi.detail}
            accentClassName="hidden"
            reveal
            revealOrder={index + 1}
          />
        ))}
      </div>

      <motion.div {...getOrderedRevealMotion(7)}>
        <AnalyticsPanel
          title={ANALYTICS_COPY.loadsPerDay.title}
          subtitle={ANALYTICS_COPY.loadsPerDay.note}
        >
          <LoadsPostedChart data={dailyLoads} />
        </AnalyticsPanel>
      </motion.div>

      <motion.div
        {...getOrderedRevealMotion(8)}
        className="grid gap-4 lg:grid-cols-2"
      >
        <AnalyticsPanel
          title={ANALYTICS_COPY.funnel.title}
          subtitle={ANALYTICS_COPY.funnel.note}
        >
          <LoadFunnel stages={funnel} />
        </AnalyticsPanel>

        <AnalyticsPanel title={ANALYTICS_COPY.stages.title}>
          <CommonDataTable
            headers={STAGE_TABLE_HEADERS}
            sort={stageTable.sort}
            className={EMBEDDED_TABLE_CLASSES}
          >
            {stageTable.rows.map((row) => (
              <tr key={row.id} className="border-t border-border">
                <td className={CELL_CLASSES}>{row.stage}</td>
                <td className={cn(CELL_CLASSES, 'text-muted-foreground')}>
                  {row.team}
                </td>
                <td
                  className={cn(
                    NUMERIC_CELL_CLASSES,
                    'font-semibold',
                    row.breached && 'text-error'
                  )}
                >
                  {row.median}
                </td>
              </tr>
            ))}
          </CommonDataTable>
        </AnalyticsPanel>
      </motion.div>

      <motion.div
        {...getOrderedRevealMotion(9)}
        className="grid gap-4 lg:grid-cols-2"
      >
        <AnalyticsPanel
          title={ANALYTICS_COPY.lanes.title}
          subtitle={ANALYTICS_COPY.lanes.note}
        >
          <CommonDataTable
            headers={LANE_TABLE_HEADERS}
            sort={laneTable.sort}
            className={EMBEDDED_TABLE_CLASSES}
          >
            {laneTable.rows.map((row) => (
              <tr key={row.id} className="border-t border-border">
                <td className={CELL_CLASSES}>{row.lane}</td>
                <td className={NUMERIC_CELL_CLASSES}>{row.loads}</td>
                <td className={NUMERIC_CELL_CLASSES}>{row.avgShipperPrice}</td>
                <td className={cn(NUMERIC_CELL_CLASSES, 'font-semibold')}>
                  {row.margin}
                </td>
              </tr>
            ))}
          </CommonDataTable>
          {marginFootnote ? (
            <p className="px-6 pb-5 pt-3 text-[11.5px] text-primary">
              {marginFootnote}
            </p>
          ) : null}
        </AnalyticsPanel>

        <AnalyticsPanel
          title={ANALYTICS_COPY.money.title}
          subtitle={receivables.asOf}
        >
          <div className="flex flex-1 flex-col gap-6 px-6 pb-6">
            <div className="flex flex-col gap-3">
              <div className="flex items-baseline justify-between">
                <span className="text-[13px] font-medium text-foreground">
                  {ANALYTICS_COPY.money.receivablesLabel}
                </span>
                <span className="font-poppins text-[15px] font-bold tabular-nums">
                  {receivables.total}
                </span>
              </div>
              <ReceivablesAging buckets={receivables.buckets} />
            </div>
            <dl className="mt-auto grid grid-cols-2 gap-4 border-t border-border pt-5">
              {receivables.stats.map((stat) => (
                <div key={stat.id}>
                  <dt className="text-[11.5px] text-muted-foreground">
                    {stat.label}
                  </dt>
                  <dd className="mt-1 font-poppins text-[24px] font-bold tabular-nums text-foreground">
                    {stat.value}
                  </dd>
                  <dd className="text-[11.5px] text-muted-foreground">
                    {stat.detail}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </AnalyticsPanel>
      </motion.div>

      <motion.div {...getOrderedRevealMotion(10)}>
        <AnalyticsPanel
          title={ANALYTICS_COPY.shippers.title}
          subtitle={ANALYTICS_COPY.shippers.note}
        >
          <div className="px-6 pb-6">
            <CommonDataTable
              headers={SHIPPER_TABLE_HEADERS}
              sort={shipperTable.sort}
            >
              {shipperTable.rows.map((row) => (
                <tr key={row.id} className="border-t border-border">
                  <td className={cn(CELL_CLASSES, 'font-semibold')}>
                    {row.shipper}
                  </td>
                  <td className={NUMERIC_CELL_CLASSES}>{row.loads}</td>
                  <td className={NUMERIC_CELL_CLASSES}>{row.placed}</td>
                  <td className={NUMERIC_CELL_CLASSES}>{row.billed}</td>
                  <td className={NUMERIC_CELL_CLASSES}>{row.margin}</td>
                  <td className={NUMERIC_CELL_CLASSES}>{row.daysToPay}</td>
                </tr>
              ))}
            </CommonDataTable>
          </div>
        </AnalyticsPanel>
      </motion.div>
    </div>
  );
}
