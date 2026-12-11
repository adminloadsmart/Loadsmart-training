import { format } from 'date-fns';

const CRORE = 10_000_000;
const LAKH = 100_000;

/** "4 Mar · 2:05 pm", or "—" when `iso` is missing or unparseable. */
export function formatDateTime(
  iso: string | null | undefined,
  pattern = "d MMM '·' h:mm a"
): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return format(date, pattern);
}

/** "6 Dec, 11:48" — how the Tracking screens show a date and time. */
export const formatTrackingTime = (iso: string | null | undefined): string =>
  formatDateTime(iso, 'd MMM, HH:mm');

/** "98880 31002": a 10-digit mobile in two groups of five (anything else as it is). */
export function groupPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '').slice(-10);
  return digits.length === 10
    ? `${digits.slice(0, 5)} ${digits.slice(5)}`
    : phone;
}

/** ₹ amount in the Indian short form: ₹2.32 Cr, ₹14.85 L, ₹61,800. */
export function formatRupeesShort(value: number): string {
  if (value >= CRORE) return `₹${(value / CRORE).toFixed(2)} Cr`;
  if (value >= LAKH) return `₹${(value / LAKH).toFixed(2)} L`;
  return `₹${Math.round(value).toLocaleString('en-IN')}`;
}

/** ₹ amount with full Indian digit grouping: 114000 -> "₹1,14,000". */
export function formatRupees(value: number | null): string {
  return value === null ? '—' : `₹${Math.round(value).toLocaleString('en-IN')}`;
}

export function formatPercent(value: number | null): string {
  return value === null ? '—' : `${value}%`;
}

/** 3.2 -> "3 h 12 m", 0.5 -> "30 m", 40 -> "1.7 days". */
export function formatHours(hours: number | null): string {
  if (hours === null) return '—';
  if (hours >= 24) return `${(hours / 24).toFixed(1)} days`;
  const totalMinutes = Math.round(hours * 60);
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  if (h === 0) return `${m} m`;
  return m === 0 ? `${h} h` : `${h} h ${m} m`;
}

/** "Simran Kaur" -> "SK" (first letters of the first two words). */
export const initialsOf = (name: string): string =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');

/** "+91 98031 37608" -> "tel:+919803137608". */
export const toTelHref = (phone: string): string =>
  `tel:${phone.replace(/\s/g, '')}`;

/** "↑ 11% vs 371", or an empty string when there is nothing to compare. */
export function formatChange(
  changePercent: number | null,
  previous: number
): string {
  if (changePercent === null) return '';
  const arrow = changePercent >= 0 ? '↑' : '↓';
  return `${arrow} ${Math.abs(changePercent)}% vs ${previous}`;
}

/** "TMT Coils · 10 T · Bags" — the commodity, its weight and its packaging, as posted. Placement's
 *  Load requirements and Tracking's Load Summary both read this. */
export function goodsLabel(goods: {
  goods: string | null;
  weightTonnes: string | number | null;
  packaging: string | null;
}): string {
  const packaging = goods.packaging?.trim();
  const tonnes = Number(goods.weightTonnes);
  const parts = [
    goods.goods,
    tonnes > 0 ? `${tonnes} T` : null,
    packaging ? packaging.charAt(0).toUpperCase() + packaging.slice(1) : null,
  ].filter(Boolean);
  return parts.length ? parts.join(' · ') : '—';
}
