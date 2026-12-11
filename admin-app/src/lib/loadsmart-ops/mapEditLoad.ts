import type {
  EditLoadField,
  EditLoadValues,
  TruckBody,
} from '@/types/components/tracking';
import type { LoadPanelResponse } from '@/types/loadsmart-ops';

const field = (address: unknown, key: string): string => {
  if (!address || typeof address !== 'object') return '';
  const value = (address as Record<string, unknown>)[key];
  return typeof value === 'string' ? value : '';
};

/** First non-empty value among the address keys the API uses for an area. */
const area = (address: unknown) =>
  field(address, 'areaLocality') ||
  field(address, 'addressLine1') ||
  field(address, 'label') ||
  field(address, 'location') ||
  field(address, 'title') ||
  field(address, 'addressLine') ||
  field(address, 'line1');

/** ISO → `YYYY-MM-DDTHH:mm` in local time, for a `datetime-local` input. */
function toLocalDateTime(iso: string | null | undefined) {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const offset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

const bodyFrom = (address: unknown): TruckBody | '' => {
  const value = field(address, 'truckBody') || field(address, 'body');
  return value === 'open' || value === 'closed' || value === 'multi-axle'
    ? value
    : '';
};

// Statuses from which a bid is accepted / a truck is on the load — after this
// only the areas and the drop receiver stay editable.
const OPEN_STATUSES = new Set(['created', 'posted', 'bids_received']);

/** True once a bid is accepted — most of the load is locked from then on. */
export const isEditLocked = (panel: LoadPanelResponse) =>
  !OPEN_STATUSES.has(panel.load.status);

/** The drop receiver can only change until the truck reaches the drop. */
const ARRIVED_STATUSES = new Set([
  'reached_unloading',
  'delivered_ok',
  'delivered_with_issues',
  'invoice_generated',
  'payment',
  'closed',
]);

export const canEditReceiver = (panel: LoadPanelResponse) =>
  !ARRIVED_STATUSES.has(panel.load.status);

/** The reporting time can change until the truck reaches the loading point. */
const TIME_EDITABLE_STATUSES = new Set([
  'created',
  'posted',
  'bids_received',
  'truck_assigned',
  'in_transit_loading',
]);

export const canEditPickupTime = (panel: LoadPanelResponse) =>
  TIME_EDITABLE_STATUSES.has(panel.load.status);

/** The pickup time must sit on the hour or half hour (backend rule). */
export const isHalfHourSlot = (localValue: string) => {
  const date = new Date(localValue);
  return (
    !Number.isNaN(date.getTime()) &&
    (date.getMinutes() === 0 || date.getMinutes() === 30)
  );
};

/** The Edit load form, pre-filled from the load panel. */
export function editLoadValuesFrom(panel: LoadPanelResponse): EditLoadValues {
  const { source, destination, loadingAt } = panel.load;
  return {
    pickupCity: field(source, 'city'),
    pickupArea: area(source),
    dropCity: field(destination, 'city'),
    dropArea: area(destination),
    pickupAt: toLocalDateTime(loadingAt),
    deliveryDate: '',
    truckBody: bodyFrom(source),
    receiverName: '',
    receiverPhone: '',
  };
}

export const changedEditFields = (
  initial: EditLoadValues,
  values: EditLoadValues
): EditLoadField[] =>
  (Object.keys(values) as EditLoadField[]).filter(
    (key) => values[key] !== initial[key]
  );

const BODY_LABELS: Record<TruckBody, string> = {
  open: 'Open body',
  closed: 'Closed body',
  'multi-axle': 'Multi-axle',
};

/** A value as the review card shows it. */
export function displayEditValue(
  key: EditLoadField,
  values: EditLoadValues
): string {
  const value = values[key];
  if (!value) return '—';
  if (key === 'truckBody') return BODY_LABELS[value as TruckBody];
  if (key === 'pickupAt' || key === 'deliveryDate') {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    return date.toLocaleString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      ...(key === 'pickupAt' && { hour: 'numeric', minute: '2-digit' }),
    });
  }
  return value;
}
