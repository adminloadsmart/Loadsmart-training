import type { DateRange, PipTone } from '@/types/common';

// Column names in every admin table (CommonDataTable): the main app's table
// header type — 12px/18px extra-bold, uppercase, tracked — on a 41px row.
export const TABLE_HEADER_CELL_CLASSES =
  'h-[41px] whitespace-nowrap px-4 py-0 text-[12px] font-extrabold uppercase leading-[18px] tracking-[0.99px] text-foreground';

// Tone → hue family follows the client palette (primary blue, success green,
// warning amber, accent orange, tertiary teal, error red) — see globals.css.
// 'purple' has no assigned role in that palette, so it keeps a plain Tailwind
// shade; 'muted' routes through the neutral --muted tokens instead.
export const PIP_TONE_CLASSES: Record<PipTone, string> = {
  blue: 'bg-blue-200 text-blue-700 ring-blue-300',
  green: 'bg-green-200 text-green-800 ring-green-300',
  amber: 'bg-amber-200 text-amber-900 ring-amber-300',
  red: 'bg-red-200 text-red-800 ring-red-200',
  orange: 'bg-orange-200 text-orange-700 ring-orange-300',
  teal: 'bg-teal-200 text-teal-800 ring-teal-300',
  purple: 'bg-purple-200 text-purple-800 ring-purple-300',
  muted: 'bg-muted text-muted-foreground ring-border',
};

// Accessible pastel treatment for information-dense table cells. The lighter
// fill and darker copy keep each tone distinct without making the badges feel
// like primary actions.
export const PIP_HIGH_CONTRAST_TONE_CLASSES: Record<PipTone, string> = {
  blue: 'bg-blue-100 text-blue-800 ring-blue-300',
  green: 'bg-green-100 text-green-800 ring-green-300',
  amber: 'bg-amber-100 text-amber-900 ring-amber-300',
  red: 'bg-red-100 text-red-800 ring-red-300',
  orange: 'bg-orange-100 text-orange-800 ring-orange-300',
  teal: 'bg-teal-100 text-teal-800 ring-teal-300',
  purple: 'bg-purple-100 text-purple-800 ring-purple-300',
  muted: 'bg-muted/70 text-muted-foreground ring-border',
};

// Solid dot shown ahead of the label — the palette's own role color, so it
// reads at a glance and stays in lockstep with the design tokens.
export const PIP_DOT_CLASSES: Record<PipTone, string> = {
  blue: 'bg-primary',
  green: 'bg-success',
  amber: 'bg-warning',
  red: 'bg-error',
  orange: 'bg-accent',
  teal: 'bg-tertiary',
  purple: 'bg-purple-500',
  muted: 'bg-muted-foreground',
};

export const ACTION_BAR_TONE_CLASSES: Record<'done' | 'wait', string> = {
  done: 'border-l-success bg-linear-to-r from-green-50/70 to-card',
  wait: 'border-l-warning bg-linear-to-r from-amber-50/70 to-card',
};

// Caps a table's height so it scrolls internally instead of stretching the
// page — paired with CommonDataTable's maxBodyHeight prop. Used by the
// Overview queue preview card, which only ever shows a short list.
export const LIST_TABLE_MAX_HEIGHT = '480px';

// Floor for the main list tables (Employees, Verification Queue, Referral
// Codes) — paired with their table card's fillHeight/flex-1 sizing. They
// grow to fill leftover viewport space, but never shrink below this, so
// roughly 5-6 rows plus pagination stay visible even on short screens.
export const LIST_TABLE_MIN_HEIGHT = '600px';

export const DATE_RANGE_PRESETS: Array<{ days: number; label: string }> = [
  { days: 1, label: 'Last 1 Day' },
  { days: 7, label: 'Last 7 Days' },
  { days: 15, label: 'Last 15 Days' },
  { days: 30, label: 'Last 30 Days' },
];

// Shared default window for screens/widgets that need a DateRange before the
// user has picked one — verification queue, its review screen, its sidebar
// badge, and the overview dashboard all start here so their counts agree.
export const DEFAULT_DATE_RANGE: DateRange = {
  days: 15,
  label: 'Last 15 Days',
  custom: false,
};

// `days: 0` doesn't match any entry in DAYS_TO_FILTER_PRESET, so
// dateRangeToParams (useOrganisationApps.ts) sends no date filter at all —
// use this wherever a count needs to agree with the Employees screen's
// "Live workload" figure, which is computed from an unscoped organisation
// fetch. Do not use it for user-facing list screens: DEFAULT_DATE_RANGE is
// what keeps those in sync with each other.
export const UNSCOPED_DATE_RANGE: DateRange = {
  days: 0,
  label: 'All Time',
  custom: false,
};

// Right-side detail drawer; matches the shipper app's shared FormSheet width.
export const SIDE_DRAWER_WIDTH_CLASSES = 'w-full sm:max-w-[577px]';

export const FILTER_PANEL_LABELS = {
  title: 'Filters',
  collapse: 'Collapse Filters',
  expand: 'Expand Filters',
  apply: 'Apply Filters',
  clearAll: 'Clear All',
  pin: 'Keep Filters Open',
  showMore: (hidden: number) => `Show More (${hidden})`,
  showLess: 'Show Less',
} as const;

export const FILTER_CHIP_LABELS = {
  list: 'Applied Filters',
  remove: (label: string) => `Remove ${label} Filter`,
  clearAll: 'Clear All',
} as const;

// Date-time picker (calendar + half-hour slots), matching the shipper app.
export const DATE_TIME_PICKER_CLASSES = {
  control:
    'relative flex h-12 cursor-pointer items-center rounded-[10px] border border-[#CBD5E1] bg-white py-2 pl-[43px] pr-9 outline-none transition-colors focus-visible:border-[#2B5CE6] aria-expanded:border-[#2B5CE6]',
  controlInvalid: 'border-[#F59E0B] bg-[#FFFBEB]',
  icon: 'pointer-events-none absolute left-[15px] top-1/2 size-[18px] -translate-y-1/2 text-[#475569]',
  text: 'pointer-events-none truncate text-[14.5px] leading-[18px]',
  value: 'text-[#0F172A]',
  placeholder: 'text-[#64748B]',
  panel:
    'rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-[0_12px_32px_rgba(15,23,42,0.12)]',
  body: 'flex flex-col gap-4 sm:flex-row sm:gap-5',
  calendar: 'flex w-full shrink-0 flex-col gap-3 sm:w-[248px]',
  calendarHeader: 'flex items-center justify-between',
  month: 'font-poppins text-[13px] font-semibold leading-5 text-[#0F172A]',
  nav: 'flex size-6 items-center justify-center rounded-full text-[#64748B] transition-colors hover:bg-[#F1F5F9] disabled:pointer-events-none disabled:opacity-30',
  weekRow:
    'grid grid-cols-7 text-center text-[10.5px] font-semibold leading-4 text-[#64748B]',
  dayGrid: 'grid grid-cols-7 gap-y-1',
  day: 'mx-auto flex size-8 items-center justify-center rounded-lg text-[12px] leading-4 text-[#0F172A] transition-colors hover:bg-[#F1F5F9] disabled:pointer-events-none disabled:text-[#CBD5E1]',
  daySelected: 'bg-[#EEF3FE] font-semibold text-[#1E46B8] hover:bg-[#EEF3FE]',
  divider: 'hidden w-px shrink-0 bg-[#EEF2F7] sm:block',
  slots: 'flex min-w-0 flex-1 flex-col gap-3',
  slotsHeading: 'text-[11.5px] font-semibold leading-4 text-[#0F172A]',
  slotList: 'grid max-h-[232px] grid-cols-2 gap-2 overflow-y-auto pr-1',
  slot: 'rounded-md border border-[#CBD5E1] bg-white px-3 py-[7px] text-center text-[12px] leading-4 text-[#0F172A] transition-colors hover:border-[#2B5CE6] hover:text-[#1E46B8]',
  slotSelected: 'border-[#2B5CE6] bg-[#EEF3FE] text-[#1E46B8]',
  slotEmpty: 'text-[12px] leading-4 text-[#64748B]',
  footer:
    'mt-3 border-t border-[#EEF2F7] pt-3 text-[11.5px] leading-4 text-[#64748B]',
} as const;
