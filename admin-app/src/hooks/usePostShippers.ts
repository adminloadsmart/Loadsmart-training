import * as React from 'react';

import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useNow } from '@/hooks/useNow';
import { useGetPostingShippersQuery } from '@/store/api/loadsmartOpsApi';
import type { PostShipper } from '@/types/components/post-as-shipper';
import type { PostingShipperRow } from '@/types/loadsmart-ops';

const DAY_MS = 24 * 60 * 60 * 1000;

function lastLoadText(iso: string | null, now: number): string {
  if (!iso) return 'no loads yet';
  const days = Math.floor((now - new Date(iso).getTime()) / DAY_MS);
  if (days <= 0) return 'last load today';
  return `last load ${days === 1 ? '1 day' : `${days} days`} ago`;
}

function toPostShipper(row: PostingShipperRow, now: number): PostShipper {
  return {
    id: row.id,
    name: row.name,
    detail: [row.city, lastLoadText(row.lastLoadAt, now)]
      .filter(Boolean)
      .join(' · '),
    status: row.status === 'active' ? 'approved' : 'awaiting',
  };
}

/** Shippers a load can be posted for, searched by name or city. */
export function usePostShippers(search: string) {
  const query = useDebouncedValue(search.trim(), 250);
  const { data, isLoading, isError, isFetching } = useGetPostingShippersQuery({
    ...(query ? { search: query } : {}),
  });
  const now = useNow().getTime();
  const shippers = React.useMemo(
    () => (data ?? []).map((row) => toPostShipper(row, now)),
    [data, now]
  );
  return { shippers, isLoading, isError, isFetching };
}
