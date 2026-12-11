// Shared Tailwind class names of the Tracking and Payables consoles, from the
// "Tracking · Loadsmart Admin" design.
//
// Join them with cn(): the base first, then its modifiers, e.g.
// cn(BUTTON.base, BUTTON.primary, BUTTON.small).

// ── Page ──────────────────────────────────────────────────────────────────

/** The root of a console screen, drawer or modal: type, colour and focus ring. */
export const CONSOLE_ROOT_CLASSES =
  'font-inter text-[14px] leading-[1.55] text-[#111827] antialiased [color-scheme:light] [&_:focus-visible]:rounded-md [&_:focus-visible]:[outline-style:solid] [&_:focus-visible]:outline-[2.5px] [&_:focus-visible]:outline-offset-2 [&_:focus-visible]:outline-primary [&_h1]:font-poppins [&_h1]:leading-[1.2] [&_h1]:tracking-[-0.01em] [&_h2]:font-poppins [&_h2]:leading-[1.2] [&_h2]:tracking-[-0.01em] [&_h3]:font-poppins [&_h3]:leading-[1.2] [&_h3]:tracking-[-0.01em] [&_h4]:font-poppins [&_h4]:leading-[1.2] [&_h4]:tracking-[-0.01em]';

// ── Text ──────────────────────────────────────────────────────────────────

export const TEXT = {
  strong: 'font-semibold',
  sub: 'text-[12px] text-[#64748B]',
  numeric: 'tabular-nums',
  /** Small uppercase label over a name or link. */
  caption: 'text-[11px] font-bold uppercase tracking-[0.06em] text-[#64748B]',
  mono: 'font-mono',
  noWrap: 'whitespace-nowrap',
  danger: 'font-semibold text-red-700',
  warning: 'font-semibold text-amber-700',
  link: 'text-[#1D4FD8]',
  mapLink:
    'text-[#1D4FD8] underline decoration-blue-100 underline-offset-[3px] hover:decoration-[#1D4FD8]',
} as const;

// ── Layout ────────────────────────────────────────────────────────────────

export const LAYOUT = {
  /** Takes the free space in a flex row. */
  spacer: 'flex-1',
  /** The wide text column of a row. */
  fill: 'min-w-0 flex-1',
  buttonRow: 'flex flex-wrap items-center gap-2.5',
  column: 'flex min-w-0 flex-col gap-5',
  detailGrid:
    'mt-5 grid grid-cols-[minmax(0,1fr)_380px] items-start gap-5 max-[1180px]:grid-cols-1',
  twoColumns: 'grid grid-cols-2 gap-3 [&>*]:!mt-4',
  tripGrid:
    'grid grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] gap-7 max-[1360px]:grid-cols-1 [&_h3:first-child]:!mt-0',
} as const;

// ── Buttons ───────────────────────────────────────────────────────────────

export const BUTTON = {
  base: 'inline-flex min-h-[38px] items-center justify-center gap-2 whitespace-nowrap rounded-[11px] px-4 py-[9px] text-[13.5px] font-semibold transition-[filter,background-color,border-color] duration-200 hover:brightness-[1.04] disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none disabled:hover:brightness-100 [&_svg]:size-4 [&_svg]:shrink-0',
  primary:
    'bg-gradient-to-b from-[#2F6FEE] to-primary text-white shadow-[0_6px_16px_-6px_rgba(37,99,235,0.55)]',
  green:
    'bg-gradient-to-b from-[#22A06B] to-green-600 text-white shadow-[0_6px_16px_-6px_rgba(21,128,61,0.45)]',
  outline:
    'border-[1.5px] border-[#E8EDF4] bg-white text-[#111827] hover:border-[#BFD3F5]',
  ghost: 'px-2.5 text-[#5C6779] hover:bg-slate-100 hover:text-[#111827]',
  danger: 'border-[1.5px] border-red-200 bg-red-50 text-red-700',
  red: 'bg-[#C81E1E] text-white',
  small: 'min-h-8 px-3 py-1.5 text-[12.5px]',
  copy: 'ml-0.5 min-h-7 px-1.5 py-1 align-middle [&_svg]:size-3.5',
  icon: 'relative inline-flex size-10 shrink-0 items-center justify-center rounded-[12px] border-[1.5px] border-[#E8EDF4] bg-white [&_svg]:size-[18px]',
  back: 'mb-3.5 inline-flex items-center gap-1.5 py-1 text-[13px] font-semibold text-[#5C6779] [&_svg]:size-4',
  fileChip:
    'mt-1.5 inline-flex max-w-full items-center gap-[7px] rounded-[8px] border border-[#E8EDF4] bg-white px-2 py-1 text-[12.5px] font-semibold text-[#1D4FD8] hover:border-[#BFD3F5] hover:bg-blue-50 [&_span]:text-left [&_span]:[overflow-wrap:anywhere] [&_svg]:size-3.5 [&_svg]:shrink-0',
} as const;

// ── Cards ─────────────────────────────────────────────────────────────────

export const CARD = {
  base: 'rounded-[15px] border border-[#E8EDF4] bg-white shadow-[0_1px_2px_rgba(17,24,39,0.05),0_6px_20px_-6px_rgba(30,58,138,0.08)]',
  head: 'flex items-center gap-3 px-5 pt-4 [&_h2]:text-[15px] [&_h2]:font-semibold [&_h3]:text-[15px] [&_h3]:font-semibold',
  body: 'px-5 pb-5 pt-4',
  /** The grey bordered box around a drawer's amounts. */
  summary: 'rounded-[13px] border border-[#E8EDF4] bg-[#FBFCFE] px-4 py-1',
} as const;

/** Small uppercase heading above a group inside a card. */
export const SECTION_HEADING_CLASSES =
  '!font-inter text-[11px] font-bold uppercase !tracking-[0.09em] text-[#64748B] mt-5 mb-2';

export const SUB_HEADING_CLASSES =
  'mb-1 mt-4 text-[11px] font-bold uppercase tracking-[0.09em] text-[#64748B]';

export const EMPTY_STATE_CLASSES =
  'px-5 py-14 text-center [&>h3]:mb-1.5 [&>h3]:text-[16px] [&>h3]:font-semibold [&>p]:mx-auto [&>p]:max-w-[44ch] [&>p]:text-[#64748B] [&>svg]:mx-auto [&>svg]:mb-3 [&>svg]:size-11 [&>svg]:text-slate-300';

// ── Pills and avatars ─────────────────────────────────────────────────────

export const PILL = {
  base: "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-transparent px-2.5 py-[3px] text-[12px] font-semibold leading-[1.4] before:size-1.5 before:shrink-0 before:rounded-full before:bg-current before:content-['']",
  noDot: 'before:hidden',
  blue: 'border-blue-100 bg-blue-50 text-[#1D4FD8]',
  green: 'border-green-200 bg-green-50 text-green-700',
  red: 'border-red-200 bg-red-50 text-red-700',
  amber: 'border-orange-200 bg-orange-50 text-amber-700',
  teal: 'border-teal-200 bg-teal-50 text-teal-700',
  grey: 'border-[#E8EDF4] bg-slate-100 text-[#5C6779]',
} as const;

export const AVATAR = {
  base: 'inline-flex size-[38px] shrink-0 items-center justify-center rounded-full bg-[linear-gradient(160deg,#1E3A8A,#2563EB)] font-poppins text-[13px] font-bold text-white',
  small: 'size-[26px] text-[11px]',
} as const;

// ── Tables ────────────────────────────────────────────────────────────────

export const TABLE = {
  wrap: 'relative overflow-x-auto',
  /** On the wrap: a bordered table inside a card. */
  inset:
    'mt-3.5 rounded-[13px] border border-[#E8EDF4] [&_td]:!py-2.5 [&_th]:!py-2.5',
  base: 'w-full border-collapse [&_tbody_tr:last-child_td]:border-b-0 [&_td]:border-b [&_td]:border-[#E8EDF4] [&_td]:px-3.5 [&_td]:py-[13px] [&_td]:align-middle [&_td]:leading-[1.45] [&_thead_th]:whitespace-nowrap [&_thead_th]:bg-[#FBFCFE] [&_thead_th]:px-3.5 [&_thead_th]:py-[11px] [&_thead_th]:text-left [&_thead_th]:text-[11px] [&_thead_th]:font-bold [&_thead_th]:uppercase [&_thead_th]:tracking-[0.09em] [&_thead_th]:text-[#64748B] [&_thead_th]:shadow-[0_1.5px_0_#E8EDF4]',
  clickRow: 'cursor-pointer [&:hover_td]:bg-[#F6F9FF]',
  alignRight: '!text-right whitespace-nowrap tabular-nums',
  chargeName: 'min-w-[170px]',
  chargeStatus: 'min-w-[220px]',
  chevron: 'size-[18px] text-slate-300',
} as const;

// ── Detail header ─────────────────────────────────────────────────────────

export const DETAIL_HEADER = {
  base: 'flex flex-wrap items-start gap-[18px] px-[22px] py-5',
  idBlock: '[&_h1]:text-[24px] [&_h1]:font-bold',
  meta: 'mt-1.5 flex flex-wrap gap-x-4 gap-y-1.5 text-[13.5px] text-[#5C6779] [&_b]:font-semibold [&_b]:text-[#111827]',
  tags: 'mt-3 flex flex-wrap gap-2',
  actions: 'flex flex-col items-end gap-2.5',
  owner:
    'flex items-center gap-2.5 rounded-[11px] border-[1.5px] border-[#E8EDF4] bg-white py-1.5 pl-2.5 pr-1.5',
  ownerLabel:
    'text-[11px] font-semibold uppercase tracking-[0.04em] text-[#64748B]',
  ownerName: 'text-[13.5px] font-semibold',
} as const;

/** The card saying what to do next. Mark its icon with data-slot="icon". */
export const NEXT_STEP = {
  base: 'mt-4 flex flex-wrap items-center gap-4 rounded-[15px] border px-[22px] py-[18px] [&>[data-slot=icon]]:flex [&>[data-slot=icon]]:size-10 [&>[data-slot=icon]]:shrink-0 [&>[data-slot=icon]]:items-center [&>[data-slot=icon]]:justify-center [&>[data-slot=icon]]:rounded-[12px] [&>[data-slot=icon]_svg]:size-5',
  blue: 'border-blue-100 bg-gradient-to-b from-[#F5F9FF] to-white [&>[data-slot=icon]]:bg-blue-100 [&>[data-slot=icon]]:text-[#1D4FD8]',
  amber:
    'border-orange-200 bg-gradient-to-b from-[#FFFAF3] to-white [&>[data-slot=icon]]:bg-orange-100 [&>[data-slot=icon]]:text-amber-700',
  red: 'border-red-200 bg-gradient-to-b from-[#FFF6F6] to-white [&>[data-slot=icon]]:bg-red-100 [&>[data-slot=icon]]:text-red-700',
  green:
    'border-green-200 bg-gradient-to-b from-[#F4FDF7] to-white [&>[data-slot=icon]]:bg-green-100 [&>[data-slot=icon]]:text-green-700',
  text: 'min-w-[240px] flex-1 [&_h2]:text-[16px] [&_h2]:font-semibold [&_p]:mt-[3px] [&_p]:max-w-[70ch] [&_p]:text-[13.5px] [&_p]:text-[#5C6779]',
  doneIcon:
    'flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-green-100 text-green-700 [&_svg]:size-5',
} as const;

export const TAB_BAR_CLASSES =
  'flex gap-0.5 overflow-x-auto border-b border-[#E8EDF4] px-2.5 pt-2 [&_button]:-mb-px [&_button]:whitespace-nowrap [&_button]:rounded-t-[8px] [&_button]:border-b-[2.5px] [&_button]:border-transparent [&_button]:px-3 [&_button]:pb-[11px] [&_button]:pt-2.5 [&_button]:text-[13.5px] [&_button]:font-semibold [&_button]:text-[#5C6779] [&_button]:transition-colors [&_button:hover]:bg-slate-100 [&_button:hover]:text-[#111827] [&_button[data-active=true]]:border-primary [&_button[data-active=true]]:text-[#1D4FD8]';

export const SEGMENT_TABS_CLASSES =
  'inline-flex gap-1 rounded-[11px] bg-slate-100 p-1 [&_button]:rounded-[8px] [&_button]:px-3 [&_button]:py-1.5 [&_button]:text-[12.5px] [&_button]:font-semibold [&_button]:text-[#5C6779] [&_button[data-active=true]]:bg-white [&_button[data-active=true]]:text-[#111827] [&_button[data-active=true]]:shadow-[0_1px_2px_rgba(17,24,39,0.08)]';

// ── Key and value lists ───────────────────────────────────────────────────

/** Three boxes in a row, each a label over a value. */
export const KEY_VALUE_GRID = {
  base: 'grid grid-cols-3 gap-2.5',
  box: 'min-w-0 rounded-[12px] border border-[#E8EDF4] bg-[#FBFCFE] px-3 py-2.5',
  label: 'text-[11px] font-bold uppercase tracking-[0.08em] text-[#64748B]',
  value: 'mt-[3px] font-semibold [overflow-wrap:anywhere]',
  mono: 'text-[13px]',
  note: 'font-medium',
} as const;

export const KEY_VALUE_LIST_CLASSES =
  'grid grid-cols-[auto_1fr] gap-x-3.5 gap-y-[9px] text-[13.5px] [&_dd]:m-0 [&_dd]:text-right [&_dd]:font-semibold [&_dd]:[overflow-wrap:anywhere] [&_dt]:text-[#64748B]';

export const DEFINITION_GRID_CLASSES =
  'm-0 grid grid-cols-[150px_minmax(0,1fr)] gap-x-3.5 gap-y-[9px] text-[13.5px] [&_dd]:m-0 [&_dd]:font-medium [&_dd]:[overflow-wrap:anywhere] [&_dt]:text-[#64748B]';

// ── Statement (label and amount rows) ─────────────────────────────────────

/** A bordered box around a few statement rows, as in the advance drawer. */
export const SUMMARY_BOX_CLASSES =
  'rounded-[13px] border border-[#E8EDF4] bg-[#FBFCFE] px-4 py-1';

export const STATEMENT = {
  base: 'w-full',
  row: 'flex items-start gap-3 border-b border-[#E8EDF4] py-2.5 last:border-b-0',
  total:
    'border-b-0 border-t-[1.5px] border-t-slate-300 pt-3 [&>*]:font-poppins [&>*]:text-[15px] [&>*]:font-bold',
  big: '[&>*]:!text-[17px]',
  /** The second line under a row's label. */
  note: 'mt-0.5',
  amount: 'whitespace-nowrap text-right font-semibold tabular-nums',
  negative: 'text-red-700',
  actions: 'flex gap-0.5',
} as const;

export const LOCKED_NOTE_CLASSES =
  'inline-flex items-center gap-1 text-[12px] text-[#64748B] [&_svg]:size-[13px]';

// ── Requests and payments ─────────────────────────────────────────────────

export const REQUEST = {
  base: 'mt-3 rounded-[13px] border border-[#E8EDF4] px-4 py-3.5',
  head: 'flex flex-wrap items-center gap-2.5',
  numbers:
    'mt-3 grid grid-cols-3 gap-2.5 [&_b]:block [&_b]:text-[14px] [&_b]:tabular-nums [&_b]:text-[#111827] [&_div]:text-[12px] [&_div]:text-[#64748B]',
  payment:
    'mt-2 flex items-start gap-3 rounded-[12px] border border-[#E8EDF4] bg-[#FBFCFE] px-3 py-2.5',
  reason:
    'mt-2.5 rounded-[10px] border border-red-200 bg-red-50 px-3 py-2.5 text-[13px] text-red-700 [&_b]:mb-0.5 [&_b]:block [&_b]:text-[11px] [&_b]:uppercase [&_b]:tracking-[0.08em]',
} as const;

// ── Timelines and lists ───────────────────────────────────────────────────

/** A vertical timeline. Mark each title with data-slot="title". */
export const TIMELINE = {
  base: "mt-3.5 list-none p-0 [&_li]:relative [&_li]:pb-3.5 [&_li]:pl-6 [&_li]:before:absolute [&_li]:before:bottom-0 [&_li]:before:left-[5px] [&_li]:before:top-4 [&_li]:before:w-0.5 [&_li]:before:bg-[#E8EDF4] [&_li]:before:content-[''] [&_li:last-child]:pb-0 [&_li:last-child]:before:hidden",
  /** On the base: a journey, where the steps not yet reached are muted. */
  journey:
    '[&_li:not([data-done=true])_[data-slot=title]]:font-medium [&_li:not([data-done=true])_[data-slot=title]]:text-[#5C6779] [&_li[data-done=true]]:before:bg-green-200 [&_li[data-now=true]_[data-slot=title]]:text-[#1D4FD8]',
  dot: 'absolute left-0 top-1 size-3 rounded-full bg-slate-300 shadow-[0_0_0_3px_#fff]',
  dotOk: 'bg-green-600',
  dotWait: 'bg-amber-500',
  dotBad: 'bg-[#C81E1E]',
  dotBlue: 'bg-primary',
  title: 'text-[13.5px] font-semibold',
  meta: 'text-[12.5px] text-[#64748B]',
} as const;

export const SIDE_LIST_CLASSES =
  'm-0 list-none p-0 [&_li]:flex [&_li]:items-center [&_li]:gap-2.5 [&_li]:border-b [&_li]:border-[#E8EDF4] [&_li]:py-2.5 [&_li:last-child]:border-b-0';

export const CONTACT_PHONE_CLASSES =
  'whitespace-nowrap font-mono text-[12.5px]';

export const ACTIVITY_LIST = {
  base: 'm-0 list-none p-0 [&_li]:flex [&_li]:gap-2.5 [&_li]:py-2 [&_li]:text-[13px]',
  when: 'ml-auto whitespace-nowrap pl-2 text-[12px] text-[#64748B]',
} as const;

export const CALL_LOG = {
  base: 'border-b border-[#E8EDF4] py-3 last:border-b-0 [&_p]:mt-1.5 [&_p]:text-[13.5px]',
  head: 'flex flex-wrap items-center gap-2',
} as const;

// ── Documents ─────────────────────────────────────────────────────────────

export const DOCUMENT_ICON = {
  base: 'flex size-[34px] shrink-0 items-center justify-center rounded-[9px] bg-blue-50 text-[#1D4FD8] [&_svg]:size-[17px]',
  image: 'bg-violet-50 text-violet-700',
  damage: 'bg-red-50 text-red-700',
  approved: 'bg-green-50 text-green-700',
} as const;

export const GATE = {
  base: 'rounded-[13px] border border-[#E8EDF4] bg-[#FBFCFE] px-4 py-3.5',
  head: 'flex flex-wrap items-center gap-2',
  list: 'mt-2.5 list-none p-0 [&_li]:flex [&_li]:items-center [&_li]:gap-3 [&_li]:border-t [&_li]:border-[#E8EDF4] [&_li]:py-[9px]',
  icon: 'flex size-[30px] shrink-0 items-center justify-center rounded-[9px] [&_svg]:size-4',
  approved: 'bg-green-50 text-green-700',
  pending: 'bg-orange-50 text-amber-700',
  missing: 'bg-slate-100 text-[#5C6779]',
} as const;

export const ELR_CARD = {
  base: 'mb-3.5 rounded-[13px] border border-blue-100 bg-gradient-to-b from-[#F7FAFF] to-white px-4 py-3.5',
  none: 'flex items-center gap-3 border-[#E8EDF4] bg-[#FBFCFE] bg-none',
  copies: 'mt-2 [&_li]:gap-2.5',
  versions:
    'mt-2 border-t border-[#E8EDF4] pt-2 text-[13px] [&_summary]:cursor-pointer [&_summary]:py-1 [&_summary]:font-semibold [&_summary]:text-[#5C6779]',
} as const;

// ── Location ──────────────────────────────────────────────────────────────

export const LOCATION_BOX_CLASSES =
  'rounded-[12px] border border-[#E8EDF4] bg-[#FBFCFE] px-3.5 py-3';

export const PUBLIC_LINK_CLASSES =
  'mt-4 flex items-center gap-2 border-t border-[#E8EDF4] pt-3.5';

// ── Drawer and modal ──────────────────────────────────────────────────────

export const DRAWER = {
  base: 'flex h-full flex-col bg-white',
  head: 'flex items-start gap-3 border-b border-[#E8EDF4] px-[22px] py-5 [&_h2]:text-[18px] [&_h2]:font-semibold [&_p]:mt-[3px] [&_p]:text-[13px] [&_p]:text-[#64748B]',
  body: 'flex-1 overflow-y-auto px-[22px] py-5',
  /** A danger button in the footer sits on the left. */
  foot: 'flex justify-end gap-2.5 border-t border-[#E8EDF4] bg-[#FBFCFE] px-[22px] py-3.5',
  footStart: '!mr-auto',
} as const;

export const MODAL = {
  scrim: 'fixed inset-0 z-[55] bg-[rgba(11,30,75,0.38)]',
  base: 'fixed left-1/2 top-1/2 z-[60] w-[min(460px,calc(100vw-32px))] -translate-x-1/2 -translate-y-1/2 rounded-[18px] bg-white shadow-[0_30px_80px_-20px_rgba(11,30,75,0.45)] outline-none',
  wide: 'w-[min(640px,calc(100vw-32px))]',
  body: 'p-[22px] [&_h2]:text-[18px] [&_h2]:font-semibold [&_p]:mt-2 [&_p]:text-[#5C6779]',
  foot: 'flex justify-end gap-2.5 border-t border-[#E8EDF4] px-[22px] py-3.5',
} as const;

// ── Forms ─────────────────────────────────────────────────────────────────

const CONTROL =
  'w-full rounded-[11px] border-[1.5px] border-[#E8EDF4] bg-white px-3 py-2.5 text-[14px] min-h-[42px] transition-[border-color,box-shadow] focus:border-primary focus:shadow-[0_0_0_4px_#DBEAFE] focus:outline-none';

/** A text input, select or textarea that is not inside a Field. */
export const INPUT_CLASSES = `${CONTROL} disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-[#5C6779] aria-[invalid=true]:border-error [&:is(textarea)]:min-h-[84px] [&:is(textarea)]:resize-y`;

export const FIELD = {
  base: 'mt-4 first:mt-0 [&>[data-slot=label]]:mb-[7px] [&>[data-slot=label]]:flex [&>[data-slot=label]]:gap-1 [&>[data-slot=label]]:text-[12.5px] [&>[data-slot=label]]:font-semibold [&_input:where(:not([type=radio])):where(:not([type=checkbox])):where(:not([type=file]))]:min-h-[42px] [&_input:where(:not([type=radio])):where(:not([type=checkbox])):where(:not([type=file]))]:w-full [&_input:where(:not([type=radio])):where(:not([type=checkbox])):where(:not([type=file]))]:rounded-[11px] [&_input:where(:not([type=radio])):where(:not([type=checkbox])):where(:not([type=file]))]:border-[1.5px] [&_input:where(:not([type=radio])):where(:not([type=checkbox])):where(:not([type=file]))]:border-[#E8EDF4] [&_input:where(:not([type=radio])):where(:not([type=checkbox])):where(:not([type=file]))]:bg-white [&_input:where(:not([type=radio])):where(:not([type=checkbox])):where(:not([type=file]))]:px-3 [&_input:where(:not([type=radio])):where(:not([type=checkbox])):where(:not([type=file]))]:py-2.5 [&_input:where(:not([type=radio])):where(:not([type=checkbox])):where(:not([type=file]))]:text-[14px] [&_select]:min-h-[42px] [&_select]:w-full [&_select]:rounded-[11px] [&_select]:border-[1.5px] [&_select]:border-[#E8EDF4] [&_select]:bg-white [&_select]:px-3 [&_select]:py-2.5 [&_select]:text-[14px] [&_textarea]:min-h-[84px] [&_textarea]:w-full [&_textarea]:resize-y [&_textarea]:rounded-[11px] [&_textarea]:border-[1.5px] [&_textarea]:border-[#E8EDF4] [&_textarea]:bg-white [&_textarea]:px-3 [&_textarea]:py-2.5 [&_textarea]:text-[14px] [&_input:focus]:border-primary [&_input:focus]:shadow-[0_0_0_4px_#DBEAFE] [&_input:focus]:outline-none [&_select:focus]:border-primary [&_select:focus]:shadow-[0_0_0_4px_#DBEAFE] [&_select:focus]:outline-none [&_textarea:focus]:border-primary [&_textarea:focus]:shadow-[0_0_0_4px_#DBEAFE] [&_textarea:focus]:outline-none',
  invalid:
    '[&_[data-slot=file]]:!border-error [&_input]:!border-error [&_select]:!border-error [&_textarea]:!border-error',
  requiredStar: 'text-red-700',
  hint: 'mt-1.5 text-[12.5px] text-[#64748B]',
  error: 'mt-1.5 text-[12.5px] font-medium text-red-700',
} as const;

export const RADIO_CARDS_CLASSES =
  'grid grid-cols-[repeat(auto-fit,minmax(120px,1fr))] gap-2 [&_input]:m-0 [&_input]:size-4 [&_input]:accent-primary [&_label]:flex [&_label]:min-h-[44px] [&_label]:cursor-pointer [&_label]:items-center [&_label]:gap-2.5 [&_label]:rounded-[11px] [&_label]:border-[1.5px] [&_label]:border-[#E8EDF4] [&_label]:px-3 [&_label]:py-2.5 [&_label]:text-[13.5px] [&_label]:font-semibold [&_label:has(input:checked)]:border-primary [&_label:has(input:checked)]:bg-blue-50';

export const CHECK_CARD_CLASSES =
  'mt-3 flex cursor-pointer items-start gap-3 rounded-[11px] border-[1.5px] border-[#E8EDF4] px-3.5 py-3 text-[13.5px] has-[input:checked]:border-primary has-[input:checked]:bg-blue-50 [&_input]:mt-0.5 [&_input]:size-4 [&_input]:shrink-0 [&_input]:accent-primary';

export const FILE_BOX = {
  base: 'relative flex cursor-pointer items-center gap-3 rounded-[11px] border-[1.5px] border-dashed border-slate-300 px-3.5 py-3 [&_input]:absolute [&_input]:size-px [&_input]:opacity-0 [&_svg]:size-5 [&_svg]:shrink-0 [&_svg]:text-[#1D4FD8]',
  invalid: 'border-error',
  name: 'text-[13.5px] font-semibold',
} as const;

/** A phone number with its +91 prefix. */
export const PHONE_INPUT = {
  wrap: 'flex items-stretch gap-2',
  prefix:
    'flex min-w-[42px] select-none items-center justify-center rounded-[11px] border-[1.5px] border-[#E8EDF4] bg-slate-100 px-3 text-[14px] text-[#5C6779]',
} as const;

// ── Alerts ────────────────────────────────────────────────────────────────

export const ALERT = {
  base: 'mb-3.5 flex gap-2.5 rounded-[12px] border px-3.5 py-3 text-[13.5px] [&_svg]:mt-px [&_svg]:size-[18px] [&_svg]:shrink-0',
  amber: 'border-orange-200 bg-orange-50 text-amber-800',
  red: 'border-red-200 bg-red-50 text-red-700',
  blue: 'border-blue-100 bg-blue-50 text-[#1D4FD8]',
} as const;

// ── Menus ─────────────────────────────────────────────────────────────────

export const MENU = {
  base: 'z-[60] w-[260px] rounded-[14px] border border-[#E8EDF4] bg-white p-1.5 shadow-[0_18px_50px_-14px_rgba(11,30,75,0.35)] [&_button]:flex [&_button]:w-full [&_button]:items-center [&_button]:gap-2.5 [&_button]:rounded-[10px] [&_button]:px-2.5 [&_button]:py-[9px] [&_button]:text-left [&_button]:text-[13.5px] [&_button]:font-medium [&_button:disabled]:cursor-default [&_button:disabled]:text-[#64748B] [&_button:hover:enabled]:bg-slate-100 [&_button_svg]:size-4 [&_button_svg]:shrink-0',
  heading:
    'px-2.5 pb-1 pt-2 text-[11px] font-bold uppercase tracking-[0.09em] text-[#64748B]',
  separator: 'mx-1.5 my-1 h-px bg-[#E8EDF4]',
  danger: '!text-red-700',
} as const;

export const SUGGESTIONS = {
  wrap: 'relative',
  list: 'absolute left-0 right-0 top-[calc(100%+4px)] z-[5] m-0 max-h-[260px] list-none overflow-y-auto rounded-[12px] border border-[#E8EDF4] bg-white p-1.5 shadow-[0_18px_40px_-14px_rgba(11,30,75,0.3)] [&_li]:flex [&_li]:cursor-pointer [&_li]:items-center [&_li]:gap-2 [&_li]:rounded-[9px] [&_li]:px-2.5 [&_li]:py-[9px] [&_li]:text-[13.5px] [&_li:focus]:bg-blue-50 [&_li:focus]:outline-none [&_li:hover]:bg-blue-50 [&_svg]:size-[15px] [&_svg]:shrink-0 [&_svg]:text-[#64748B]',
  empty: '!cursor-default !text-[#64748B] hover:!bg-transparent',
} as const;
