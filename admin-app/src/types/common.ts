import type { ConsoleAccessKey } from '@/data/auth/teams';
import type { NAV_ICONS } from '@/data/common/nav-links';

export type ApplicationStatus = 'pending' | 'partial' | 'approved' | 'rejected';

export type PhysicalKycStatus = 'not_started' | 'scheduled' | 'done';

export type PipTone =
  'blue' | 'green' | 'amber' | 'red' | 'orange' | 'teal' | 'purple' | 'muted';

export type JourneyStage = 'online' | 'physical' | 'final' | 'done' | 'closed';

// Per-step timestamps for the review screen's progress bar — one key per
// REVIEW_STEPS entry (verification-queue-ui.ts), in the same order.
// Undefined for a step that hasn't happened yet.
export type JourneyTimestamps = {
  submitted?: string;
  onlineKyc?: string;
  handover?: string;
  physicalKyc?: string;
  backToSource?: string;
  finalApproval?: string;
  live?: string;
};

export type ApplicationDocument = {
  id?: string;
  name: string;
  status: 'Valid' | 'Pending' | 'Missing' | 'Invalid';
  note: string;
  // Storage key for the uploaded file — absent when the document was verified by number only
  // (no file on record) or when it wasn't submitted at all.
  fileKey?: string | null;
  // The registration number itself (GSTIN, Udyam number, CIN, etc.) — shown in the doc
  // preview drawer next to a label picked by documentType.
  documentNumber?: string | null;
  // Back-of-document photo — only some document types (e.g. GST) collect one.
  // Superseded by fileKeys (below) as the source of truth for the preview
  // slider, but kept for the admin replace-upload flow which still writes
  // front/back individually.
  backFileKey?: string | null;
  // All uploaded images for this document, in upload order — the API's
  // current source of truth for what to show in the preview slider (front,
  // back, and any additional pages/angles). Falls back to fileKey/
  // backFileKey when absent.
  fileKeys?: string[] | null;
  // The organisation-document row's documentType (OrganisationDetail['documents'][number]) —
  // needed to pick the right storage upload purpose and, for a document that doesn't have a
  // record yet (id undefined), to create it. Not typed against DocumentType here to avoid a
  // circular import between types/common.ts and types/organisation.ts.
  documentType?: string;
  // The name as printed/entered on the document itself (e.g. the GST certificate's registered
  // business name) — shown next to the file so the verifier can cross-check it against the
  // organisation's own company legal name, rather than just trusting the applicant's form entry.
  registeredName?: string;
  // Government-registry (IDfy) result for this document — unset when the registry can't check it.
  registry?: {
    label: string;
    tone: PipTone;
    legalName: string | null;
    auto: boolean;
  };
};

export type ApplicationAddress = {
  line1: string;
  line2: string;
  city: string;
  district: string;
  state: string;
  pin: string;
  source: string;
};

export type DeskApplication = {
  id: string;
  company: string;
  // Not set on the mock demo datasets, only on applications sourced from the
  // real organisations API — shown in the doc preview drawer next to a
  // document's own registeredName so the verifier can cross-check them.
  companyLegalName?: string;
  // The shipper's org admin — same caveat as companyLegalName above.
  customerName?: string;
  customerPhone?: string | null;
  customerEmail?: string | null;
  city: string;
  // When the application was created — powers "oldest first" queue ordering.
  // Not set on the mock demo datasets (desk/field/sales tabs), only on
  // applications sourced from the real organisations API.
  createdAt?: string;
  // When the organisation was approved — null until then, same caveat as
  // createdAt above.
  approvedAt?: string | null;
  // The reason recorded against the reject/deny decision — same caveat as
  // createdAt above.
  decisionReason?: string | null;
  // The backend only tracks fleet ownership, not a truck count — null when
  // that's unknown too.
  fleet: boolean | null;
  gst: string;
  // The business-registration document actually on file — varies by business
  // type (GST/CIN/Udyam/Shop & Establishment), so the review screen's label
  // and value adapt to whichever one is present.
  businessId?: { label: string; value: string };
  gov: string;
  // Colour for `gov` — unset on the mock demo datasets, which show it as plain text.
  govTone?: PipTone;
  status: ApplicationStatus;
  referral: string;
  referralOk: boolean | null;
  address: ApplicationAddress;
  assigned: string;
  assignedId?: string;
  // The shipper's salesperson — the one Admin assigned, else the referral code's owner. Approval
  // needs one (and a KYC verifier, `assignedId`).
  salesperson?: string;
  salesUserId?: string;
  physical: PhysicalKycStatus;
  fieldAgent?: string;
  fieldAgentId?: string;
  documents: ApplicationDocument[];
  trail: Array<[string, string, PipTone]>;
  // Only set on applications sourced from the real organisations API (the
  // review screen fetches full org detail separately) — absent on the desk
  // list's lighter DeskApplication mapping and on mock data.
  journey?: JourneyTimestamps;
};

export type ApiRate = {
  label: string;
  rate: number;
  count: number;
};

export type BillingRow = {
  organisation: string;
  plan: 'Pro' | 'Basic' | 'Trial';
  users: number;
  fee: number;
  usage: number;
  status: 'Paid' | 'Due' | 'Trial';
};

export type DateRange = {
  days: number;
  label: string;
  custom: boolean;
  from?: string;
  to?: string;
};

export type ConsoleRole = 'super' | 'desk' | 'field' | 'sales';

export type ReferralOwnerType = 'Sales' | 'Partner';

export type ReferralCodeStatus = 'Active' | 'Inactive';

export type ReferralCode = {
  id: string;
  code: string;
  owner: string;
  ownerType: ReferralOwnerType;
  status: ReferralCodeStatus;
  validTill: string;
  signups: number;
};

export type NavItem = {
  id: string;
  label: string;
  icon: keyof typeof NAV_ICONS;
  href?: string;
  badge?: (applications: DeskApplication[]) => number;
  // The team access this item needs (TEAM_ACCESS in src/data/auth/teams.ts).
  access: ConsoleAccessKey;
};

export type NavGroup = {
  group: string;
  items: NavItem[];
};

export interface DashboardHeaderData {
  title: string;
  description: string;
  actionLabel: string;
  avatarLabel: string;
  notificationCount: number;
}

export interface TopbarProps {
  data: DashboardHeaderData;
  onMenuClick?: () => void;
}
