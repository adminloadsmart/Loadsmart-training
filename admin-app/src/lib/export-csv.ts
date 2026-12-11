export type CsvColumn<Row> = {
  header: string;
  value: (row: Row) => string | number;
};

const escapeCell = (cell: string | number): string => {
  const text = String(cell);
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

/** Downloads `rows` as a UTF-8 CSV (with BOM so Excel keeps ₹ and other symbols). */
export function exportCsv<Row>(
  filename: string,
  columns: readonly CsvColumn<Row>[],
  rows: readonly Row[]
): void {
  const lines = [
    columns.map((column) => escapeCell(column.header)).join(','),
    ...rows.map((row) =>
      columns.map((column) => escapeCell(column.value(row))).join(',')
    ),
  ];
  const blob = new Blob([`﻿${lines.join('\r\n')}`], {
    type: 'text/csv;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
