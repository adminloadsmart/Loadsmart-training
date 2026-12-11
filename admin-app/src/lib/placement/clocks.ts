const DATE_TIME = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
  hour12: true,
  timeZone: 'Asia/Kolkata',
});

/** "1 Dec · 08:36 pm", India time. */
export function placementDateTime(at: string | null): string {
  if (!at) return '—';
  const parts = DATE_TIME.formatToParts(new Date(at));
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((item) => item.type === type)?.value ?? '';
  return `${part('day')} ${part('month')} · ${part('hour')}:${part('minute')} ${part('dayPeriod').toLowerCase()}`;
}

/** ₹41,000 — null as an em dash. */
export function rupees(amount: number | null | undefined): string {
  return amount === null || amount === undefined
    ? '—'
    : `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

const IST_PARTS = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
  timeZone: 'Asia/Kolkata',
});

function istParts(at: string) {
  const parts = IST_PARTS.formatToParts(new Date(at));
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((item) => item.type === type)?.value ?? '';
  return {
    day: `${part('day')} ${part('month')}`,
    time: `${part('hour')}:${part('minute')}${' '}${part('dayPeriod').toLowerCase()}`,
  };
}

/** The prototype's clock: "7 Dec, 4:30 pm" (IST). */
export function istDateTime(at: string | null): string {
  if (!at) return '—';
  const { day, time } = istParts(at);
  return `${day}, ${time}`;
}

/** "7 Dec" (IST). */
export function istDay(at: string | null): string {
  return at ? istParts(at).day : '—';
}

/** "4:30 pm" (IST). */
export function istTime(at: string | null): string {
  return at ? istParts(at).time : '—';
}

const IST_PARTS_WITH_YEAR = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
  timeZone: 'Asia/Kolkata',
});

/** "9 Dec 2026, 5:57 pm" (IST) — istDateTime with the year, for a memo's delivery and expiry
 *  clocks, where the gap to "now" can cross a year boundary. */
export function istDateTimeFull(at: string | null): string {
  if (!at) return '—';
  const parts = IST_PARTS_WITH_YEAR.formatToParts(new Date(at));
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((item) => item.type === type)?.value ?? '';
  return `${part('day')} ${part('month')} ${part('year')}, ${part('hour')}:${part('minute')} ${part('dayPeriod').toLowerCase()}`;
}

/** "32 m ago", "2 h 10 m ago", or the date once it's more than a day. */
export function ago(at: string | null, now: Date): string {
  if (!at) return '—';
  const minutes = Math.round((now.getTime() - new Date(at).getTime()) / 60_000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} m ago`;
  if (minutes < 1440) {
    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;
    return `${hours} h${rest ? ` ${rest} m` : ''} ago`;
  }
  return istDateTime(at);
}
