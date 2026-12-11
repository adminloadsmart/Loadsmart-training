import * as React from 'react';

import {
  EMPTY_ANALYTICS,
  mapAnalytics,
} from '@/lib/loadsmart-ops/mapAnalytics';
import { useGetAnalyticsQuery } from '@/store/api/loadsmartOpsApi';
import type {
  AnalyticsData,
  AnalyticsPeriod,
} from '@/types/components/analytics';

export type UseAnalyticsResult = {
  data: AnalyticsData;
  isLoading: boolean;
  isError: boolean;
  error: unknown;
  refetch: () => void;
};

const startOfDay = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate());

/** [from, to) for the period: whole local days up to and including today. */
export function getAnalyticsRange(period: AnalyticsPeriod, now = new Date()) {
  const today = startOfDay(now);
  const to = new Date(today);
  to.setDate(to.getDate() + 1);
  const from = new Date(today);
  if (period === '7d') from.setDate(from.getDate() - 6);
  if (period === '30d') from.setDate(from.getDate() - 29);
  if (period === 'quarter') {
    from.setMonth(Math.floor(from.getMonth() / 3) * 3, 1);
  }
  return { from: from.toISOString(), to: to.toISOString() };
}

/** Analytics for the selected period, from `GET /loadsmart-ops/analytics`. */
export function useAnalytics(period: AnalyticsPeriod): UseAnalyticsResult {
  const range = React.useMemo(() => getAnalyticsRange(period), [period]);
  const query = useGetAnalyticsQuery(range);
  const data = React.useMemo(
    () => (query.data ? mapAnalytics(query.data) : EMPTY_ANALYTICS),
    [query.data]
  );

  return {
    data,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  };
}
