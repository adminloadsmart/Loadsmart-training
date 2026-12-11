'use client';

import * as React from 'react';

import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import {
  useGetPostingCommoditiesQuery,
  useGetPostingCustomersQuery,
  useGetPostingLoadingPointsQuery,
  useGetPostingUnloadingPointsQuery,
} from '@/store/api/loadsmartOpsApi';
import type {
  PostCustomer,
  PostPlace,
} from '@/types/components/post-load-form';
import type {
  PostingCommodityRow,
  PostingPlaceRow,
} from '@/types/loadsmart-ops';

/** The shipper whose account the form is filled in. */
export const PostShipperContext = React.createContext<string | null>(null);

export const PostShipperProvider = PostShipperContext.Provider;

const toPlace =
  (source: PostPlace['source']) =>
  (row: PostingPlaceRow): PostPlace => ({
    id: row.id,
    label: row.label,
    city: row.city,
    source,
  });

type LookupArgs = {
  /** What is typed in the customer box; empty → the shipper's recent customers. */
  customerSearch?: string;
  /** With a customer picked, the drop list is that customer's unloading points. */
  customerId?: string | null;
};

/**
 * The post-load form's pickers, read inside the chosen shipper's account:
 * customers, loading points, the drop list and the commodity master. Call
 * with only the arguments a section needs.
 */
export function usePostLoadLookups({
  customerSearch = '',
  customerId = null,
}: LookupArgs = {}) {
  const tenantId = React.useContext(PostShipperContext);
  const search = useDebouncedValue(customerSearch, 250);
  const skip = tenantId === null;

  const customersQuery = useGetPostingCustomersQuery(
    { tenantId: tenantId ?? '', search: search || undefined },
    { skip }
  );
  const loadingQuery = useGetPostingLoadingPointsQuery(tenantId ?? '', {
    skip,
  });
  const unloadingQuery = useGetPostingUnloadingPointsQuery(
    { tenantId: tenantId ?? '', customerId: customerId ?? '' },
    { skip: skip || !customerId }
  );
  const commoditiesQuery = useGetPostingCommoditiesQuery(tenantId ?? '', {
    skip,
  });

  return React.useMemo(() => {
    const loadingPoints = (loadingQuery.data ?? []).map(
      toPlace('loading_point')
    );
    const deliveryPoints = customerId
      ? (unloadingQuery.data ?? []).map(toPlace('delivery_point'))
      : loadingPoints;
    const customers: PostCustomer[] = (customersQuery.data ?? []).map(
      ({ id, name, code }) => ({ id, name, code })
    );
    const commodities: PostingCommodityRow[] = commoditiesQuery.data ?? [];
    return {
      customers,
      loadingPoints,
      deliveryPoints,
      commodities,
      isLoading:
        loadingQuery.isLoading ||
        commoditiesQuery.isLoading ||
        unloadingQuery.isLoading,
      isError: loadingQuery.isError || commoditiesQuery.isError,
    };
  }, [
    customerId,
    customersQuery.data,
    loadingQuery.data,
    loadingQuery.isLoading,
    loadingQuery.isError,
    unloadingQuery.data,
    unloadingQuery.isLoading,
    commoditiesQuery.data,
    commoditiesQuery.isLoading,
    commoditiesQuery.isError,
  ]);
}
