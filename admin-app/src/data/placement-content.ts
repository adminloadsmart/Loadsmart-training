import type {
  PlacementBrokerResponseKind,
  PlacementCallOutcome,
  PlacementDetailTab,
  PlacementMemoStatus,
  PlacementQueueRow,
  PlacementResponseChannel,
  PlacementScope,
} from '@/types/components/placement';
import type { PipTone } from '@/types/common';
import type { LoadsmartBidEvent } from '@/types/loadsmart-ops';

export const PLACEMENT_PAGE = {
  title: 'Placement work queue',
  description:
    'Match brokers, collect bids and hand confirmed loads off to Tracking.',
  searchPlaceholder: 'Search by Load, shipper, route or truck',
  emptyTitle: 'No loads found',
  emptyDescription: 'Try another view or a different search.',
  footnote: 'Loads',
} as const;

export const PLACEMENT_PAGE_SIZE = 10;

/** The first four tabs split the desk: All loads = Without bids + With bids + Placed. The rest
 *  are filters across those stages, so a load can show in more than one of them. */
export const PLACEMENT_SCOPE_TABS = [
  {
    id: 'all',
    label: 'All loads',
    title:
      'Every load on the Placement desk — Without bids + With bids + Placed.',
  },
  {
    id: 'without_bids',
    label: 'Without bids',
    title: 'Not placed yet, and no broker has bid.',
  },
  {
    id: 'with_bids',
    label: 'With bids',
    title: 'Not placed yet, with at least one broker bid.',
  },
  {
    id: 'placed',
    label: 'Placed',
    title: 'A truck is confirmed for the load.',
  },
  {
    id: 'mine',
    label: 'My loads',
    title: 'Loads you have claimed, at any stage.',
  },
  {
    id: 'pickup_today',
    label: 'Pickup today',
    title: 'Loads reporting for pickup today, at any stage.',
  },
  {
    id: 'memo_sent',
    label: 'Memo sent',
    title: 'Load Memo sent to the shipper, waiting for them to accept.',
  },
  {
    id: 'memo_confirmed',
    label: 'Memo confirmed',
    title: 'The shipper accepted the Load Memo.',
  },
] as const satisfies ReadonlyArray<{
  id: PlacementScope;
  label: string;
  title: string;
}>;

export const PLACEMENT_SCOPE_COUNT_NOTE =
  'All loads = Without bids + With bids + Placed. My loads, Pickup today and the memo tabs are filters across those, so a load can be counted in more than one tab.';

export const PLACEMENT_TABLE_HEADERS = [
  'Load',
  'Shipper',
  'Route',
  'Reporting',
  'Truck type',
  'Expected price',
  'Brokers / bids',
  'Memo',
] as const;

export const PLACEMENT_COLUMN_WIDTHS = [
  '170px',
  '200px',
  '200px',
  '125px',
  '130px',
  '150px',
  '155px',
  '120px',
] as const;

export const PLACEMENT_SORT_ACCESSORS: Readonly<
  Record<string, (row: PlacementQueueRow) => string | number>
> = {
  Load: (row) => row.primaryLabel,
  Shipper: (row) => row.shipper,
  'Expected price': (row) => row.expectedPrice ?? 0,
};

export const PLACEMENT_DETAIL_TABS = [
  { id: 'sourcing', label: 'Sourcing' },
  { id: 'memo', label: 'Load Memo' },
  { id: 'calls', label: 'Call history' },
  { id: 'activity', label: 'Activity' },
] as const satisfies ReadonlyArray<{ id: PlacementDetailTab; label: string }>;

export const DEFAULT_PLACEMENT_DETAIL_TAB: PlacementDetailTab = 'sourcing';

export const PLACEMENT_MEMO_STATUS_PIPS: Record<
  PlacementMemoStatus,
  { label: string; tone: PipTone }
> = {
  not_sent: { label: 'Not sent', tone: 'muted' },
  sent: { label: 'Sent', tone: 'blue' },
  expired: { label: 'Expired', tone: 'red' },
  accepted: { label: 'Accepted', tone: 'green' },
};

export const PLACEMENT_RESPONSE_PIPS: Record<
  PlacementBrokerResponseKind,
  { label: string; tone: PipTone }
> = {
  bid: { label: 'Bid', tone: 'blue' },
  declined: { label: 'Declined', tone: 'red' },
  no_truck: { label: 'No truck', tone: 'amber' },
  call_back_later: { label: 'Call back later', tone: 'amber' },
  // Only ever a WhatsApp reply (Negotiate / Give rate tapped, rate not sent yet) — never offered
  // on the manual "Log bid" form, so it's not in PLACEMENT_RESPONSE_OPTIONS.
  negotiating: { label: 'Asked to negotiate', tone: 'amber' },
};

/** Loadsmart's side of a broker's bid history — what happened to Loadsmart's bid on it. */
export const LOADSMART_BID_EVENT_PIPS: Record<
  LoadsmartBidEvent,
  { label: string; tone: PipTone }
> = {
  sent_to_shipper: { label: 'Sent to shipper', tone: 'purple' },
  shipper_countered: { label: 'Shipper countered', tone: 'amber' },
  broker_countered: { label: 'Countered broker', tone: 'orange' },
  counter_accepted: { label: 'Counter accepted', tone: 'green' },
  counter_declined: { label: 'Counter declined', tone: 'muted' },
  shipper_rejected: { label: 'Shipper rejected', tone: 'red' },
  replaced: { label: 'Price replaced', tone: 'muted' },
  won: { label: 'Won', tone: 'green' },
  lost: { label: 'Lost', tone: 'red' },
};

export const PLACEMENT_CALL_OUTCOME_OPTIONS: ReadonlyArray<{
  value: PlacementCallOutcome;
  label: string;
}> = [
  { value: 'connected', label: 'Picked up' },
  { value: 'no_answer', label: 'No answer' },
  { value: 'busy', label: 'Busy' },
  { value: 'switched_off', label: 'Switched off' },
  { value: 'wrong_number', label: 'Wrong number' },
  { value: 'not_interested', label: 'Not interested' },
  { value: 'call_back_later', label: 'Call back later' },
];

export const PLACEMENT_CALL_OUTCOME_LABEL: Record<
  PlacementCallOutcome,
  string
> = Object.fromEntries(
  PLACEMENT_CALL_OUTCOME_OPTIONS.map((option) => [option.value, option.label])
) as Record<PlacementCallOutcome, string>;

export const PLACEMENT_CALL_OUTCOME_TONE: Record<
  PlacementCallOutcome,
  PipTone
> = {
  connected: 'green',
  no_answer: 'muted',
  busy: 'muted',
  switched_off: 'muted',
  wrong_number: 'red',
  not_interested: 'red',
  call_back_later: 'amber',
};

export const PLACEMENT_RESPONSE_OPTIONS: ReadonlyArray<{
  value: PlacementBrokerResponseKind;
  label: string;
}> = [
  { value: 'bid', label: 'Bid' },
  { value: 'declined', label: 'Declined' },
  { value: 'no_truck', label: 'No truck' },
  { value: 'call_back_later', label: 'Call back later' },
];

export const PLACEMENT_CHANNEL_OPTIONS: ReadonlyArray<{
  value: PlacementResponseChannel;
  label: string;
}> = [
  { value: 'manual_entry', label: 'Manual entry' },
  { value: 'phone', label: 'Phone call' },
  { value: 'whatsapp', label: 'WhatsApp' },
  { value: 'email', label: 'Email' },
];
