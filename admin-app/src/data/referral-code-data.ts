import type { PipTone, ReferralCode } from '@/types/common';
import type { ReferralCodeComputedStatus } from '@/types/referral-code';

export const REFERRAL_CODES: ReferralCode[] = [
  {
    id: 'ref-sameer-w11',
    code: 'SAMEER-W11',
    owner: 'Sameer Shetty',
    ownerType: 'Sales',
    status: 'Active',
    validTill: '31 Dec 2026',
    signups: 14,
  },
  {
    id: 'ref-priya-s07',
    code: 'PRIYA-S07',
    owner: 'Priya Iyer',
    ownerType: 'Sales',
    status: 'Active',
    validTill: '31 Dec 2026',
    signups: 9,
  },
];

export const SALES_APPROVED_FROM_CODE = 9;
export const SALES_IN_VERIFICATION = 3;

export const REFERRAL_TABLE_HEADERS = [
  'Code',
  'Owner',
  'Status',
  'Signups',
  'Valid Until',
  'Created',
  'Actions',
];

export const REFERRAL_TABLE_COLUMN_WIDTHS = [
  '180px',
  '250px',
  '130px',
  '90px',
  '140px',
  '140px',
  '220px',
] as const;

export const REFERRAL_CODES_PAGE_SIZE = 10;

// Label/Pip-tone for each backend-computed status — same label+tone map
// pattern as STAFF_ROLE_META in employees-data.ts.
export const REFERRAL_STATUS_META: Record<
  ReferralCodeComputedStatus,
  { label: string; tone: PipTone }
> = {
  active: { label: 'Active', tone: 'green' },
  upcoming: { label: 'Upcoming', tone: 'amber' },
  expired: { label: 'Expired', tone: 'muted' },
  revoked: { label: 'Revoked', tone: 'red' },
};

// Backend format: 4-40 chars, uppercase letters/digits/-/_. Matches the
// validation in referral-code.service.ts — kept in sync here so the form can
// reject bad input before hitting the API.
export const REFERRAL_CODE_FORMAT = /^[A-Z0-9_-]{4,40}$/;

export const SALES_SIGNUPS_PREVIEW_COUNT = 4;

// YYYY-MM-DD for today, in the browser's local timezone — used as the `min`
// on "Valid until" date inputs so a code can't be set to expire in the past.
export function todayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Suggests a code from the owner's name + territory, e.g. "SAMEER-W11" —
// matches the pattern already live in REFERRAL_CODES above. Editable by the
// admin before they confirm.
export function generateReferralCode(
  fullName: string,
  coverage: string
): string {
  const firstName = fullName.trim().split(/\s+/)[0]?.toUpperCase() || 'REF';
  const territoryInitial = (coverage.trim()[0] ?? 'X').toUpperCase();
  const suffix = 10 + Math.floor(Math.random() * 89);
  return `${firstName}-${territoryInitial}${suffix}`;
}
