import {
  NEXT_ACTION_LABELS,
  PAYMENT_STATUS_PILL,
  TRACKING_TAG_PILL,
} from '@/data/tracking-console';
import { downloadCsv } from '@/lib/csv';
import type { TrackingLoad } from '@/types/components/tracking';

const HEADERS = [
  'LR / Load ID',
  'Load code',
  'Shipper',
  'From',
  'To',
  'Truck',
  'Carrier',
  'Tracking',
  'Stage',
  'Destination',
  'Deliver by',
  'Timing',
  'Payment',
  'Next action',
];

/** Downloads the tracking table as a CSV. */
export const exportTrackingLoads = (rows: TrackingLoad[]) =>
  downloadCsv(
    'tracking-loads.csv',
    HEADERS,
    rows.map((row) => [
      row.loadNo,
      row.code,
      row.shipper,
      row.from,
      row.to,
      row.vehicleNo,
      row.broker,
      row.trackingTag ? TRACKING_TAG_PILL[row.trackingTag].label : '',
      row.milestone.label,
      row.location?.destination ?? row.to,
      row.location?.deliverByAt ?? '',
      row.location?.timing === 'delayed'
        ? 'Delayed'
        : row.location?.timing === 'on_time'
          ? 'On time'
          : '',
      row.paymentStatus ? PAYMENT_STATUS_PILL[row.paymentStatus].label : '',
      row.nextAction ? NEXT_ACTION_LABELS[row.nextAction] : '',
    ])
  );
