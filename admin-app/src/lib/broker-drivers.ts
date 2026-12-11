import { differenceInCalendarDays, differenceInYears } from 'date-fns';

import type { Tone } from '@/data/fleet-owners-data';
import { formatDateTime } from '@/lib/loadsmart-ops/format';
import type {
  BrokerDriverDetail,
  BrokerDriverLicenceState,
  BrokerDriverListItem,
  BrokerDriverStatus,
} from '@/types/loadsmart-ops';

type TagView = { label: string; tone: Tone };

export const DRIVER_STATUS: Record<BrokerDriverStatus, TagView> = {
  active: { label: 'Active', tone: 'green' },
  inactive: { label: 'Inactive', tone: 'muted' },
};

export const LICENCE_STATE: Record<BrokerDriverLicenceState, TagView> = {
  verified: { label: 'Verified on Sarathi', tone: 'green' },
  manual: { label: 'Verified manually', tone: 'blue' },
  expired: { label: 'Licence expired', tone: 'red' },
  failed: { label: 'Sarathi check failed', tone: 'red' },
  unavailable: { label: 'Sarathi unavailable', tone: 'amber' },
  not_checked: { label: 'Not checked', tone: 'muted' },
};

export const MIN_DRIVER_AGE = 18;

/** The newest date of birth allowed: exactly MIN_DRIVER_AGE years ago. */
export const latestDateOfBirth = () => {
  const d = new Date();
  d.setFullYear(d.getFullYear() - MIN_DRIVER_AGE);
  return d.toISOString().slice(0, 10);
};

/** "Valid till 12 Mar 2031", with a warning tone inside 30 days. */
export function licenceValidity(
  d: Pick<BrokerDriverListItem, 'licence'>
): TagView | null {
  const until = d.licence.validUntil;
  if (!until) return null;
  const days = differenceInCalendarDays(new Date(until), new Date());
  const date = formatDateTime(until, 'd MMM yyyy');
  if (days < 0) return { label: `Expired ${date}`, tone: 'red' };
  if (days <= 30) return { label: `Expires ${date}`, tone: 'amber' };
  return { label: `Valid till ${date}`, tone: 'muted' };
}

/** "Transport (HGMV)" / "LMV" — what Sarathi returned. */
export const licenceClassLabel = (d: Pick<BrokerDriverListItem, 'licence'>) =>
  [d.licence.transportClass, d.licence.licenseClass]
    .filter(Boolean)
    .join(' · ') || null;

/** "34 yrs · 12 Mar 1991". */
export const dateOfBirthLabel = (dob: string | null) =>
  dob
    ? `${differenceInYears(new Date(), new Date(dob))} yrs · ${formatDateTime(dob, 'd MMM yyyy')}`
    : '—';

export const routeLabel = (l: BrokerDriverDetail['loads'][number]) =>
  l.fromCity || l.toCity ? `${l.fromCity ?? '—'} → ${l.toCity ?? '—'}` : '—';

/** "payment" → "Payment", "in_transit" → "In transit". */
export const loadStatusLabel = (status: string) =>
  status.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());
