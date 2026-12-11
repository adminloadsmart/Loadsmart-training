import type { Staff } from '@/types/organisation';
import type {
  ReferralCodeRecord,
  ReferralCodeSettableStatus,
  ReferralCodesSummary,
} from '@/types/referral-code';

export type GenerateReferralValues = {
  ownerUserId: string;
  code: string;
  validUntil?: string;
};

export type EditReferralValues = {
  validUntil: string | null;
};

export type SalesReferralViewProps = {
  ownerName: string;
};

export type AdminReferralViewProps = {
  // The current server-side page.
  codes: ReferralCodeRecord[];
  total: number;
  summary: ReferralCodesSummary | undefined;
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  isCodesLoading: boolean;
  salesStaff: Staff[];
  isStaffLoading: boolean;
  isGenerating: boolean;
  isSaving: boolean;
  isUpdatingStatus: boolean;
  isDeleting: boolean;
  onSetStatus: (
    id: string,
    status: ReferralCodeSettableStatus
  ) => Promise<boolean>;
  onEdit: (id: string, values: EditReferralValues) => Promise<boolean>;
  onDelete: (id: string) => Promise<boolean>;
  onGenerate: (values: GenerateReferralValues) => Promise<boolean>;
};

export type GenerateReferralDrawerProps = {
  open: boolean;
  onClose: () => void;
  // Each salesperson carries their own codes (with status) — used to skip anyone who already
  // holds a live one.
  salesStaff: Staff[];
  submitting: boolean;
  onGenerate: (values: GenerateReferralValues) => Promise<boolean>;
};

export type EditReferralDrawerProps = {
  open: boolean;
  code: ReferralCodeRecord | null;
  salesStaff: Staff[];
  submitting: boolean;
  onClose: () => void;
  onSave: (values: EditReferralValues) => Promise<boolean>;
};
