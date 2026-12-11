'use client';

import * as React from 'react';
import { ChevronLeft, ChevronRight, Paperclip } from 'lucide-react';

import { Button } from '@/components/receivables/ui-button';
import { TrackingDrawer } from '@/components/tracking/ui/TrackingDrawer';
import { CARD as CONSOLE_CARD, PILL } from '@/data/console-ui';
import { Avatar as AvatarRoot, AvatarFallback } from '@/components/ui/avatar';
import { closeDrawer } from '@/components/receivables/model/store';
import type { Tone } from '@/components/receivables/model/types';
import { initials } from '@/components/receivables/model/util';
import { cn } from '@/lib/utils';
import { CommonPagination } from '@/components/admin/ui/CommonPagination';
import { TRACKING_PAGE_SIZE } from '@/data/tracking-content';

// Receivables-only pieces. Buttons, pills, tables, cards, tabs, fields and drawers come from
// the shared admin kit (@/components/admin/ui); these cover what it does not have.

/* ---------- class names ---------- */
export const MUT = 'text-muted-foreground';
export const FNT = 'text-muted-foreground';
export const SM = 'text-[12px]';
export const NUM = 'tabular-nums';
export const R = 'text-right whitespace-nowrap tabular-nums';
export const HSTACK = 'flex flex-wrap items-center gap-2';
export const STACK = 'flex flex-col gap-4';
export const BETWEEN = 'flex flex-wrap items-center justify-between gap-3';
export const G2 = 'grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-3';
export const ROW =
  'grid grid-cols-[minmax(0,1fr)_342px] items-start gap-5 max-[1180px]:grid-cols-1';
export const COL = 'flex min-w-0 flex-col gap-5';
export const BIG =
  'font-poppins text-[23px] font-bold leading-tight tracking-tight tabular-nums';
export const LNK = 'cursor-pointer font-semibold text-primary hover:underline';
export const H1 = 'font-poppins text-[24px] font-bold leading-tight';
export const RED = 'text-red-700';
export const SUBMUT = cn(SM, MUT);
// Same surface as CommonSectionCard, for blocks that need their own layout.
export const CARD = CONSOLE_CARD.base;
export const CLICK_ROW = 'cursor-pointer [&:hover>td]:bg-[#f6f9ff]';
export const SEL_ROW = '[&>td]:bg-[#eff6ff]';

/* ---------- table look (passed to CommonDataTable's className) ---------- */
// Prototype table: small uppercase grey headings, 16px cells, a rule under every row.
const TABLE_BASE = cn(
  'overflow-x-auto rounded-none border-0 bg-transparent shadow-none [&_table]:w-full [&_table]:min-w-0 [&_table]:border-collapse',
  '[&_thead_tr]:border-0 [&_thead_tr]:bg-transparent',
  '[&_th]:h-auto [&_th]:whitespace-nowrap [&_th]:px-[16px] [&_th]:py-[11px] [&_th]:text-left [&_th]:text-[11px] [&_th]:font-bold [&_th]:uppercase [&_th]:leading-normal [&_th]:tracking-[0.09em] [&_th]:text-[#64748b]',
  '[&_td]:border-b [&_td]:border-[#e8edf4] [&_td]:px-[16px] [&_td]:py-[13px] [&_td]:align-middle [&_td]:text-[14px] [&_td]:leading-[1.45] [&_td]:[overflow-wrap:anywhere] [&_tbody>tr:last-child>td]:border-b-0'
);
// A table that fills a card section: shaded heading band.
export const TABLE = cn(
  TABLE_BASE,
  '[&_th]:bg-[#fbfcfe] [&_th]:shadow-[0_1.5px_0_#e8edf4]'
);
// A table inside a card's padding: tighter cells, flush with the card edges.
export const TABLE_CARD = cn(
  TABLE_BASE,
  '[&_td:first-child]:pl-0 [&_td:last-child]:pr-0 [&_td]:px-[8px] [&_th:first-child]:pl-0 [&_th:last-child]:pr-0 [&_th]:px-[8px] [&_th]:shadow-[0_1px_0_#e8edf4]'
);
// A bordered table inside a card (invoice breakdowns).
export const TABLE_BOXED = cn(
  TABLE_CARD,
  'rounded-[10px] border border-[#E3E7EE] [&_td:first-child]:pl-[14px] [&_td:last-child]:pr-[14px] [&_th:first-child]:pl-[14px] [&_th:last-child]:pr-[14px]'
);
// Right-aligns the headings of amount columns (1-based), to sit over right-aligned cells.
const TH_RIGHT: Record<number, string> = {
  1: '[&_th:nth-child(1)]:!text-right',
  2: '[&_th:nth-child(2)]:!text-right',
  3: '[&_th:nth-child(3)]:!text-right',
  4: '[&_th:nth-child(4)]:!text-right',
  5: '[&_th:nth-child(5)]:!text-right',
  6: '[&_th:nth-child(6)]:!text-right',
  7: '[&_th:nth-child(7)]:!text-right',
  8: '[&_th:nth-child(8)]:!text-right',
};
export const rightCols = (...cols: number[]) =>
  cols.map((col) => TH_RIGHT[col]).join(' ');
export const LINK_BTN =
  'h-auto px-0 py-0.5 text-primary hover:bg-transparent hover:underline';
export const BAD_INPUT = 'border-destructive focus-visible:ring-destructive';
// Read-only value shown in place of an input (calculated dates and amounts).
export const CALC =
  'flex h-9 w-full items-center rounded-md border border-input bg-muted px-3 text-sm text-muted-foreground tabular-nums';
export const PREVIEW =
  'flex h-[260px] flex-col items-center justify-center gap-1 rounded-xl bg-muted text-center text-[12px] text-muted-foreground';

// Options for CommonDropdown from plain values or [value, label] pairs.
export const opts = (list: (string | [string, string])[]) =>
  list.map((option) =>
    typeof option === 'string'
      ? { value: option, label: option }
      : { value: option[0], label: option[1] }
  );

/* ---------- small pieces ---------- */
const TAG_TONE: Record<Tone, string> = {
  amber: PILL.amber,
  green: PILL.green,
  blue: PILL.blue,
  red: PILL.red,
  muted: PILL.grey,
  teal: PILL.teal,
  orange: PILL.amber,
  purple: PILL.blue,
};

// The console's pill.
export function Tag({
  tone = 'muted',
  label,
  className,
}: {
  tone?: Tone;
  label: string;
  className?: string;
}) {
  return (
    <span className={cn(PILL.base, TAG_TONE[tone], className)}>{label}</span>
  );
}

// A row's status flags, kept compact (no dot, tight padding) so they sit
// close under the subtitle instead of adding a full pill-sized line.
export function Flags({ list }: { list: [Tone, string][] }) {
  if (!list.length) return null;
  return (
    <div className="mt-[3px] flex flex-wrap gap-[4px]">
      {list.map(([tone, text]) => (
        <span
          key={text}
          className={cn(
            'inline-flex items-center whitespace-nowrap rounded-full px-[7px] py-[1px] text-[10.5px] font-semibold leading-[1.3]',
            TAG_TONE[tone]
          )}
        >
          {text}
        </span>
      ))}
    </div>
  );
}

// Where a value comes from (teal) or who typed it (grey).
export function Src({
  children,
  man,
}: {
  children: React.ReactNode;
  man?: boolean;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center whitespace-nowrap rounded-md px-1.5 py-px text-[10px] font-semibold ring-1 ring-inset',
        man
          ? 'bg-muted text-muted-foreground ring-border'
          : 'bg-teal-50 text-teal-800 ring-teal-200'
      )}
    >
      {children}
    </span>
  );
}

// A file or attachment name, clickable when it opens a preview.
export function Chip({
  children,
  onClick,
  clip,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  clip?: boolean;
}) {
  return (
    <Button
      variant="outline"
      size="xs"
      disabled={!onClick}
      onClick={onClick}
      className="text-primary disabled:opacity-100"
    >
      {clip && <Paperclip />}
      {children}
    </Button>
  );
}

export const Avatar = ({ name }: { name: string }) => (
  <AvatarRoot className="size-[26px]">
    <AvatarFallback className="bg-gradient-to-br from-[#1e3a8a] to-[#2563eb] font-poppins text-[11px] font-bold text-white">
      {initials(name)}
    </AvatarFallback>
  </AvatarRoot>
);

export function Note({
  kind = 'info',
  children,
  className,
}: {
  kind?: 'info' | 'warn' | 'good' | 'ctx';
  children: React.ReactNode;
  className?: string;
}) {
  const tone = {
    info: 'border-blue-200 bg-blue-50 text-blue-800',
    warn: 'border-amber-200 bg-amber-50 text-amber-900',
    good: 'border-green-200 bg-green-50 text-green-800',
    ctx: 'border-border bg-muted/40 text-muted-foreground',
  }[kind];
  return (
    <div
      className={cn(
        'rounded-xl border px-3 py-2.5 text-[12.5px] leading-normal',
        tone,
        className
      )}
    >
      {children}
    </div>
  );
}

// Label / value rows.
export function Kv({
  rows,
  w = 110,
}: {
  rows: ([React.ReactNode, React.ReactNode] | null | false)[];
  w?: number;
}) {
  return (
    <dl
      className="grid gap-x-3 gap-y-2 text-[12.5px]"
      style={{ gridTemplateColumns: `${w}px minmax(0,1fr)` }}
    >
      {rows.filter(Boolean).map((row, index) => {
        const [label, value] = row as [React.ReactNode, React.ReactNode];
        return (
          <React.Fragment key={index}>
            <dt className="text-[12px] text-muted-foreground">{label}</dt>
            <dd className="m-0 min-w-0 [overflow-wrap:anywhere]">{value}</dd>
          </React.Fragment>
        );
      })}
    </dl>
  );
}

// One line of an amount breakdown; `tot` is the total line.
export function MLine({
  a,
  b,
  tot,
}: {
  a: React.ReactNode;
  b: React.ReactNode;
  tot?: boolean;
}) {
  return (
    <div
      className={cn(
        'flex justify-between gap-3 border-t border-border py-2 text-[12.5px]',
        tot && 'border-foreground/20 font-poppins font-bold'
      )}
    >
      <span>{a}</span>
      <span className="font-semibold tabular-nums">{b}</span>
    </div>
  );
}

// Empty state with actions (CommonEmptyState takes text only).
export function Empty({
  title,
  children,
  className,
}: {
  title: string;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('px-4 py-10 text-center', MUT, className)}>
      <b className="mb-1 block text-sm font-semibold text-foreground">
        {title}
      </b>
      <span className="text-[12px]">{children}</span>
    </div>
  );
}

/* ---------- form pieces ---------- */
export function FileInput({
  onFile,
  bad,
  accept,
}: {
  onFile: (file: File | null) => void;
  bad?: boolean;
  accept: string;
}) {
  return (
    <input
      type="file"
      accept={accept}
      className={cn(
        'w-full rounded-md border border-input bg-background px-3 py-2 text-sm',
        bad && BAD_INPUT
      )}
      onChange={(event) => onFile(event.target.files?.[0] ?? null)}
    />
  );
}

// Checkbox or radio as a selectable row.
export function Check({
  checked,
  onChange,
  children,
  type = 'checkbox',
  name,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  children: React.ReactNode;
  type?: 'checkbox' | 'radio';
  name?: string;
}) {
  return (
    <label
      className={cn(
        'flex cursor-pointer items-center gap-2 rounded-xl border border-border bg-card px-3 py-2.5 text-[12.5px]',
        checked && 'border-primary bg-blue-50'
      )}
    >
      <input
        type={type}
        name={name}
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="size-4 flex-none accent-primary"
      />
      <span>{children}</span>
    </label>
  );
}

// Form values plus per-field errors for a drawer. `input(k)` spreads onto Input or
// CommonTextarea, `select(k)` onto CommonDropdown.
export function useForm<T extends Record<string, string>>(init: T) {
  const [values, setValues] = React.useState(init);
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const set = (key: keyof T) => (value: string) =>
    setValues((prev) => ({ ...prev, [key]: value }));
  const input = (key: keyof T & string) => ({
    value: values[key],
    onChange: (e: { target: { value: string } }) => set(key)(e.target.value),
    'aria-invalid': !!errors[key],
    className: errors[key] ? BAD_INPUT : undefined,
  });
  const select = (key: keyof T & string) => ({
    value: values[key],
    onValueChange: set(key),
    triggerClassName: errors[key] ? BAD_INPUT : undefined,
  });
  // Shows the errors; returns true when there are none.
  const check = (newErrors: Record<string, string>) => {
    const realErrors = Object.fromEntries(
      Object.entries(newErrors).filter(([, message]) => message)
    );
    setErrors(realErrors);
    return !Object.keys(realErrors).length;
  };
  return { v: values, set, input, select, err: errors, check };
}

/* ---------- drawer ---------- */
// The console's side drawer; the first button given sits on the right.
export function Drawer({
  title,
  children,
  foot,
}: {
  title: string;
  children: React.ReactNode;
  foot: React.ReactNode;
}) {
  return (
    <TrackingDrawer
      open
      onClose={closeDrawer}
      title={title}
      footer={
        <div className="flex w-full flex-row-reverse flex-wrap gap-2.5">
          {foot}
        </div>
      }
    >
      <div className="flex flex-col gap-4">{children}</div>
    </TrackingDrawer>
  );
}

export const Cancel = ({ label = 'Cancel' }: { label?: string }) => (
  <Button variant="outline" size="sm" onClick={closeDrawer}>
    {label}
  </Button>
);

// A fixed page of rows, as Payables shows its queue: "Showing 1 - 7 of 30", chevron
// prev/next, no page-size picker. Hidden once everything fits on one page.
export function Pager({
  page,
  total,
  onPageChange,
}: {
  page: number;
  total: number;
  onPageChange: (page: number) => void;
}) {
  if (total <= TRACKING_PAGE_SIZE) return null;
  const count = Math.min(
    TRACKING_PAGE_SIZE,
    total - (page - 1) * TRACKING_PAGE_SIZE
  );
  const totalPages = Math.max(1, Math.ceil(total / TRACKING_PAGE_SIZE));
  return (
    <CommonPagination
      currentPage={page}
      pageSize={TRACKING_PAGE_SIZE}
      totalRows={total}
      onPageChange={onPageChange}
      onPageSizeChange={() => undefined}
      hidePageSizeSelector
      labels={{
        rowCount: () =>
          `Showing ${(page - 1) * TRACKING_PAGE_SIZE + 1} - ${(page - 1) * TRACKING_PAGE_SIZE + count} of ${total}`,
        pageCount: () => `Page ${page} of ${totalPages}`,
        previous: (
          <>
            <ChevronLeft className="size-[14px]" />
            <span className="sr-only">Previous page</span>
          </>
        ),
        next: (
          <>
            <ChevronRight className="size-[14px]" />
            <span className="sr-only">Next page</span>
          </>
        ),
      }}
    />
  );
}

// A drawer's save button next to Cancel; the common shape every drawer footer uses.
export const Foot = ({
  label = 'Save',
  onClick,
}: {
  label?: React.ReactNode;
  onClick: () => void;
}) => (
  <>
    <Button size="sm" onClick={onClick}>
      {label}
    </Button>
    <Cancel />
  </>
);
