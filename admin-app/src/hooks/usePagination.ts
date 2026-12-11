import * as React from 'react';

export type UsePaginationResult<T> = {
  page: number;
  setPage: (page: number) => void;
  pageSize: number;
  setPageSize: (pageSize: number) => void;
  totalPages: number;
  totalItems: number;
  pageItems: T[];
};

// Client-side pagination over an already-loaded array. Pass a `resetKey`
// (e.g. a search query or active tab) that changes whenever the underlying
// list is refiltered, so the page snaps back to 1 instead of showing a
// blank page.
export function usePagination<T>(
  items: T[],
  initialPageSize: number,
  resetKey?: unknown
): UsePaginationResult<T> {
  const [page, setPage] = React.useState(1);
  const [pageSize, setPageSizeState] = React.useState(initialPageSize);
  const [prevResetKey, setPrevResetKey] = React.useState(resetKey);

  if (prevResetKey !== resetKey) {
    setPrevResetKey(resetKey);
    if (page !== 1) setPage(1);
  }

  const setPageSize = React.useCallback((nextPageSize: number) => {
    setPageSizeState(nextPageSize);
    setPage(1);
  }, []);

  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * pageSize;
  const pageItems = items.slice(start, start + pageSize);

  return {
    page: safePage,
    setPage,
    pageSize,
    setPageSize,
    totalPages,
    totalItems,
    pageItems,
  };
}
