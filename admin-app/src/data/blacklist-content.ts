import type { PipTone } from '@/types/common';
import type {
  BlacklistCatch,
  BlacklistPartyType,
} from '@/types/blacklist';

export const BLACKLIST_PAGE = {
  title: 'Blacklist',
  crumb: 'Shippers, brokers, drivers and trucks Loadsmart will not work with again',
} as const;

export const BLACKLIST_TYPE_META: Record<
  BlacklistPartyType,
  { label: string; plural: string; tone: PipTone; blocks: string }
> = {
  shipper: {
    label: 'Shipper',
    plural: 'Shippers',
    tone: 'blue',
    blocks: 'Cannot sign up again or have loads posted for them',
  },
  broker: {
    label: 'Broker',
    plural: 'Brokers',
    tone: 'purple',
    blocks: 'Cannot sign up again, bid or be placed on a load',
  },
  driver: {
    label: 'Driver',
    plural: 'Drivers',
    tone: 'teal',
    blocks: 'Cannot be named on a load',
  },
  truck: {
    label: 'Truck',
    plural: 'Trucks',
    tone: 'orange',
    blocks: 'Cannot be assigned to any load, through any broker',
  },
};

export const BLACKLIST_TYPE_TABS = [
  { id: 'all', label: 'All' },
  { id: 'shipper', label: 'Shippers' },
  { id: 'broker', label: 'Brokers' },
  { id: 'driver', label: 'Drivers' },
  { id: 'truck', label: 'Trucks' },
] as const;

export const BLACKLIST_STATUS_TABS = [
  { id: 'blacklisted', label: 'Blacklisted' },
  { id: 'lifted', label: 'Lifted' },
] as const;

export const BLACKLIST_TABLE_HEADERS = [
  'Who',
  'Matched on',
  'Reason',
  'Stopped',
  'Blacklisted by',
  'Status',
];
export const BLACKLIST_TABLE_COLUMN_WIDTHS = [
  '25%',
  '21%',
  '23%',
  '8%',
  '12%',
  '11%',
];

export const CATCH_WHERE_LABEL: Record<BlacklistCatch['where'], string> = {
  signup: 'Sign-up stopped at Approval',
  post_load: 'Load posting stopped',
  bid: 'Bid stopped in Placement',
  truck: 'Truck stopped in Placement',
  driver: 'Driver stopped in Placement',
};

export const MATCHED_ON_LABEL: Record<BlacklistCatch['matchedOn'], string> = {
  gstin: 'GST',
  pan: 'PAN',
  phone: 'Phone',
  dl: 'DL',
  vehicle: 'Truck',
};

export const BLACKLIST_COPY = {
  listTitle: 'Blacklist',
  listSubtitle:
    'Matched on GST, PAN, phone, DL and truck number, so a new name does not get them back in.',
  add: '+ Blacklist someone',
  search: 'Search name, GST, PAN, phone, DL or truck',
  emptyTitle: 'Nobody here',
  emptyDescription: 'Blacklisted parties show up here.',
  footnote:
    'Only Super Admin can blacklist or lift. Someone on a load from Truck Assigned until Closed cannot be blacklisted until that load closes.',
  // Drawer
  drawerTitle: 'Blacklist someone',
  drawerSubtitle: 'Only Super Admin can do this. It applies straight away.',
  who: 'Who is it?',
  pick: (label: string) => `Pick the ${label.toLowerCase()}`,
  truckNumber: 'Truck number',
  truckPlaceholder: 'PB 10 AB 1234',
  truckHint: 'As on the RC. Spaces do not matter.',
  truckChecking: 'Checking open loads…',
  truckClear: 'Not on any open load.',
  matchTitle: 'We will match on',
  matchNote: 'Anyone signing up, bidding or being named with one of these is stopped.',
  openTitle: (n: number) =>
    `On ${n} open load${n === 1 ? '' : 's'}, so you cannot blacklist yet`,
  openNote:
    'Blacklisting is blocked from Truck Assigned until the load is Closed. Try again once these close.',
  reasonCode: 'Reason',
  reasonCodePlaceholder: 'Pick a reason',
  reason: 'What happened?',
  reasonPlaceholder: 'Say what happened, with load IDs if any. Teams will read this.',
  blocksTitle: 'What this stops',
  cancel: 'Cancel',
  submit: 'Blacklist',
  submitting: 'Blacklisting…',
  // Detail
  detailMatch: 'Matched on',
  detailReason: 'Reason',
  detailCatches: 'Stopped by a match',
  noCatches: 'No one has been stopped by this entry yet.',
  detailHistory: 'History',
  lift: 'Lift blacklist',
  liftTitle: (name: string) => `Lift the blacklist on ${name}?`,
  liftDescription:
    'They can sign up, be posted for or be placed again. Their earlier status comes back.',
  liftReason: 'Why is it being lifted?',
  liftConfirm: 'Lift',
  lifting: 'Lifting…',
  errors: {
    party: 'Pick who to blacklist.',
    truck: 'Enter a valid truck number, like PB 10 AB 1234.',
    reasonCode: 'Pick a reason.',
    reason: 'Say what happened.',
    liftReason: 'Say why it is being lifted.',
  },
} as const;
