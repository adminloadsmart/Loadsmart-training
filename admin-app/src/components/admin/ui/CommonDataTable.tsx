import type { ReactNode } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';

import { TABLE_HEADER_CELL_CLASSES } from '@/data/common/admin-ui';
import { cn } from '@/lib/utils';
import type {
  CommonDataTableProps,
  CommonEmptyStateProps,
} from '@/types/components/admin';

export function CommonDataTable({
  headers,
  sort,
  children,
  minWidth = 'min-w-full',
  columnWidths,
  className,
  maxBodyHeight,
  fillHeight = false,
}: CommonDataTableProps) {
  const scrollable = fillHeight || !!maxBodyHeight;
  return (
    <div
      className={cn(
        'overflow-x-auto rounded-2xl border border-border bg-card shadow-sm',
        scrollable && 'overflow-y-auto',
        columnWidths && '[scrollbar-gutter:stable]',
        fillHeight && 'min-h-0 flex-1',
        className
      )}
      style={
        !fillHeight && maxBodyHeight ? { maxHeight: maxBodyHeight } : undefined
      }
    >
      <table
        className={cn(minWidth, 'text-left', columnWidths && 'table-fixed')}
      >
        {columnWidths ? (
          <colgroup>
            {columnWidths.map((width, index) => (
              <col
                key={`${headers[index] ?? 'column'}-${index}`}
                style={{ width }}
              />
            ))}
          </colgroup>
        ) : null}
        <thead>
          <tr
            className={cn(
              'border-b border-border bg-head-table',
              scrollable && 'sticky top-0 z-10'
            )}
          >
            {headers.map((header) => {
              const sortable = sort?.sortableHeaders.includes(header);
              const active = sort?.activeHeader === header;
              const SortIcon = !active
                ? ArrowUpDown
                : sort?.direction === 'asc'
                  ? ArrowUp
                  : ArrowDown;
              return (
                <th
                  key={header}
                  className={TABLE_HEADER_CELL_CLASSES}
                  aria-sort={
                    active
                      ? sort?.direction === 'asc'
                        ? 'ascending'
                        : 'descending'
                      : undefined
                  }
                >
                  {sortable ? (
                    <button
                      type="button"
                      onClick={() => sort?.onSort(header)}
                      className="inline-flex items-center gap-1.5 uppercase hover:text-primary"
                    >
                      {header}
                      <SortIcon
                        aria-hidden="true"
                        className={
                          active
                            ? 'size-3.5 text-primary'
                            : 'size-3.5 text-muted-foreground'
                        }
                      />
                    </button>
                  ) : (
                    header
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

export function CommonEmptyState({
  title,
  description,
  colSpan,
  className,
}: CommonEmptyStateProps) {
  const content: ReactNode = (
    <>
      <b className="block text-sm font-semibold text-foreground">{title}</b>
      {description ? (
        <span className="text-[12px] text-muted-foreground">{description}</span>
      ) : null}
    </>
  );

  if (colSpan) {
    return (
      <tr>
        <td
          colSpan={colSpan}
          className={cn('px-4 py-10 text-center', className)}
        >
          {content}
        </td>
      </tr>
    );
  }

  return (
    <div
      className={cn(
        'rounded-xl border border-border bg-card p-10 text-center',
        className
      )}
    >
      {content}
    </div>
  );
}
