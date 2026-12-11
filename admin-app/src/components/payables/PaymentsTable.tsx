'use client';

import { CommonButton } from '@/components/admin/ui/CommonButton';
import {
  CommonDataTable,
  CommonEmptyState,
} from '@/components/admin/ui/CommonDataTable';
import { Pip } from '@/components/admin/ui/Pip';
import {
  PAYABLES_CELL_CLASSES,
  PAYABLES_ROW_CLASSES,
  PAYABLES_SUBTEXT_CLASSES,
  PAYABLES_TABLE_CLASSES,
  PAYABLES_TABLE_HEADERS,
  PAYMENT_STATUS,
  PAYMENT_TYPE_LABELS,
  STATUS_PILL_CLASSES,
} from '@/data/payables-data';
import { cn, formatInr } from '@/lib/utils';
import type {
  PaymentRowProps,
  PaymentsTableProps,
} from '@/types/components/payables';

// The carrier payments table — on the Payables list and in a POD's
// payment history.

function PaymentRow({ row, onOpen }: PaymentRowProps) {
  const status = PAYMENT_STATUS[row.status];
  return (
    <tr
      tabIndex={0}
      onClick={() => onOpen(row.id)}
      onKeyDown={(event) => event.key === 'Enter' && onOpen(row.id)}
      className={PAYABLES_ROW_CLASSES}
    >
      <td className={PAYABLES_CELL_CLASSES}>
        <div className="text-[13.5px] font-semibold">{row.id}</div>
        <div className={PAYABLES_SUBTEXT_CLASSES}>{row.raisedOn}</div>
      </td>
      <td className={PAYABLES_CELL_CLASSES}>
        <div className="text-[13.5px] font-bold">{row.loadNo}</div>
        <div className={PAYABLES_SUBTEXT_CLASSES}>{row.carrier.broker}</div>
      </td>
      <td className={PAYABLES_CELL_CLASSES}>
        <div className="text-[13.5px] font-semibold">
          {PAYMENT_TYPE_LABELS[row.type]}
        </div>
        {row.lines.length ? (
          <div className={PAYABLES_SUBTEXT_CLASSES}>
            {row.lines.length} line{row.lines.length > 1 ? 's' : ''}
          </div>
        ) : null}
      </td>
      <td className={cn(PAYABLES_CELL_CLASSES, 'text-[13.5px]')}>
        {row.raisedBy}
      </td>
      <td
        className={cn(
          PAYABLES_CELL_CLASSES,
          'text-[13.5px] font-semibold tabular-nums'
        )}
      >
        {formatInr(row.gross)}
      </td>
      <td className={PAYABLES_CELL_CLASSES}>
        <Pip
          label={status.label}
          tone={status.tone}
          dot={false}
          className={STATUS_PILL_CLASSES[status.tone]}
        />
      </td>
      <td className={PAYABLES_CELL_CLASSES}>
        <CommonButton
          variant="outline"
          label="Open"
          // The row already opens it; keep the button from opening twice.
          onClick={(event) => {
            event.stopPropagation();
            onOpen(row.id);
          }}
        />
      </td>
    </tr>
  );
}

export function PaymentsTable({
  rows,
  onOpen,
  emptyTitle,
  emptyDescription,
}: PaymentsTableProps) {
  return (
    <>
      <CommonDataTable
        headers={PAYABLES_TABLE_HEADERS}
        className={PAYABLES_TABLE_CLASSES}
      >
        {rows.length ? (
          rows.map((row) => (
            <PaymentRow key={row.id} row={row} onOpen={onOpen} />
          ))
        ) : (
          <CommonEmptyState
            colSpan={PAYABLES_TABLE_HEADERS.length}
            title={emptyTitle}
            description={emptyDescription}
          />
        )}
      </CommonDataTable>
      <p className="border-t border-border px-4 py-3 text-[12px] text-muted-foreground">
        {rows.length} request{rows.length === 1 ? '' : 's'}
      </p>
    </>
  );
}
