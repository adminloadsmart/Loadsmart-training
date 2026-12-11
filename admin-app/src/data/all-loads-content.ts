import type { PipTone } from '@/types/common';
import type {
  AllLoadsRow,
  AllLoadsView,
  LoadAlertKind,
  LoadPaymentState,
  LoadPhase,
  LoadRoute,
  LoadStageDef,
  LoadStageNumber,
  MoneyNoteTone,
} from '@/types/components/all-loads';

export const ALL_LOADS_PAGE = {
  title: 'All Loads',
  crumb: 'Every load, whichever team holds it · read only',
  searchPlaceholder: 'Search load, LR, truck, driver or shipper',
  exportLabel: 'Export CSV',
  openFilters: 'Open Filters',
  countLabel: (shown: number, total: number) => `${shown} of ${total} loads`,
  footnote:
    'Closed only when the shipper and carrier ledgers are both settled.',
  emptyTitle: 'No loads found',
  emptyDescription: 'Try other filters or a different search.',
  exportFilename: 'all-loads.csv',
  internal: 'Internal',
  noFreight: 'No freight · own fleet',
  shipperPrefix: 'S:',
  carrierPrefix: 'C:',
  margin: 'Margin',
  estMargin: 'Est. Margin',
  advance: 'Adv',
  balance: 'Bal',
  callDriver: (name: string) => `Call ${name}`,
  awaitingTruck: 'Awaiting truck',
} as const;

export const ALL_LOADS_PAGE_SIZE = 10;

// ── Stages ───────────────────────────────────────────────────────────────

export const LOAD_STAGES: readonly LoadStageDef[] = [
  { stage: 1, label: 'Created', phase: 'sourcing' },
  { stage: 2, label: 'Bids Received', phase: 'sourcing' },
  { stage: 3, label: 'Truck Assigned', phase: 'sourcing' },
  { stage: 4, label: 'In Transit for Loading', phase: 'execution' },
  { stage: 5, label: 'Reached Loading Point', phase: 'execution' },
  { stage: 6, label: 'Loaded', phase: 'execution' },
  { stage: 7, label: 'In Transit for Unloading', phase: 'execution' },
  { stage: 8, label: 'Reached Unloading Point', phase: 'execution' },
  { stage: 9, label: 'Delivered without Issues', phase: 'delivery' },
  { stage: 10, label: 'Delivered with Issues', phase: 'delivery' },
  { stage: 11, label: 'Invoice Generated', phase: 'money' },
  { stage: 12, label: 'Payment', phase: 'money' },
  { stage: 13, label: 'Closed', phase: 'closed' },
];

export const TOTAL_LOAD_STAGES = LOAD_STAGES.length;

export const LOAD_PHASE_LABELS: Record<LoadPhase, string> = {
  sourcing: 'Sourcing',
  execution: 'Execution',
  delivery: 'Delivery',
  money: 'Money',
  closed: 'Closed',
};

export const LOAD_PHASE_TONES: Record<LoadPhase, PipTone> = {
  sourcing: 'amber',
  execution: 'blue',
  delivery: 'green',
  money: 'teal',
  closed: 'muted',
};

// Stage 10 is the one branch: it reads as a problem, not a delivery.
export const ISSUE_STAGE: LoadStageNumber = 10;

export const STAGE_PROGRESS_CLASSES: Record<PipTone, string> = {
  blue: 'bg-primary',
  green: 'bg-success',
  amber: 'bg-warning',
  red: 'bg-error',
  orange: 'bg-orange-500',
  teal: 'bg-teal-500',
  purple: 'bg-purple-500',
  muted: 'bg-muted-foreground/50',
};

// ── Views, routes, alerts (filter panel) ─────────────────────────────────

export const ALL_LOADS_VIEW_ALL: AllLoadsView = 'all';
export const DEFAULT_ALL_LOADS_VIEW: AllLoadsView = 'live';

// Live = anything still moving or unresolved; Delivered · Unsettled = clean
// delivery whose money is still open.
export const ALL_LOADS_VIEWS: readonly {
  id: AllLoadsView;
  label: string;
  stages: readonly LoadStageNumber[];
}[] = [
  { id: 'all', label: 'All Loads', stages: [] },
  { id: 'live', label: 'Live', stages: [1, 2, 3, 4, 5, 6, 7, 8, 10] },
  { id: 'sourcing', label: 'Sourcing', stages: [1, 2, 3] },
  { id: 'execution', label: 'Execution', stages: [4, 5, 6, 7, 8] },
  {
    id: 'delivered_unsettled',
    label: 'Delivered · Unsettled',
    stages: [9, 11, 12],
  },
  { id: 'issues', label: 'With Issues', stages: [10] },
  { id: 'closed', label: 'Closed', stages: [13] },
];

export const LOAD_ROUTE_LABELS: Record<LoadRoute, string> = {
  loadsmart: 'Loadsmart Load',
  own_transporter: 'Own Transporter',
  indent: 'Indent',
  own_fleet: 'Own Fleet',
};

export const LOAD_ROUTE_TONES: Record<LoadRoute, PipTone> = {
  loadsmart: 'blue',
  own_transporter: 'purple',
  indent: 'teal',
  own_fleet: 'amber',
};

export const LOAD_ALERT_LABELS: Record<LoadAlertKind, string> = {
  delayed: 'Delayed',
  detention: 'Detention Detected',
  hold_pod: 'Hold on POD',
};

export const ALL_LOADS_FILTER_FIELDS = {
  view: 'view',
  stage: 'stage',
  route: 'route',
  alert: 'alert',
} as const;

export const ALL_LOADS_FILTER_SECTIONS_COPY = {
  views: 'Views',
  stages: 'Stages',
  route: 'Route',
  alerts: 'Alerts',
} as const;

export const DEFAULT_ALL_LOADS_FILTERS = {
  [ALL_LOADS_FILTER_FIELDS.view]: [DEFAULT_ALL_LOADS_VIEW],
};

// ── Table ────────────────────────────────────────────────────────────────

export const ALL_LOADS_TABLE_HEADERS = [
  'Load',
  'Loading',
  'Transporter',
  'Stage',
  'Truck',
  'Payment',
  'Money (Shipper / Carrier / Margin)',
];

export const ALL_LOADS_COLUMN_WIDTHS = [
  '220px',
  '110px',
  '170px',
  '230px',
  '190px',
  '110px',
  '280px',
] as const;

export const ALL_LOADS_SORT_ACCESSORS: Readonly<
  Record<string, (row: AllLoadsRow) => string | number>
> = {
  Load: (row) => row.loadNo,
  Created: (row) => row.createdAt,
  Transporter: (row) => LOAD_ROUTE_LABELS[row.route],
  Stage: (row) => row.stage,
  'Money (Shipper / Carrier / Margin)': (row) => row.money?.shipper.amount ?? 0,
};

export const MONEY_NOTE_CLASSES: Record<MoneyNoteTone, string> = {
  success: 'text-success',
  danger: 'text-error',
  warning: 'text-warning',
  muted: 'text-muted-foreground',
};

export const PAYMENT_DOT_CLASSES: Record<LoadPaymentState, string> = {
  paid: 'bg-success',
  due: 'bg-warning',
  pending: 'bg-muted-foreground/40',
};

export const PAYMENT_STATE_LABELS: Record<LoadPaymentState, string> = {
  paid: 'Paid',
  due: 'Due',
  pending: 'Pending',
};

export const MARGIN_BOX_CLASSES = {
  settled: 'bg-green-50 text-green-800 ring-green-200',
  estimated: 'bg-amber-50 text-amber-900 ring-amber-200',
} as const;

export const ROUTE_FILTER_ORDER: readonly LoadRoute[] = [
  'loadsmart',
  'own_transporter',
  'indent',
  'own_fleet',
];

export const ALERT_FILTER_ORDER: readonly LoadAlertKind[] = [
  'delayed',
  'detention',
  'hold_pod',
];
