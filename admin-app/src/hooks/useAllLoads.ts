import * as React from 'react';

import {
  buildAllLoadsFilterSections,
  matchesAllLoadsFilters,
  matchesAllLoadsQuery,
} from '@/lib/all-loads-filters';
import { mapAllLoads } from '@/lib/loadsmart-ops/mapAllLoads';
import { useGetAllLoadsQuery } from '@/store/api/loadsmartOpsApi';
import type {
  CommonFilterSection,
  CommonFilterValues,
} from '@/types/components/admin';
import type { AllLoadsRow } from '@/types/components/all-loads';

export type UseAllLoadsResult = {
  /** Rows matching the filters and search, before sorting and pagination. */
  rows: AllLoadsRow[];
  /** Filter panel sections, counted over every fetched load. */
  sections: CommonFilterSection[];
  totalLoads: number;
  isLoading: boolean;
  isError: boolean;
  error: unknown;
  refetch: () => void;
};

/** The API's page-size ceiling; filtering and paging run client-side over it. */
const FETCH_LIMIT = 200;
const SEARCH_MIN_LENGTH = 2;
const SEARCH_DEBOUNCE_MS = 300;

const EMPTY_ROWS: AllLoadsRow[] = [];

/** Loads for the applied filters and search, from `GET /loadsmart-ops/all-loads`. */
export function useAllLoads(
  filters: CommonFilterValues,
  search: string
): UseAllLoadsResult {
  const [debounced, setDebounced] = React.useState(search.trim());
  React.useEffect(() => {
    const timer = setTimeout(
      () => setDebounced(search.trim()),
      SEARCH_DEBOUNCE_MS
    );
    return () => clearTimeout(timer);
  }, [search]);

  // The server search needs 2+ characters and covers load, shipper and truck;
  // the client search below also covers carrier and driver of the fetched page.
  const q = debounced.length >= SEARCH_MIN_LENGTH ? debounced : undefined;
  const query = useGetAllLoadsQuery({ limit: FETCH_LIMIT, q });

  const fetched = React.useMemo(
    () => (query.data ? mapAllLoads(query.data.items) : EMPTY_ROWS),
    [query.data]
  );

  const sections = React.useMemo(
    () => buildAllLoadsFilterSections(fetched),
    [fetched]
  );

  const rows = React.useMemo(() => {
    const text = search.trim().toLowerCase();
    return fetched.filter(
      (row) =>
        matchesAllLoadsFilters(row, filters) &&
        (!text || matchesAllLoadsQuery(row, text))
    );
  }, [fetched, filters, search]);

  return {
    rows,
    sections,
    totalLoads: query.data?.total ?? fetched.length,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  };
}
