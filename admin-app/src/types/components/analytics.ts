import type * as React from 'react';

export type AnalyticsPeriod = 'today' | '7d' | '30d' | 'quarter';

export type AnalyticsKpi = {
  id: string;
  label: string;
  value: string;
  detail: string;
};

export type DailyLoads = {
  /** ISO date (YYYY-MM-DD). */
  date: string;
  loads: number;
};

export type FunnelStage = {
  id: string;
  label: string;
  count: number;
};

export type StageMedian = {
  id: string;
  stage: string;
  team: string;
  median: string;
  target: string;
  /** True when the median is slower than the target. */
  /** Numeric values used for sorting. */
  medianMinutes: number;
  targetMinutes: number;
  breached: boolean;
};

export type LaneMargin = {
  id: string;
  lane: string;
  loads: number;
  avgShipperPrice: string;
  margin: string;
  /** Numeric values used for sorting. */
  avgShipperPriceValue: number;
  marginPercent: number;
};

export type ReceivableBucket = {
  id: string;
  label: string;
  /** Share of total receivables, 0-100. */
  percent: number;
  /** Tailwind background class for the bar segment and legend dot. */
  colorClassName: string;
};

export type TopShipper = {
  id: string;
  shipper: string;
  sales: string;
  loads: number;
  placed: string;
  billed: string;
  margin: string;
  daysToPay: number;
  /** Numeric values used for sorting. */
  placedPercent: number;
  billedValue: number;
  marginPercent: number;
};

export type AnalyticsStat = {
  id: string;
  label: string;
  value: string;
  detail: string;
};

export type AnalyticsData = {
  kpis: AnalyticsKpi[];
  dailyLoads: DailyLoads[];
  funnel: FunnelStage[];
  stageMedians: StageMedian[];
  laneMargins: LaneMargin[];
  marginFootnote: string;
  receivables: {
    total: string;
    asOf: string;
    buckets: ReceivableBucket[];
    stats: AnalyticsStat[];
  };
  topShippers: TopShipper[];
};

export type AnalyticsPanelProps = {
  /** Omit for a panel with no heading. */
  title?: string;
  subtitle?: string;
  children: React.ReactNode;
  className?: string;
};

export type LoadsPostedChartProps = {
  data: DailyLoads[];
};

export type LoadFunnelProps = {
  stages: FunnelStage[];
};

export type ReceivablesAgingProps = {
  buckets: ReceivableBucket[];
};
