import type { ReactNode } from 'react';

import {
  CommonDataTable,
  CommonEmptyState,
} from '@/components/admin/ui/CommonDataTable';
import { CommonTableSkeleton } from '@/components/admin/ui/CommonSkeleton';
import { getApiErrorMessage } from '@/lib/api/getApiErrorMessage';

type RecordTableProps<T> = {
  note?: string;
  hint?: ReactNode;
  headers: string[];
  rows: T[] | undefined;
  isLoading: boolean;
  error?: unknown;
  loadingLabel: string;
  emptyTitle: string;
  emptyDescription?: string;
  rowKey: (row: T) => string;
  renderRow: (row: T) => ReactNode;
};

/** The table every shipper tab shares: loading, error, empty and rows. */
export function RecordTable<T>({
  note,
  hint,
  headers,
  rows,
  isLoading,
  error,
  loadingLabel,
  emptyTitle,
  emptyDescription,
  rowKey,
  renderRow,
}: RecordTableProps<T>) {
  return (
    <div className="flex flex-col gap-3">
      {note || hint ? (
        <div className="flex flex-wrap items-center justify-between gap-2 text-[14px] text-muted-foreground">
          <p>{note}</p>
          {hint ? (
            <p className="inline-flex items-center gap-1.5 text-[13px] text-muted-foreground/80">
              {hint}
            </p>
          ) : null}
        </div>
      ) : null}
      <CommonDataTable headers={headers} minWidth="w-full min-w-[820px]">
        {isLoading ? (
          <CommonTableSkeleton
            columns={headers.length}
            rows={6}
            twoLine={false}
            label={loadingLabel}
          />
        ) : error ? (
          <CommonEmptyState
            colSpan={headers.length}
            title="Could not load this"
            description={getApiErrorMessage(error)}
          />
        ) : rows?.length ? (
          rows.map((row) => (
            <tr
              key={rowKey(row)}
              className="border-b border-border last:border-b-0"
            >
              {renderRow(row)}
            </tr>
          ))
        ) : (
          <CommonEmptyState
            colSpan={headers.length}
            title={emptyTitle}
            description={emptyDescription}
          />
        )}
      </CommonDataTable>
    </div>
  );
}

export const CELL = 'px-4 py-3.5 align-middle text-[13px]';

export function Contact({
  name,
  phone,
}: {
  name: string | null;
  phone: string | null;
}) {
  if (!name && !phone) return <span className="text-muted-foreground">—</span>;
  return (
    <div>
      <div>{name ?? '—'}</div>
      {phone ? (
        <a
          href={`tel:${phone.replace(/\s/g, '')}`}
          className="text-[12px] text-primary hover:underline"
        >
          {phone}
        </a>
      ) : null}
    </div>
  );
}
