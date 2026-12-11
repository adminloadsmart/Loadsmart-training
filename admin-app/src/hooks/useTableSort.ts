import * as React from 'react';

import type { CommonTableSort, SortDirection } from '@/types/components/admin';

type SortValue = string | number;

export type UseTableSortResult<T> = {
  rows: T[];
  sort: CommonTableSort;
};

type SortState = { header: string; direction: SortDirection } | null;

const compareValues = (first: SortValue, second: SortValue) =>
  typeof first === 'number' && typeof second === 'number'
    ? first - second
    : String(first).localeCompare(String(second), undefined, {
        numeric: true,
        sensitivity: 'base',
      });

/**
 * Client-side sorting for table rows. `accessors` maps each sortable header
 * to the value to compare; headers without an accessor are not sortable.
 * Clicking a header sorts ascending, then descending, then clears the sort.
 */
export function useTableSort<T>(
  items: T[],
  accessors: Readonly<Record<string, (row: T) => SortValue>>
): UseTableSortResult<T> {
  const [state, setState] = React.useState<SortState>(null);

  const rows = React.useMemo(() => {
    const accessor = state ? accessors[state.header] : undefined;
    if (!state || !accessor) return items;
    const factor = state.direction === 'asc' ? 1 : -1;
    return [...items].sort(
      (first, second) =>
        factor * compareValues(accessor(first), accessor(second))
    );
  }, [items, accessors, state]);

  const onSort = React.useCallback((header: string) => {
    setState((current) => {
      if (current?.header !== header) return { header, direction: 'asc' };
      return current.direction === 'asc' ? { header, direction: 'desc' } : null;
    });
  }, []);

  const sortableHeaders = React.useMemo(
    () => Object.keys(accessors),
    [accessors]
  );

  return {
    rows,
    sort: {
      activeHeader: state?.header ?? null,
      direction: state?.direction ?? 'asc',
      sortableHeaders,
      onSort,
    },
  };
}
