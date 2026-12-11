import type { ReferralCodeRecord } from '@/types/referral-code';

export type OrganisationStatus =
  'active' | 'rejected' | 'pending' | 'partial_pending' | 'draft' | 'suspended';

export type OrganisationJourneyStage =
  | 'application_submitted'
  | 'online_kyc'
  | 'online_kyc_completed'
  // 'physical_kyc' is the older single-stage name — some orgs still carry
  // it in their history. Newer records split it into handover/completed.
  | 'physical_kyc'
  | 'physical_kyc_handover'
  | 'physical_kyc_completed'
  | 'final_approval'
  | 'approved'
  | 'rejected';

export type OrganisationOnboardingStep =
  'company_details' | 'business_details' | 'review_submit' | 'submitted';

export type OrganisationDateFilterPreset =
  'today' | 'last7days' | 'last15days' | 'last30days' | 'custom';

export type DocumentType =
  | 'gst_certificate'
  | 'pan'
  | 'udyam'
  | 'aadhaar'
  | 'cin'
  | 'shop_establishment'
  | 'shopboard_premises_photo';

export type DocumentVerificationStatus = 'pending' | 'verified' | 'invalid';

// Pre-teams seats. The backend now hires into teams (StaffTeam below); these stay until any
// remaining old accounts are migrated, so screens never crash on one.
export type LegacyStaffRole =
  'online_kyc_desk' | 'offline_kyc_desk' | 'load_console';

// The backend's staff teams (Loadsmart-V2-Backend shared/constants/roles.ts STAFF_TEAMS) — one
// team per person, and the team decides access.
export type StaffTeam =
  | 'ls_admin'
  | 'ls_approval'
  | 'ls_placement'
  | 'ls_tracking'
  | 'ls_cs'
  | 'ls_receivables'
  | 'ls_payables'
  | 'sales';

/** Any role a staff account can come back with — a team, or a pre-teams seat. */
export type StaffRole = StaffTeam | LegacyStaffRole;

/** The job title within a team (users.team_role) — no access effect. */
export type StaffTeamRole = 'admin' | 'team_member' | 'salesperson' | 'asm';

/** Which side a sales-team member sells to (backend SALES_TYPES). */
export type StaffSalesType = 'shipper_sales' | 'tracker_sales';

export type StaffPersonRef = { id: string; fullName: string };

/** GET /admin/staff/teams — `id` is the roleId to send when hiring into the team. */
export type StaffTeamOption = {
  id: string;
  name: StaffTeam;
  teamRoles: StaffTeamRole[];
  capabilities: string[];
};

export type Staff = {
  id: string;
  fullName: string;
  phoneNumber: string;
  email: string | null;
  role: StaffRole;
  /** Same value as `role` on the teams backend. */
  team?: StaffTeam;
  teamRole?: StaffTeamRole | null;
  employeeId?: string | null;
  region?: string | null;
  reportsTo?: StaffPersonRef | null;
  sales?: {
    salesType: StaffSalesType | null;
    state: string | null;
    asm: StaffPersonRef | null;
  } | null;
  /** `invited` until their first sign-in. */
  status?: 'invited' | 'active';
  lastActiveAt?: string | null;
  coverage: string;
  // Every code they've held, each with its status.
  referralCodes: ReferralCodeRecord[];
  // Submitted organisations that used their codes, and how many of those are approved — the
  // same numbers the Referral Codes screen shows.
  signupCount: number;
  approvedSignupCount: number;
  // Open KYC review assignments (online or physical) — 0 for non-KYC roles. The same figure the
  // backend checks before allowing a delete.
  workload: number;
  createdAt: string;
};

// GET /admin/staff/summary — per-role cards across all staff. Partial: the backend can omit a
// role it doesn't know yet (e.g. a role added on the frontend first), so read every entry
// with `?.`.
export type StaffSummary = Partial<
  Record<
    StaffRole,
    {
      count: number;
      workload: number;
      signups: number;
      approvedSignups: number;
    }
  >
>;

export type StaffRef = {
  id: string;
  fullName: string;
  email: string;
};

// Mirrors the backend's organization-document-registry-check.ts.
export type RegistryCheckStatus =
  | 'verified'
  | 'inactive'
  | 'not_found'
  | 'failed'
  | 'in_progress'
  | 'not_checked';

export type RegistryDetails = {
  legalName: string;
  documentNumber: string | null;
  status: string | null;
  registeredSince: string | null;
  address: string | null;
  active: boolean;
};

export type RegistryCheck = {
  status: RegistryCheckStatus;
  details: RegistryDetails | null;
  // Registry legal name vs the organisation's legal name — null when either is missing.
  nameMatches: boolean | null;
};

// The organisation's "Gov Result": the registry check of its GST/CIN/Udyam/shop document.
export type OrganisationGovResult = RegistryCheck & {
  documentType: DocumentType;
};

export type OrganisationDocument = {
  id: string;
  organizationId: string;
  documentType: DocumentType;
  documentNumber: string | null;
  fileKey: string | null;
  backFileKey: string | null;
  // All uploaded images for this document, in upload order — replaces
  // fileKey/backFileKey as the source of truth for what to display.
  fileKeys?: string[] | null;
  verificationStatus: DocumentVerificationStatus;
  registeredName: string;
  dob: string | null;
  addressLine1: string;
  addressLine2: string | null;
  city: string;
  district: string;
  state: string;
  pinCode: string;
  sourceReference: string | null;
  // Government-registry (IDfy) check — null for documents the registry can't check.
  registryCheck: RegistryCheck | null;
  // Who set a 'verified' document to verified — the registry check or a desk reviewer.
  verifiedBy: 'registry' | 'reviewer' | null;
  verifiedAt: string | null;
  createdBy: string;
  updatedBy: string | null;
  createdAt: string;
  updatedAt: string;
};

export type JourneyStageHistoryEntry = {
  id: string;
  organizationId: string;
  stage: OrganisationJourneyStage;
  changedBy: string | null;
  createdAt: string;
};

export type Organisation = {
  id: string;
  name: string;
  status: OrganisationStatus;
  companyLegalName: string;
  registeredBusinessName: string;
  orgAdminName: string;
  orgAdminPhone: string | null;
  orgAdminEmail: string | null;
  operationalCity: string;
  onboardingStep: OrganisationOnboardingStep;
  // Separate from `documents` — the shopboard/premises photo is stored directly on the
  // organisation row (a dedicated upload step), never as an organization_documents row.
  shopboardPremisesPhotoKey: string | null;
  addressLine1: string;
  addressLine2: string;
  city: string;
  district: string;
  state: string;
  pinCode: string;
  hasOwnFleet: boolean | null;
  referralCodeId: string | null;
  referralCode: {
    id: string;
    code: string;
    ownerUserId?: string | null;
    owner?: StaffRef | null;
  } | null;
  onlineKycVerifierId: string | null;
  onlineKycVerifier: StaffRef | null;
  physicalKycAgentId: string | null;
  physicalKycAgent: StaffRef | null;
  /** The salesperson Admin assigned; null falls back to the referral code's owner. */
  salesUserId?: string | null;
  salesUser?: StaffRef | null;
  onlineKycCompletedAt: string | null;
  physicalKycApprovedAt: string | null;
  approvedAt: string | null;
  decisionReason: string | null;
  journeyStage: OrganisationJourneyStage | null;
  submittedAt: string | null;
  // Sent by the list and detail endpoints; absent on mutation responses.
  govResult?: OrganisationGovResult | null;
  // List endpoint only: the business-registration number (GST, else CIN/Udyam/shop licence).
  businessDocument?: {
    documentType: DocumentType;
    documentNumber: string;
  } | null;
  createdAt: string;
  updatedAt: string;
};

export type OrganisationDetail = Organisation & {
  documents: OrganisationDocument[];
  journeyStageHistory: JourneyStageHistoryEntry[];
};

export type AuditAction =
  | 'ORGANIZATION_STATUS_UPDATED'
  | 'ORGANIZATION_DOCUMENT_VERIFIED'
  | 'ONLINE_KYC_VERIFIER_ASSIGNED'
  | 'PHYSICAL_KYC_AGENT_ASSIGNED'
  | 'ORGANIZATION_ONLINE_KYC_COMPLETED'
  | 'ORGANIZATION_PHYSICAL_KYC_APPROVED'
  | 'ORGANIZATION_APPROVED'
  | 'ORGANIZATION_REJECTED'
  | 'ORGANIZATION_DENIED';

export type AuditEntry = {
  id: string;
  tenantId: string;
  userId: string;
  action: AuditAction;
  resourceType: string;
  oldData: unknown;
  newData: unknown;
  createdAt: string;
};

export type PaginatedData<T> = {
  items: T[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export type OrganisationListQueryArgs = {
  page: number;
  limit: number;
  search?: string;
  // One status, or several comma-separated ("rejected,suspended").
  status?: string;
  // Leaves out sign-ups that were never submitted.
  excludeDrafts?: boolean;
  journeyStage?: OrganisationJourneyStage;
  filter?: OrganisationDateFilterPreset;
  from?: string;
  to?: string;
};

export type OrganisationsSummaryQueryArgs = {
  search?: string;
  filter?: OrganisationDateFilterPreset;
  from?: string;
  to?: string;
};

// GET /admin/organizations/summary — draft sign-ups are never counted.
export type OrganisationsSummary = {
  total: number;
  pending: number;
  partialPending: number;
  approved: number;
  // rejected + suspended
  rejected: number;
  // Pending and submitted more than 24h ago.
  overdue: number;
  // Approved today, whenever the organisation was created.
  approvedToday: number;
};

export type StaffListQueryArgs = {
  page?: number;
  limit?: number;
  search?: string;
  role?: StaffRole;
  // The backend's team filter (roles.ts STAFF_TEAMS) — replaces `role` since the teams RBAC.
  team?: StaffTeam;
  teamRole?: StaffTeamRole;
  status?: 'invited' | 'active';
};

export type AuditListQueryArgs = {
  organizationId: string;
  page?: number;
  limit?: number;
};

export type AssignStaffBody = {
  organizationId: string;
  userId: string;
};

export type ReasonBody = {
  organizationId: string;
  reason: string;
};

export type UpdateDocumentVerificationBody = {
  organizationId: string;
  documentId: string;
  verificationStatus: DocumentVerificationStatus;
  reason?: string;
};

// Admin upload/replace on the shipper's behalf (ORGANIZATION_DOCUMENTS_ADMIN.md
// §3) — a single upsert-by-(organizationId, documentType) call, whether the
// slot is empty or already has a file. The backend resets verificationStatus
// to "pending" as a side effect, which the Organisation cache invalidation
// already picks up on refetch — no separate handling needed here.
//
// Only these five documentType values are accepted by this endpoint — 'pan'
// and 'aadhaar' are NOT replaceable this way (see REPLACEABLE_DOCUMENT_TYPES).
export type UpsertDocumentFileBody = {
  organizationId: string;
  documentType: Extract<
    DocumentType,
    | 'gst_certificate'
    | 'udyam'
    | 'cin'
    | 'shop_establishment'
    | 'shopboard_premises_photo'
  >;
  fileKey: string;
  backFileKey?: string;
  documentNumber?: string;
};

// documentType values the admin upload/replace endpoint accepts — 'pan' and
// 'aadhaar' documents aren't replaceable this way, so the "Replace file" /
// "Upload on behalf" affordance must not be offered for them.
export const REPLACEABLE_DOCUMENT_TYPES: DocumentType[] = [
  'gst_certificate',
  'udyam',
  'cin',
  'shop_establishment',
  'shopboard_premises_photo',
];

export type UpdateOrganisationStatusBody = {
  organizationId: string;
  status: OrganisationStatus;
  reason: string;
};

export type StaffSalesBody = {
  salesType: StaffSalesType;
  state: string;
  /** Required for a salesperson; an ASM has none. */
  asmUserId?: string | null;
};

/** POST /admin/staff on the teams backend — `roleId` is the team. */
export type CreateTeamMemberBody = {
  fullName: string;
  employeeId: string;
  /** 8–72 characters. Left out, the backend generates one; either way it is emailed to the
   *  work email. Stored hashed, never returned. */
  password?: string;
  phoneNumber: string;
  email: string;
  roleId: string;
  teamRole: StaffTeamRole;
  reportsToUserId?: string | null;
  region: string;
  sales?: StaffSalesBody;
};

export type UpdateTeamMemberBody = Partial<
  Omit<CreateTeamMemberBody, 'sales' | 'reportsToUserId' | 'password'>
> & {
  userId: string;
  reportsToUserId?: string | null;
  sales?: StaffSalesBody | null;
};

// Pre-teams body, still sent by the old /employees/new page.
export type CreateStaffBody = {
  fullName: string;
  phoneNumber: string;
  email?: string;
  roleId: string;
  coverage: string;
  permissionIds?: string[];
};

export type CreatedStaff = Staff & {
  permissions: string[];
  // A sales hire's own code, made by the backend at hire — null for other roles, or if it
  // couldn't be made (generate one from Referral Codes then).
  referralCode: { id: string; code: string } | null;
};

export type UpdateStaffBody = {
  userId: string;
  fullName: string;
  phoneNumber: string;
  email?: string;
  coverage: string;
};

export type DeleteStaffBody = {
  userId: string;
};

/** POST /admin/staff/:id/reset-password — Super Admin only. */
export type ResetTeamMemberPasswordBody = {
  userId: string;
  /** Left out, the backend generates one. Either way it is emailed to the member's work email. */
  password?: string;
};

export type ResetTeamMemberPasswordResult = {
  success: boolean;
  emailedTo: string | null;
  /** The backend made the password (none was typed). */
  generated: boolean;
};
