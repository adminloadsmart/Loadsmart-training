import {
  ALERT_FILTER_ORDER,
  ALL_LOADS_FILTER_FIELDS as F,
  ALL_LOADS_FILTER_SECTIONS_COPY as COPY,
  ALL_LOADS_VIEW_ALL,
  ALL_LOADS_VIEWS,
  ISSUE_STAGE,
  LOAD_ALERT_LABELS,
  LOAD_PHASE_LABELS,
  LOAD_PHASE_TONES,
  LOAD_ROUTE_LABELS,
  LOAD_STAGES,
  PAYMENT_STATE_LABELS,
  ROUTE_FILTER_ORDER,
  TOTAL_LOAD_STAGES,
} from '@/data/all-loads-content';
import type { CsvColumn } from '@/lib/export-csv';
import { matchesFilter } from '@/lib/filters';
import type { PipTone } from '@/types/common';
import type {
  CommonFilterSection,
  CommonFilterValues,
} from '@/types/components/admin';
import type {
  AllLoadsRow,
  LoadPhase,
  LoadStageNumber,
} from '@/types/components/all-loads';

export type StageMeta = {
  label: string;
  tone: PipTone;
  /** 0–100, how far along the 13 stages the load is. */
  progress: number;
};

export const getStageMeta = (stage: LoadStageNumber): StageMeta => {
  const def = LOAD_STAGES[stage - 1];
  return {
    label: def.label,
    tone: stage === ISSUE_STAGE ? 'red' : LOAD_PHASE_TONES[def.phase],
    progress: Math.round((stage / TOTAL_LOAD_STAGES) * 100),
  };
};

/** Margin in rupees and as a % of shipper freight; null when nothing to compare. */
export const getMargin = (row: AllLoadsRow) => {
  if (!row.money || !row.money.carrier.amount) return null;
  const amount = row.money.shipper.amount - row.money.carrier.amount;
  const percent = (amount / row.money.shipper.amount) * 100;
  return { amount, percent: percent.toFixed(1) };
};

const countBy = (
  rows: readonly AllLoadsRow[],
  test: (row: AllLoadsRow) => boolean
) => rows.filter(test).length;

const viewStages = (viewId: string) =>
  ALL_LOADS_VIEWS.find((view) => view.id === viewId)?.stages ?? [];

const PHASE_ORDER: readonly LoadPhase[] = [
  'sourcing',
  'execution',
  'delivery',
  'money',
  'closed',
];

/** Panel sections with live counts: Views, all 13 stages by phase, Route, Alerts. */
export function buildAllLoadsFilterSections(
  rows: readonly AllLoadsRow[]
): CommonFilterSection[] {
  return [
    {
      id: 'views',
      title: COPY.views,
      fields: [
        {
          id: F.view,
          label: '',
          type: 'list',
          options: ALL_LOADS_VIEWS.map((view) => ({
            value: view.id,
            label: view.label,
            count:
              view.id === ALL_LOADS_VIEW_ALL
                ? rows.length
                : countBy(rows, (row) => view.stages.includes(row.stage)),
          })),
        },
      ],
    },
    {
      id: 'stages',
      title: COPY.stages,
      fields: PHASE_ORDER.map((phase) => ({
        id: F.stage,
        label: LOAD_PHASE_LABELS[phase],
        type: 'checkbox' as const,
        options: LOAD_STAGES.filter((def) => def.phase === phase).map(
          (def) => ({
            value: String(def.stage),
            label: `${def.stage} · ${def.label}`,
            count: countBy(rows, (row) => row.stage === def.stage),
          })
        ),
      })),
    },
    {
      id: 'route',
      title: COPY.route,
      defaultOpen: false,
      fields: [
        {
          id: F.route,
          label: '',
          type: 'checkbox',
          options: ROUTE_FILTER_ORDER.map((route) => ({
            value: route,
            label: LOAD_ROUTE_LABELS[route],
            count: countBy(rows, (row) => row.route === route),
          })),
        },
      ],
    },
    {
      id: 'alerts',
      title: COPY.alerts,
      defaultOpen: false,
      fields: [
        {
          id: F.alert,
          label: '',
          type: 'checkbox',
          options: ALERT_FILTER_ORDER.map((kind) => ({
            value: kind,
            label: LOAD_ALERT_LABELS[kind],
            count: countBy(rows, (row) => row.alert?.kind === kind),
          })),
        },
      ],
    },
  ];
}

export function matchesAllLoadsFilters(
  row: AllLoadsRow,
  values: CommonFilterValues
): boolean {
  const view = values[F.view]?.[0];
  if (
    view &&
    view !== ALL_LOADS_VIEW_ALL &&
    !viewStages(view).includes(row.stage)
  )
    return false;
  return (
    matchesFilter(values, F.stage, String(row.stage)) &&
    matchesFilter(values, F.route, row.route) &&
    matchesFilter(values, F.alert, row.alert?.kind)
  );
}

export const matchesAllLoadsQuery = (row: AllLoadsRow, query: string) =>
  [
    row.loadNo,
    row.lrNo,
    row.shipper,
    row.customer,
    row.carrier,
    row.truckNo,
    row.driverName,
    row.driverPhone,
    row.from,
    row.to,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase()
    .includes(query);

export const ALL_LOADS_CSV_COLUMNS: readonly CsvColumn<AllLoadsRow>[] = [
  { header: 'Load ID', value: (row) => row.loadNo },
  { header: 'LR', value: (row) => row.lrNo ?? '' },
  { header: 'Shipper', value: (row) => row.shipper },
  { header: 'Customer', value: (row) => row.customer },
  { header: 'From', value: (row) => row.from },
  { header: 'To', value: (row) => row.to },
  { header: 'Created', value: (row) => row.createdAt },
  { header: 'Route', value: (row) => LOAD_ROUTE_LABELS[row.route] },
  { header: 'Transporter', value: (row) => row.carrier ?? '' },
  { header: 'Stage', value: (row) => getStageMeta(row.stage).label },
  { header: 'Alert', value: (row) => row.alert?.label ?? '' },
  { header: 'Truck', value: (row) => row.truckNo ?? '' },
  { header: 'Driver', value: (row) => row.driverName ?? '' },
  { header: 'Driver Phone', value: (row) => row.driverPhone ?? '' },
  {
    header: 'Advance',
    value: (row) =>
      row.payment ? PAYMENT_STATE_LABELS[row.payment.advance] : '',
  },
  {
    header: 'Balance',
    value: (row) =>
      row.payment?.balance ? PAYMENT_STATE_LABELS[row.payment.balance] : '',
  },
  {
    header: 'Shipper Freight',
    value: (row) => row.money?.shipper.amount ?? '',
  },
  {
    header: 'Carrier Freight',
    value: (row) => row.money?.carrier.amount || '',
  },
  { header: 'Margin', value: (row) => getMargin(row)?.amount ?? '' },
];
