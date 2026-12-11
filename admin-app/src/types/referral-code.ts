import type { StaffRef } from '@/types/organisation';

// Computed on every read (list/get) — never a stored column. Only 'active'
// codes can be redeemed at org signup. See docs/referral-code backend guide §5.2.
export type ReferralCodeComputedStatus =
  'upcoming' | 'active' | 'expired' | 'revoked';

export type ReferralCodeRecord = {
  id: string;
  code: string;
  ownerUserId: string | null;
  validFrom: string | null;
  validUntil: string | null;
  revokedAt: string | null;
  // Submitted organisations that signed up with this code (drafts left out)…
  totalSignup: number | null;
  // …and how many of those are approved. List responses only.
  approvedSignup?: number;
  // The owner as the list endpoint resolves it — deletedAt is set if they've been removed.
  owner?: {
    id: string;
    fullName: string | null;
    coverage: string | null;
    deletedAt: string | null;
  } | null;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  // Present on list/get responses; absent on the create (201) response.
  status?: ReferralCodeComputedStatus;
};

export type ReferralCodeDetail = Omit<ReferralCodeRecord, 'owner'> & {
  owner?: StaffRef;
};

// GET /admin/referral-codes/summary
export type ReferralCodesSummary = {
  total: number;
  active: number;
  expired: number;
  revoked: number;
};

export type ReferralCodeListQueryArgs = {
  page?: number;
  limit?: number;
  ownerUserId?: string;
  search?: string;
};

// validFrom is not client-settable — the backend defaults it to the present
// date at creation and it can't be changed afterwards.
export type CreateReferralCodeBody = {
  code: string;
  ownerUserId: string;
  validUntil?: string;
};

export type UpdateReferralCodeBody = {
  referralCodeId: string;
  ownerUserId?: string;
  validUntil?: string | null;
};

// Only these two are settable via PATCH .../status — 'expired'/'upcoming'
// are derived-only and rejected by the backend's .strict() schema.
export type ReferralCodeSettableStatus = 'active' | 'revoked';

export type SetReferralCodeStatusBody = {
  referralCodeId: string;
  status: ReferralCodeSettableStatus;
};
