import * as React from 'react';

import { mapTrackingItem } from '@/lib/loadsmart-ops/mapTracking';
import { useGetStaffQuery } from '@/store/api/organisationsApi';
import { useGetTrackingInboxQuery } from '@/store/api/loadsmartOpsApi';
import { useAppSelector } from '@/store/hooks';
import type { TrackingLoad } from '@/types/components/tracking';
import type {
  TrackingDeskView,
  TrackingInboxResponse,
} from '@/types/loadsmart-ops';

export type UseTrackingLoadsResult = {
  /** Rows for the view and stage that match the search, before pagination. */
  rows: TrackingLoad[];
  /** The server's counts: per view, and My loads per stage. */
  counts: TrackingInboxResponse['counts'];
  isLoading: boolean;
  /** True during any request, including a manual refresh (isLoading is first load only). */
  isFetching: boolean;
  /** True while a new view or stage is loading: the rows still shown belong to the old one. */
  isSwitching: boolean;
  isError: boolean;
  error: unknown;
  /** Re-requests the inbox and staff list; resolves once the inbox is back. */
  refetch: () => Promise<void>;
};

/** The API's page-size ceiling; search and paging run client-side over it. */
const FETCH_LIMIT = 200;

const EMPTY_COUNTS: TrackingInboxResponse['counts'] = {
  new: 0,
  mine: 0,
  alerts: 0,
  stages: {},
};

const matchesQuery = (row: TrackingLoad, query: string) =>
  [
    row.loadNo,
    row.code,
    row.vehicleNo,
    row.vehicleSpec,
    row.broker,
    row.shipper,
    row.from,
    row.to,
  ]
    .join(' ')
    .toLowerCase()
    .includes(query);

const myLoadsOrder = (a: TrackingLoad, b: TrackingLoad) =>
  Number(b.openAlerts > 0) - Number(a.openAlerts > 0) ||
  a.stageIndex - b.stageIndex ||
  (a.reportingAt ?? '').localeCompare(b.reportingAt ?? '');

/** Tracked loads from `GET /loadsmart-ops/tracking/inbox`, filtered by view and stage on the
 *  server. */
export function useTrackingLoads(
  view: TrackingDeskView,
  stage: string | null,
  search: string,
  /** Super Admin: one Tracking member's loads. */
  ownerId?: string
): UseTrackingLoadsResult {
  const userId = useAppSelector((state) => state.auth.user?.id);
  const query = useGetTrackingInboxQuery({
    view,
    ...(view === 'mine' && stage ? { stage } : {}),
    ...(ownerId ? { ownerId } : {}),
    limit: FETCH_LIMIT,
  });

  // Desk owners are shown by initials; the staff list is only readable by some
  // roles, and without it the owner shows as a plain dot.
  const staff = useGetStaffQuery({ limit: 100 });
  const ownerNames = React.useMemo(
    () =>
      new Map(
        (staff.data?.items ?? []).map((user) => [user.id, user.fullName])
      ),
    [staff.data]
  );

  const rows = React.useMemo(() => {
    const text = search.trim().toLowerCase();
    const found = (query.data?.items ?? [])
      .map((item) => mapTrackingItem(item, userId, ownerNames))
      .filter((row) => !text || matchesQuery(row, text));
    // My loads: loads with open alerts first, then by stage, then the earliest reporting time.
    return view === 'mine' ? [...found].sort(myLoadsOrder) : found;
  }, [query.data, userId, ownerNames, search, view]);

  const { refetch: refetchInbox } = query;
  const { refetch: refetchStaff } = staff;
  const refetch = React.useCallback(async () => {
    void refetchStaff();
    await refetchInbox().unwrap();
  }, [refetchInbox, refetchStaff]);

  return {
    rows,
    counts: query.data?.counts ?? EMPTY_COUNTS,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isSwitching: query.isFetching && query.currentData === undefined,
    isError: query.isError,
    error: query.error,
    refetch,
  };
}
