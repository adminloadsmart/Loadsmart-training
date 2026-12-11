const SUNDAY = 0;

const toUtcDate = (isoDate: string) => new Date(`${isoDate}T00:00:00Z`);

/** True when an ISO date (YYYY-MM-DD) falls on a Sunday. */
export const isSunday = (isoDate: string) =>
  toUtcDate(isoDate).getUTCDay() === SUNDAY;

/** Formats an ISO date (YYYY-MM-DD) as e.g. "18 Sep". */
export const formatShortDate = (isoDate: string) =>
  toUtcDate(isoDate).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  });

const IST = 'Asia/Kolkata';

/** Formats an ISO date-time as its IST date and time, e.g. ["18 Sep", "1:30 pm"]. */
export const formatDateTimeParts = (isoDateTime: string): [string, string] => {
  const date = new Date(isoDateTime);
  return [
    date.toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      timeZone: IST,
    }),
    date.toLocaleTimeString('en-IN', {
      hour: 'numeric',
      minute: '2-digit',
      timeZone: IST,
    }),
  ];
};

/** Today's local date as YYYY-MM-DD (a date input's value). */
export const todayIso = () => {
  const now = new Date();
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
};

/** "27 Nov 2026, 1:18 pm IST" — an ISO date-time read in IST. Returns the input unchanged when
 *  it isn't a date. */
export const formatIstDateTime = (isoDateTime: string) => {
  const date = new Date(isoDateTime);
  if (Number.isNaN(date.getTime())) return isoDateTime;
  const day = date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: IST,
  });
  const time = date.toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    timeZone: IST,
  });
  return `${day}, ${time} IST`;
};

const ISO_DATE_TIME =
  /\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})?/g;

/** Rewrites every raw ISO timestamp inside free text ("Reused the check from
 *  2026-11-27T07:48:09.825Z") as readable IST. */
export const humanizeIsoTimestamps = (text: string) =>
  text.replace(ISO_DATE_TIME, (match) => formatIstDateTime(match));

/** Today in IST as YYYY-MM-DD — the backend judges licence and paper expiry on the IST date. */
export const todayIstIso = () =>
  new Intl.DateTimeFormat('en-CA', { timeZone: IST }).format(new Date());

/** A stored date as the IST day for a date input (YYYY-MM-DD). A plain date is kept; a timestamp
 *  is read in IST, so "2027-05-29T18:30:00Z" is 30 May, not 29 (UTC). Null when not a date. */
export const istDayOf = (value: string | null | undefined): string | null => {
  if (!value) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat('en-CA', { timeZone: IST }).format(date);
};

/** An IST day (YYYY-MM-DD) as "30 May 2027". */
export const formatIstDay = (isoDay: string) =>
  toUtcDate(isoDay).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
