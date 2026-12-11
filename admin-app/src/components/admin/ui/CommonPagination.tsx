'use client';

import { CommonButton } from '@/components/admin/ui/CommonButton';
import { CommonDropdown } from '@/components/admin/ui/CommonDropdown';
import { cn } from '@/lib/utils';
import type { CommonPaginationProps } from '@/types/components/admin';

export function CommonPagination({
  currentPage,
  pageSize,
  totalRows,
  pageSizeOptions = [10, 20, 50],
  labels,
  onPageChange,
  onPageSizeChange,
  className,
  hideRowCount = false,
  hidePageSizeSelector = false,
}: Readonly<CommonPaginationProps>) {
  const pageCount = Math.max(1, Math.ceil(totalRows / pageSize));

  const handlePrevious = () => {
    if (currentPage > 1) {
      onPageChange(currentPage - 1);
    }
  };

  const handleNext = () => {
    if (currentPage < pageCount) {
      onPageChange(currentPage + 1);
    }
  };

  return (
    <div
      className={cn(
        'flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3',
        className
      )}
    >
      {!hideRowCount && (
        <p className="text-[12px] text-muted-foreground">
          {labels?.rowCount?.(totalRows) ??
            `${totalRows} ${totalRows === 1 ? 'row' : 'rows'}`}
        </p>
      )}

      <div className="ml-auto flex items-center gap-2">
        {!hidePageSizeSelector && (
          <CommonDropdown
            value={String(pageSize)}
            onValueChange={(value) => onPageSizeChange(Number(value))}
            options={[...new Set([pageSize, ...pageSizeOptions])]
              .sort((a, b) => a - b)
              .map((size) => ({
                value: String(size),
                label: String(size),
              }))}
            ariaLabel={labels?.rowsPerPage ?? 'Rows per Page'}
            triggerClassName="h-8 w-[72px] text-[12px]"
            contentAlign="end"
          />
        )}

        <span className="min-w-24 text-center text-[12px] text-muted-foreground">
          {labels?.pageCount?.(currentPage, pageCount) ??
            `Page ${currentPage} of ${pageCount}`}
        </span>

        <CommonButton
          type="button"
          variant="outline"
          size="sm"
          disabled={currentPage <= 1}
          onClick={handlePrevious}
          label={labels?.previous ?? 'Previous'}
        />

        <CommonButton
          type="button"
          variant="outline"
          size="sm"
          disabled={currentPage >= pageCount}
          onClick={handleNext}
          label={labels?.next ?? 'Next'}
        />
      </div>
    </div>
  );
}
