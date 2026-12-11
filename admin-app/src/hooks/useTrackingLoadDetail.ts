import * as React from 'react';

import {
  mapTrackingDetail,
  trackingLoadFromPanel,
} from '@/lib/loadsmart-ops/mapTrackingDetail';
import {
  useGetAllLoadQuery,
  useGetLoadCallsQuery,
  useGetLoadClosedTrackingAlertsQuery,
  useGetLoadPartnerPaymentsQuery,
} from '@/store/api/loadsmartOpsApi';
import { useAppSelector } from '@/store/hooks';
import type { TrackingLoadDetail } from '@/types/components/tracking';

export type UseTrackingLoadDetailResult = {
  detail: TrackingLoadDetail | null;
  isLoading: boolean;
  /** The activity is still waiting on the load's closed alerts. */
  activityLoading: boolean;
  isError: boolean;
  error: unknown;
  /** Fetches the load again — the latest position, its address and the ETA. */
  refresh: () => void;
  isRefreshing: boolean;
};

/** One load's tracking detail, from the load panel, its call log and its carrier payments. */
export function useTrackingLoadDetail(
  loadId: string,
  options: { skip?: boolean } = {}
): UseTrackingLoadDetailResult {
  const { skip = false } = options;
  const userId = useAppSelector((state) => state.auth.user?.id);
  const panel = useGetAllLoadQuery(loadId, { skip });
  const calls = useGetLoadCallsQuery(loadId, { skip });
  const payments = useGetLoadPartnerPaymentsQuery(loadId, { skip });
  const closedAlerts = useGetLoadClosedTrackingAlertsQuery(loadId, { skip });

  const detail = React.useMemo(
    () =>
      !skip && panel.data
        ? mapTrackingDetail(
            trackingLoadFromPanel(panel.data, userId),
            panel.data,
            calls.data ?? [],
            payments.data ?? [],
            closedAlerts.data ?? []
          )
        : null,
    [skip, panel.data, calls.data, payments.data, closedAlerts.data, userId]
  );

  return {
    detail,
    isLoading: panel.isLoading,
    activityLoading: closedAlerts.isLoading,
    isError: panel.isError,
    error: panel.error,
    refresh: () => {
      void panel.refetch();
      void calls.refetch();
    },
    isRefreshing: panel.isFetching || calls.isFetching,
  };
}
