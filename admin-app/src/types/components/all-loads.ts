/** The 13 load stages (load-module spec, "The 13 stages"). */
export type LoadStageNumber =
  1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13;

export type LoadPhase =
  'sourcing' | 'execution' | 'delivery' | 'money' | 'closed';

export type LoadStageDef = {
  stage: LoadStageNumber;
  label: string;
  phase: LoadPhase;
};

export type LoadRoute =
  'loadsmart' | 'own_transporter' | 'indent' | 'own_fleet';

/** Quick views in the filter panel; `all` applies no view constraint. */
export type AllLoadsView =
  | 'all'
  | 'live'
  | 'sourcing'
  | 'execution'
  | 'delivered_unsettled'
  | 'issues'
  | 'closed';

export type LoadAlertKind = 'delayed' | 'detention' | 'hold_pod';

export type LoadPaymentState = 'paid' | 'due' | 'pending';

export type MoneyNoteTone = 'success' | 'danger' | 'warning' | 'muted';

export type LoadMoneyLine = {
  amount: number;
  note: string;
  noteTone: MoneyNoteTone;
};

export type AllLoadsRow = {
  id: string;
  /** Display load number, e.g. "LD-260409". */
  loadNo: string;
  lrNo?: string;
  shipper: string;
  /** The shipper's customer (consignee company). */
  customer: string;
  from: string;
  to: string;
  distanceKm: number;
  /** ISO date-time the load was posted. */
  createdAt: string;
  route: LoadRoute;
  /** Broker / transporter moving the truck; absent while sourcing. */
  carrier?: string;
  stage: LoadStageNumber;
  /** Short line under the stage, e.g. "ETA 18 Oct 10:00". */
  stageNote?: string;
  alert?: { kind: LoadAlertKind; label: string };
  truckNo?: string;
  truckType: string;
  driverName?: string;
  driverPhone?: string;
  /** Null on own-fleet trips — nothing is paid. */
  /** Only the carrier advance is on the list; the balance is added when known. */
  payment: { advance: LoadPaymentState; balance?: LoadPaymentState } | null;
  /** Null on own-fleet trips — no freight. */
  money: {
    shipper: LoadMoneyLine;
    carrier: LoadMoneyLine;
    /** True while the carrier rate or a claim is still open. */
    marginEstimated: boolean;
  } | null;
};

export type AllLoadsRowProps = {
  row: AllLoadsRow;
  onSelect: (row: AllLoadsRow) => void;
};

// ── Load detail ───────────────────────────────────────────────────────────

export type TimelineState = 'done' | 'current' | 'overdue' | 'upcoming';

export type TimelineStep = {
  id: string;
  label: string;
  detail?: string;
  state: TimelineState;
};

export type LoadFinancialRow = {
  id: string;
  label: string;
  value: string;
  tone?: 'danger';
};

export type LoadContact = {
  id: string;
  initials: string;
  name: string;
  role: string;
  phone: string;
};

export type LoadUpdateTone = 'primary' | 'warning' | 'success';

export type LoadUpdate = {
  id: string;
  text: string;
  meta: string;
  tone: LoadUpdateTone;
};

export type LoadDetail = {
  shipperName: string;
  truckSummary: string;
  movement: TimelineStep[];
  money: TimelineStep[];
  /** Rows grouped into sections separated by a divider. */
  financials: LoadFinancialRow[][];
  contacts: LoadContact[];
  updates: LoadUpdate[];
};

export type LoadTimelineProps = {
  title: string;
  steps: TimelineStep[];
  /** Per-state overrides; default to the All Loads timeline colors. */
  dotClasses?: Record<TimelineState, string>;
  labelClasses?: Record<TimelineState, string>;
};

export type LoadDetailSheetProps = {
  row: AllLoadsRow | null;
  onClose: () => void;
};
