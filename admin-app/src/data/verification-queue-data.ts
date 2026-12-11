import type { DeskApplication, PipTone } from '@/types/common';
import type {
  QueueTab,
  SummaryCardData,
} from '@/types/components/verification-queue';
import type {
  DocumentType,
  OrganisationDateFilterPreset,
  OrganisationGovResult,
  OrganisationsSummary,
  RegistryCheck,
} from '@/types/organisation';

export const PAGE_SIZE = 100;

export const QUEUE_PAGE_SIZE = 10;

export const DAYS_TO_FILTER_PRESET: Record<
  number,
  OrganisationDateFilterPreset
> = {
  1: 'today',
  7: 'last7days',
  15: 'last15days',
  30: 'last30days',
};

// Which business-registration document an org has on file varies by business
// type — prefer GST, then fall back through the other identity documents.
export const BUSINESS_ID_TYPES: DocumentType[] = [
  'gst_certificate',
  'cin',
  'udyam',
  'shop_establishment',
];

// Template reasons for marking a single document invalid — each carries a
// "when used" hint shown under the picker so the desk verifier picks the
// reason that actually matches what they saw.
export const DOCUMENT_REJECTION_REASONS: Array<{
  reason: string;
  whenUsed: string;
}> = [
  {
    reason: 'Document Unclear / Not Readable',
    whenUsed: 'Photo/Scan is Blurred, Cropped or Unreadable.',
  },
  {
    reason: 'Document Does Not Match Entered Details',
    whenUsed: 'Name/Number on the Document Does Not Match What was Entered.',
  },
  {
    reason: 'Wrong Document Uploaded',
    whenUsed: 'A Different Document Than Requested was Uploaded.',
  },
  {
    reason: 'Document Expired',
    whenUsed: 'The Uploaded Document is Out of Date.',
  },
  {
    reason: 'Incomplete Document',
    whenUsed: 'Pages Missing (e.g. Only Front of DL/Aadhaar).',
  },
  {
    reason: 'Business Proof Insufficient',
    whenUsed: 'Shopboard/Premises Photo Does Not Establish the Business.',
  },
  {
    reason: 'Referral Code Missing / Invalid',
    whenUsed: 'No Valid Referral Code Present.',
  },
  {
    reason: 'Other (specify)',
    whenUsed: 'Free-Text Reason When None of the Above Fits.',
  },
];

export const REJECTION_REASONS_FULL = [
  'Documents Unclear or Unreadable',
  'Name Mismatch with GST Record',
  'Address Could Not Be Verified',
  'Premises Not Found at the Visit',
  'Referral Code Invalid',
  'Other — See Remarks',
];

// Shown when the organisation has no document the government registry can check.
const GOV_RESULT_UNAVAILABLE = '-';

const REGISTRY_DOCUMENT_LABELS: Partial<Record<DocumentType, string>> = {
  gst_certificate: 'GST',
  cin: 'CIN',
  udyam: 'Udyam',
  shop_establishment: 'Shop Licence',
};

// The backend's registry check (IDfy) as a short label + colour, e.g.
// "GST Verified · Name Matched" or "GST Cancelled".
export const describeRegistryCheck = (
  check: RegistryCheck,
  documentType: DocumentType
): { label: string; tone: PipTone } => {
  const doc = REGISTRY_DOCUMENT_LABELS[documentType] ?? 'Registry';
  switch (check.status) {
    case 'verified':
      if (check.nameMatches === false) {
        return { label: `${doc} Verified · Name Mismatch`, tone: 'amber' };
      }
      return {
        label: check.nameMatches
          ? `${doc} Verified · Name Matched`
          : `${doc} Verified`,
        tone: 'green',
      };
    case 'inactive':
      return {
        label: `${doc} ${check.details?.status ?? 'Inactive'}`,
        tone: 'red',
      };
    case 'not_found':
      return { label: `${doc} Not Found`, tone: 'red' };
    case 'failed':
      return { label: `${doc} Check Failed`, tone: 'red' };
    case 'in_progress':
      return { label: `${doc} Check Running`, tone: 'amber' };
    default:
      return { label: `${doc} Not Checked`, tone: 'muted' };
  }
};

export const govResultFields = (
  result: OrganisationGovResult | null | undefined
): Pick<DeskApplication, 'gov' | 'govTone'> => {
  if (!result) return { gov: GOV_RESULT_UNAVAILABLE };
  const { label, tone } = describeRegistryCheck(result, result.documentType);
  return { gov: label, govTone: tone };
};

// ── Derived helpers ────────────────────────────────────────────────────────

export const vqTabs: Array<{ id: QueueTab; label: string }> = [
  { id: 'all', label: 'Total Shippers' },
  { id: 'pending', label: 'Pending Verification' },
  { id: 'approved', label: 'Approved' },
  { id: 'partial', label: 'Partially Pending' },
  { id: 'rejected', label: 'Rejected' },
];

// Which API statuses each queue tab lists — Rejected also covers suspended orgs.
export const QUEUE_TAB_STATUSES: Record<QueueTab, string | undefined> = {
  all: undefined,
  pending: 'pending',
  partial: 'partial_pending',
  approved: 'active',
  rejected: 'rejected,suspended',
};

// Each queue tab's count, from GET /admin/organizations/summary.
export const tabCount = (
  summary: OrganisationsSummary | undefined,
  tab: QueueTab
): number | undefined => {
  if (!summary) return undefined;
  const counts: Record<QueueTab, number> = {
    all: summary.total,
    pending: summary.pending,
    partial: summary.partialPending,
    approved: summary.approved,
    rejected: summary.rejected,
  };
  return counts[tab];
};

/**
 * Top-of-page summary cards — counted by the backend across every organisation in the
 * selected range (not just the loaded page), never-submitted sign-ups left out. "Older Than
 * 24h" goes by submission time, and "Approved Today" counts approvals made today whatever the
 * creation date.
 */
export function buildSummaryCards(
  summary: OrganisationsSummary | undefined
): SummaryCardData[] {
  const value = (n: number | undefined) => n ?? 0;
  return [
    {
      id: 'total',
      label: 'Total Shippers',
      value: value(summary?.total),
      sub: 'Organisations in the Selected Range',
      tone: 'blue',
    },
    {
      id: 'pending',
      label: 'Pending Verification',
      value: value(summary?.pending),
      sub: `${value(summary?.overdue)} of These Are Overdue`,
      tone: 'amber',
    },
    {
      id: 'overdue',
      label: 'Older Than 24h',
      value: value(summary?.overdue),
      sub: 'Pending Applications Submitted Over a Day Ago',
      tone: 'red',
    },
    {
      id: 'approved-today',
      label: 'Approved Today',
      value: value(summary?.approvedToday),
      sub: 'Organisations Approved So Far Today',
      tone: 'green',
    },
  ];
}

/**
 * Counts open applications for the desk-verifier badge. Matches by id
 * (`assignedId`), not the `assigned` display name — two staff can share a
 * name, and the name string is free text on the org record, so equality on
 * it silently undercounts (usually to 0) the moment it drifts from the
 * staff record's own fullName by so much as a trailing space or casing.
 */
export function activeOpenCount(
  apps: DeskApplication[],
  verifierId: string
): number {
  return apps.filter(
    (a) =>
      a.assignedId === verifierId &&
      !['approved', 'rejected'].includes(a.status)
  ).length;
}

/** Counts scheduled field visits for an agent — matched by id, see activeOpenCount. */
export function activeFieldCount(
  apps: DeskApplication[],
  agentId: string
): number {
  return apps.filter(
    (a) => a.fieldAgentId === agentId && a.physical === 'scheduled'
  ).length;
}

// Doc preview SVG (same logic as JS)
const DOC_COLORS: Record<string, string> = {
  GST: '#14B8A6',
  Aadhaar: '#2563EB',
  PAN: '#F59E0B',
  Shop: '#F97316',
  Bank: '#1E3A8A',
  RC: '#0EA5E9',
};
export function docColor(name: string): string {
  for (const key in DOC_COLORS) {
    if (name.includes(key)) return DOC_COLORS[key] ?? '#6B7280';
  }
  return '#6B7280';
}
