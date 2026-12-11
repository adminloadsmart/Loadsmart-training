import type {
  LaneMargin,
  StageMedian,
  TopShipper,
  AnalyticsPeriod,
} from '@/types/components/analytics';

export const ANALYTICS_PAGE = {
  title: 'Analytics',
  crumb: 'Loads, margin and cash across the platform',
} as const;

export const ANALYTICS_PERIOD_TABS = [
  { id: 'today', label: 'Today' },
  { id: '7d', label: '7 days' },
  { id: '30d', label: '30 days' },
  { id: 'quarter', label: 'This quarter' },
] as const satisfies ReadonlyArray<{ id: AnalyticsPeriod; label: string }>;

export const DEFAULT_ANALYTICS_PERIOD: AnalyticsPeriod = '30d';

export const ANALYTICS_COPY = {
  loadsPerDay: {
    title: 'Loads posted per day',
    note: 'Lighter bars are Sundays',
  },
  funnel: { title: 'Load funnel', note: 'Loads posted in the period' },
  stages: { title: 'Median time at each stage' },
  lanes: { title: 'Margin by lane', note: 'Top 5 lanes' },
  money: { title: 'Money position', receivablesLabel: 'Receivables by age' },
  shippers: { title: 'Top shippers', note: 'By loads posted' },
} as const;

export const STAGE_TABLE_HEADERS = ['Stage', 'Team', 'Median'];
export const LANE_TABLE_HEADERS = [
  'Lane',
  'Loads',
  'Avg shipper price',
  'Margin',
];
export const SHIPPER_TABLE_HEADERS = [
  'Shipper',
  'Loads',
  'Placed',
  'Billed',
  'Margin',
  'Days to pay',
];

type SortAccessors<T> = Readonly<Record<string, (row: T) => string | number>>;

export const STAGE_SORT_ACCESSORS: SortAccessors<StageMedian> = {
  Stage: (row) => row.stage,
  Team: (row) => row.team,
  Median: (row) => row.medianMinutes,
};

export const LANE_SORT_ACCESSORS: SortAccessors<LaneMargin> = {
  Lane: (row) => row.lane,
  Loads: (row) => row.loads,
  'Avg shipper price': (row) => row.avgShipperPriceValue,
  Margin: (row) => row.marginPercent,
};

export const SHIPPER_SORT_ACCESSORS: SortAccessors<TopShipper> = {
  Shipper: (row) => row.shipper,
  Loads: (row) => row.loads,
  Placed: (row) => row.placedPercent,
  Billed: (row) => row.billedValue,
  Margin: (row) => row.marginPercent,
  'Days to pay': (row) => row.daysToPay,
};
