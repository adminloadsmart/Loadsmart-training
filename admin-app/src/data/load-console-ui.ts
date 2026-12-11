import type {
  LoadBoardRowActionVariant,
  LoadBoardTabDefinition,
} from '@/types/components/load-console';
import type { PipTone } from '@/types/load-console';

export const PIP_COLORS: Record<PipTone, string> = {
  blue: 'bg-blue-50 text-blue-700',
  green: 'bg-green-50 text-green-700',
  amber: 'bg-amber-50 text-amber-700',
  red: 'bg-red-50 text-red-600',
  orange: 'bg-orange-50 text-orange-700',
  teal: 'bg-teal-50 text-teal-700',
  muted: 'bg-muted text-muted-foreground',
};

export const PIP_DOTS: Record<PipTone, string> = {
  blue: 'bg-primary',
  green: 'bg-success',
  amber: 'bg-warning',
  red: 'bg-error',
  orange: 'bg-accent',
  teal: 'bg-tertiary',
  muted: 'bg-muted-foreground',
};

export const PIP_BORDERS: Record<PipTone, string> = {
  blue: 'border-blue-300',
  green: 'border-green-300',
  amber: 'border-amber-300',
  red: 'border-red-300',
  orange: 'border-orange-300',
  teal: 'border-teal-300',
  muted: 'border-border',
};

export const EXECUTION_STAGE_LABELS: Record<
  string,
  { label: string; tone: PipTone }
> = {
  settled: { label: 'Settled & Closed', tone: 'green' },
  pod: { label: 'e-POD received', tone: 'green' },
  transit: { label: 'In Transit', tone: 'blue' },
  placed: { label: 'Truck Placed', tone: 'teal' },
  loading: { label: 'Loading Confirmed', tone: 'teal' },
  reached: { label: 'Reached Delivery', tone: 'teal' },
};

export const EXECUTION_STAGE_KEYS = [
  'placed',
  'loading',
  'transit',
  'reached',
  'pod',
  'settled',
] as const;

export const LOAD_BOARD_TABS: LoadBoardTabDefinition[] = [
  { key: 'all', label: 'All' },
  { key: 'topub', label: 'To Publish' },
  { key: 'source', label: 'Bidding' },
  { key: 'quoted', label: 'Quoted' },
  { key: 'won', label: 'Confirmed' },
  { key: 'lost', label: 'Declined' },
];

export const LOAD_BOARD_PAGE_SIZE = 10;

export const LOAD_BOARD_TABLE_HEADERS = [
  'Leg',
  'Shipper',
  'Route',
  'Tonnage',
  'They Pay',
  'Published',
  'Our Cut',
  'Bids',
  'Carrier',
  'Quote',
  'Action',
];

export const LOAD_BOARD_STAT_TILES: Array<{
  id: 'topub' | 'openBids' | 'quoted';
  label: string;
  color: string;
}> = [
  { id: 'topub', label: 'To Price and Publish', color: 'text-amber-500' },
  { id: 'openBids', label: 'Open Bids', color: 'text-teal-600' },
  {
    id: 'quoted',
    label: 'Quotes Awaiting Shipper',
    color: 'text-orange-500',
  },
];

export const LOAD_BOARD_ROW_ACTION_CLASSES: Record<
  LoadBoardRowActionVariant,
  string
> = {
  cta: 'bg-brand-orange text-brand-orange-foreground hover:bg-brand-orange/90',
  pri: 'bg-primary text-primary-foreground hover:bg-primary/90',
  line: 'border border-border bg-transparent text-foreground hover:bg-muted',
};

export const LEG_CTA: Record<string, string> = {
  placed: 'Confirm Truck Placed',
  loading: 'Confirm Loading',
  transit: 'Start Transit · Release Advance',
  reached: 'Mark Reached Delivery',
  pod: 'Accept the e-POD',
  settled: 'Pay Balance and Close',
};

export const NOTIFICATION_DOT_CLASSES: Record<string, string> = {
  bid: 'bg-blue-500',
};
