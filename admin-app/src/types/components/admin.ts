import type * as React from 'react';

import type { ButtonProps } from '@/components/admin/ui/Button';
import type { DateRange, PipTone } from '@/types/common';

export type CommonActionBarAction = {
  label: string;
  onClick: () => void;
  variant?: ButtonProps['variant'];
  disabled?: boolean;
};

export type CommonActionBarProps = {
  title: string;
  body?: string;
  actions?: CommonActionBarAction[];
  tone?: 'done' | 'wait';
  className?: string;
};

export type CommonButtonProps = ButtonProps & {
  label: React.ReactNode;
  elevated?: boolean;
};

export type CommonLoaderProps = {
  // Sizing/coloring override — e.g. "size-8", or "border-white/30 border-t-white"
  // to recolor for a dark overlay. Defaults to a small, button-icon-sized ring.
  className?: string;
  // Announced to screen readers — the only thing they hear, so make it specific
  // ("Loading customers…"), never just "Loading".
  label?: string;
};

export type CommonLoadingStateProps = {
  isLoading: boolean;
  children: React.ReactNode;
  // Centers in min-h-screen instead of the default min-h-[240px] section box —
  // for a whole route/page gated on something resolving, not a page section.
  fullScreen?: boolean;
  label?: string;
  className?: string;
};

export type TableLoadingStateProps = {
  label?: string;
  className?: string;
};

export type CommonDateRangeFilterProps = {
  title: string;
  range: DateRange;
  onChange: (range: DateRange) => void;
  onNotify?: (message: string) => void;
};

export type CommonInputTextProps =
  React.InputHTMLAttributes<HTMLInputElement> & {
    id: string;
    label: string;
    wrapperClassName?: string;
    labelClassName?: string;
    error?: string;
    required?: boolean;
    leadingIcon?: React.ReactNode;
    leadingAddon?: React.ReactNode;
    /** Rendered inside the input on the right, e.g. a unit like "INR". */
    trailingIcon?: React.ReactNode;
  };

export type LoginInputTextProps = Omit<
  React.ComponentProps<'input'>,
  'size'
> & {
  label?: React.ReactNode;
  leadingIcon?: React.ReactNode;
  leadingAddon?: React.ReactNode;
  trailingElement?: React.ReactNode;
  helperText?: React.ReactNode;
  error?: React.ReactNode;
  invalid?: boolean;
  containerClassName?: string;
  inputWrapperClassName?: string;
  labelClassName?: string;
  messageClassName?: string;
};

export type CommonFilterBarProps = {
  children: React.ReactNode;
  className?: string;
  revealOrder?: number;
  motionKey?: string;
};

export type CommonKpiTileProps = {
  value: string | number;
  label: string;
  trend?: string;
  reveal?: boolean;
  revealOrder?: number;
  className?: string;
  accentClassName?: string;
  valueClassName?: string;
};

export type CommonDrawerProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  sub?: string;
  children: React.ReactNode;
};

export type CommonTabsProps<T extends string> = {
  /** `title` shows as a tooltip on the tab. */
  items: ReadonlyArray<{
    id: T;
    label: string;
    count?: number;
    title?: string;
  }>;
  activeId: T;
  onSelect: (id: T) => void;
  /** 'pill' (default) is the segmented control; 'underline' is a tab strip;
   *  'chips' are separate pills that wrap onto more lines. */
  variant?: 'pill' | 'underline' | 'chips';
  /** Show a skeleton in place of each tab's count while the counts load. */
  isLoading?: boolean;
  className?: string;
};

export type CommonSearchInputProps = {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  className?: string;
  inputClassName?: string;
};

export type SortDirection = 'asc' | 'desc';

export type CommonTableSort = {
  /** Header currently sorted by, or null when unsorted. */
  activeHeader: string | null;
  direction: SortDirection;
  /** Headers that render as sort toggles. */
  sortableHeaders: readonly string[];
  onSort: (header: string) => void;
};

export type CommonDataTableProps = {
  headers: string[];
  /** Makes the listed headers clickable sort toggles. */
  sort?: CommonTableSort;
  children: React.ReactNode;
  minWidth?: string;
  // Supplying widths opts the table into a fixed layout and keeps its column
  // tracks stable as paginated rows change. Values may be any CSS width.
  columnWidths?: readonly string[];
  className?: string;
  // Caps the table's height and makes it scroll internally (with a sticky
  // header) once content exceeds it, e.g. '480px'. Omit for no cap.
  maxBodyHeight?: string;
  // Stretches the table to fill its flex parent's remaining height instead
  // of a fixed cap — the parent chain must be a flex column with min-h-0
  // (see QueueList/EmployeesList/AdminReferralView) for this to take effect.
  fillHeight?: boolean;
};

export type CommonEmptyStateProps = {
  title: string;
  description?: string;
  colSpan?: number;
  className?: string;
};

export type CommonSkeletonProps = React.HTMLAttributes<HTMLDivElement>;

export type CommonTableSkeletonProps = {
  /** Number of columns — match the table's headers length. */
  columns: number;
  /** Placeholder rows to draw. */
  rows?: number;
  /** Draw a shorter second line under each cell (for two-line cells). */
  twoLine?: boolean;
  /** Screen-reader text announced while loading. */
  label?: string;
  className?: string;
  /** Classes for each placeholder cell, to match the real rows' padding. */
  cellClassName?: string;
};

export type CommonConfirmDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: React.ReactNode;
  description?: React.ReactNode;
  confirmLabel?: React.ReactNode;
  cancelLabel?: React.ReactNode;
  loadingLabel?: React.ReactNode;
  loading?: boolean;
  variant?: 'default' | 'destructive';
  onConfirm: () => void;
};

export type CommonDropdownOption = {
  value: string;
  label: React.ReactNode;
};

export type CommonDropdownProps = {
  value: string;
  onValueChange: (value: string) => void;
  options: CommonDropdownOption[];
  placeholder?: string;
  ariaLabel?: string;
  disabled?: boolean;
  className?: string;
  triggerClassName?: string;
  contentAlign?: 'start' | 'center' | 'end';
};

export type CommonSearchableSelectOption = {
  value: string;
  label: string;
};

export type CommonSearchableSelectProps = {
  value: string;
  onValueChange: (value: string) => void;
  options: CommonSearchableSelectOption[];
  // Set when the parent searches a server itself — the options are then shown as given (no
  // local filtering), and it's told what was typed.
  onSearchChange?: (query: string) => void;
  loading?: boolean;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyMessage?: string;
  ariaLabel?: string;
  id?: string;
  disabled?: boolean;
  invalid?: boolean;
  className?: string;
  triggerClassName?: string;
  onBlur?: () => void;
};

export type CommonPaginationLabels = {
  rowsPerPage?: string;
  previous?: React.ReactNode;
  next?: React.ReactNode;
  rowCount?: (count: number) => React.ReactNode;
  pageCount?: (page: number, totalPages: number) => React.ReactNode;
};

export type CommonPaginationProps = {
  currentPage: number;
  pageSize: number;
  totalRows: number;
  pageSizeOptions?: readonly number[];
  labels?: CommonPaginationLabels;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  className?: string;
  hideRowCount?: boolean;
  hidePageSizeSelector?: boolean;
};

export type PipProps = {
  label: string;
  tone?: PipTone;
  dot?: boolean;
  highContrast?: boolean;
  className?: string;
};

export type CommonSideDrawerProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  /** Rendered next to the title, e.g. a status Pip. */
  badge?: React.ReactNode;
  /** Primary line under the title. */
  subtitle?: React.ReactNode;
  /** Secondary, muted line under the subtitle. */
  description?: React.ReactNode;
  children: React.ReactNode;
  /** Pinned below the scrolling body, e.g. Cancel / Submit buttons. */
  footer?: React.ReactNode;
  className?: string;
};

export type CommonMetricCardProps = {
  label: string;
  tag?: { label: string; tone: PipTone };
  value: React.ReactNode;
  valueClassName?: string;
  note?: React.ReactNode;
  noteClassName?: string;
  footerLabel?: React.ReactNode;
  footerValue?: React.ReactNode;
  footerValueClassName?: string;
  /** Show a skeleton in place of the value (and note/footer) while it loads. */
  isLoading?: boolean;
  className?: string;
};

export type CommonSectionCardProps = {
  title?: React.ReactNode;
  description?: React.ReactNode;
  /** Rendered on the right of the header, e.g. a button or link. */
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
};

export type CommonFormFieldProps = {
  label: React.ReactNode;
  htmlFor?: string;
  required?: boolean;
  /** Right-aligned helper next to the label, e.g. "Max 140 chars". */
  aside?: React.ReactNode;
  hint?: React.ReactNode;
  error?: string;
  children: React.ReactNode;
  className?: string;
};

export type CommonChoiceCardOption<T extends string> = {
  value: T;
  label: string;
  description?: string;
};

export type CommonChoiceCardsProps<T extends string> = {
  options: ReadonlyArray<CommonChoiceCardOption<T>>;
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  className?: string;
};

export type CommonStepperProps = {
  steps: ReadonlyArray<{ id: string; label: string }>;
  /** Index of the step in progress; earlier steps render as done. */
  activeIndex: number;
  className?: string;
};

export type CommonInfoItemProps = {
  label: React.ReactNode;
  value: React.ReactNode;
  sub?: React.ReactNode;
  subClassName?: string;
  className?: string;
};

// ── Filter panel (ported from the shipper app's CommonFilterPanel) ─────────

export type CommonFilterOption = {
  value: string;
  label: string;
  /** Shown right-aligned next to the option, e.g. how many rows match. */
  count?: number | string;
  disabled?: boolean;
};

export type CommonFilterField =
  | {
      id: string;
      label: string;
      type: 'checkbox';
      options: readonly CommonFilterOption[];
      /** Options shown before a "Show more" toggle; all shown when unset. */
      visibleCount?: number;
    }
  | {
      id: string;
      label: string;
      /** Single choice — clicking a row selects only it. */
      type: 'list';
      options: readonly CommonFilterOption[];
    };

export type CommonFilterSection = {
  id: string;
  /** An empty title renders the fields without a collapsible header. */
  title: string;
  fields: readonly CommonFilterField[];
  /** Sections start expanded unless this is false. */
  defaultOpen?: boolean;
};

/** Selected values keyed by field id; a missing or empty field applies no constraint. */
export type CommonFilterValues = Readonly<Record<string, readonly string[]>>;

export type CommonFilterPanelLabels = {
  title: string;
  collapse: string;
  expand: string;
  apply: string;
  clearAll: string;
  pin: string;
  showMore: (hidden: number) => string;
  showLess: string;
};

export type CommonFilterPanelProps = {
  sections: readonly CommonFilterSection[];
  values: CommonFilterValues;
  onChange: (values: CommonFilterValues) => void;
  collapsed: boolean;
  onCollapsedChange: (collapsed: boolean) => void;
  labels?: Partial<CommonFilterPanelLabels>;
  /** Selections stay a draft until "Apply Filters". */
  deferred?: boolean;
  /** While collapsed, hovering opens the panel; the arrow pins it open. */
  expandOnHover?: boolean;
  /** Hides the title bar — for embedding inside a drawer with its own header. */
  hideHeader?: boolean;
  className?: string;
};

export type CommonFilterChip = {
  fieldId: string;
  value: string;
  label: string;
};

export type CommonFilterChipsProps = {
  chips: readonly CommonFilterChip[];
  onRemove: (fieldId: string, value: string) => void;
  onClearAll: () => void;
  className?: string;
};

export type CommonDateTimePickerProps = {
  id: string;
  label: React.ReactNode;
  hint?: React.ReactNode;
  placeholder: string;
  /** `datetime-local` value (YYYY-MM-DDTHH:mm), or "" when unset. */
  value: string;
  /** Earliest selectable instant; earlier days are disabled. */
  earliest: Date;
  now: Date;
  onChange: (value: string) => void;
  /** Note shown at the bottom of the popover. */
  footer?: React.ReactNode;
  clearable?: boolean;
  /** The picked value no longer satisfies `earliest`. */
  invalid?: boolean;
};
