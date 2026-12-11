import * as React from 'react';

import {
  buildPlacementMetrics,
  mapPlacementBoardRow,
} from '@/lib/loadsmart-ops/mapPlacement';
import { useGetPlacementBoardQuery } from '@/store/api/loadsmartOpsApi';
import type {
  PlacementMetric,
  PlacementQueueRow,
  PlacementScope,
} from '@/types/components/placement';
import type { PlacementTab } from '@/types/loadsmart-ops';

export type UsePlacementLoadsResult = {
  /** Rows for the active scope that match the search, before pagination. */
  rows: PlacementQueueRow[];
  /** Loads per scope tab, for the current search. */
  scopeCounts: Record<PlacementScope, number>;
  metrics: PlacementMetric[];
  isLoading: boolean;
  isError: boolean;
  error: unknown;
  refetch: () => void;
};

/** The board's page-size ceiling; paging itself runs client-side over it (same pattern as
 *  `useTrackingLoads`). */
const FETCH_LIMIT = 200;

const EMPTY_COUNTS: Record<PlacementTab, number> = {
  all: 0,
  without_bids: 0,
  with_bids: 0,
  placed: 0,
  mine: 0,
  pickup_today: 0,
  memo_sent: 0,
  memo_confirmed: 0,
};

const EMPTY_TILES = {
  loadsWorked: 0,
  placed: 0,
  notPlaced: 0,
  memoConfirmed: 0,
};

/** Placement work-queue rows + counters, from `GET /placement/loads`. The tab and the search
 *  both run server-side — a short (<2 char) search is dropped rather than sent, since the
 *  backend rejects it. */
export function usePlacementLoads(
  scope: PlacementScope,
  search: string
): UsePlacementLoadsResult {
  const trimmed = search.trim();
  const q = trimmed.length >= 2 ? trimmed : undefined;

  const query = useGetPlacementBoardQuery({
    tab: scope,
    q,
    limit: FETCH_LIMIT,
  });

  const rows = React.useMemo(
    () => (query.data?.items ?? []).map(mapPlacementBoardRow),
    [query.data]
  );

  const metrics = React.useMemo(
    () => buildPlacementMetrics(query.data?.tiles ?? EMPTY_TILES),
    [query.data]
  );

  return {
    rows,
    scopeCounts: query.data?.counts ?? EMPTY_COUNTS,
    metrics,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  };
}
