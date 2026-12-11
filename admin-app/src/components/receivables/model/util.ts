// Dates, money and the fixed lists Receivables uses.
// Today in India, at midnight, as the other dates are.
const istNow = new Date(Date.now() + 330 * 60_000);
export const TODAY = new Date(
  istNow.getUTCFullYear(),
  istNow.getUTCMonth(),
  istNow.getUTCDate()
);

const MON = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export const add = (date: Date, daysToAdd: number) => {
  const result = new Date(date);
  result.setDate(result.getDate() + daysToAdd);
  return result;
};
export const ago = (daysAgo: number) => add(TODAY, daysAgo);
export const days = (from: Date, to: Date) => Math.round((+to - +from) / 864e5);

export const fd = (date?: Date | null) =>
  date
    ? `${date.getDate()} ${MON[date.getMonth()]} ${date.getFullYear()}`
    : '—';
export const fds = (date?: Date | null) =>
  date ? `${date.getDate()} ${MON[date.getMonth()]}` : '—';

const pad = (value: number) => String(value).padStart(2, '0');
export const iso = (date?: Date | null) =>
  date
    ? `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
    : '';
export const pdate = (value: string) => {
  if (!value) return null;
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day);
};
export const clock = () => {
  const now = new Date();
  return `${pad(now.getHours())}:${pad(now.getMinutes())}`;
};

export const INR = (amount: number) =>
  (amount < 0 ? '− ' : '') +
  '₹' +
  Math.abs(Math.round(amount)).toLocaleString('en-IN');
export const num = (value: unknown) => {
  const parsed = parseFloat(String(value ?? '').replace(/[₹,\s]/g, ''));
  return isNaN(parsed) ? 0 : parsed;
};
export const sum = (numbers: number[]) =>
  numbers.reduce((total, value) => total + value, 0);
export const initials = (name: string) =>
  name
    .split(' ')
    .map((word) => word[0])
    .join('');

export const GSTIN_RE = /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const badEmails = (emails: string) =>
  emails
    .split(',')
    .map((email) => email.trim())
    .filter(Boolean)
    .some((email) => !EMAIL_RE.test(email));

export const COURIERS = [
  'DTDC',
  'Blue Dart',
  'Delhivery',
  'Professional Couriers',
  'India Post',
  'Other courier',
  'By hand',
];
export const MODES = ['NEFT', 'RTGS', 'IMPS', 'UPI', 'Cheque', 'Other'];
export const STAGES = [
  'Advance Due',
  'Advance Paid',
  'POD Image In',
  'Invoice Generated',
  'Awaiting Original POD',
  'POD in Transit',
  'POD Received by Shipper',
  'Invoice Paid / Closed',
  'Short / Excess',
];
