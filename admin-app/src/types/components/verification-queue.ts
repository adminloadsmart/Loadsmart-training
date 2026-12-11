import type { AuthRole } from '@/data/auth/roles';
import type {
  ApplicationDocument,
  DateRange,
  DeskApplication,
  PipTone,
} from '@/types/common';
import type { OrganisationsSummary } from '@/types/organisation';

export type QueueTab = 'all' | 'pending' | 'approved' | 'partial' | 'rejected';

export type SummaryCardTone = 'blue' | 'amber' | 'red' | 'green';

export type SummaryCardData = {
  id: string;
  label: string;
  value: number;
  sub: string;
  tone: SummaryCardTone;
};

// useVerificationQueue's arguments — one server-side page of the active tab.
export type UseVerificationQueueArgs = {
  range: DateRange;
  search: string;
  tab: QueueTab;
  page: number;
  pageSize: number;
};

export interface VerificationQueueProps {
  onToast?: (msg: string) => void;
}

export interface VerificationReviewProps {
  appId: string;
  onToast: (msg: string) => void;
}

export interface SummaryCardsProps {
  cards: SummaryCardData[];
}

export interface QueueListProps {
  // The current server-side page for the active tab.
  apps: DeskApplication[];
  // Rows across every page of the active tab.
  total: number;
  summary: OrganisationsSummary | undefined;
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  isLoading?: boolean;
  tab: QueueTab;
  range: DateRange;
  search: string;
  onTabChange: (t: QueueTab) => void;
  onRangeChange: (r: DateRange) => void;
  onSearchChange: (value: string) => void;
  onReview: (id: string) => void;
  onPublish: (id: string) => void;
  onNotify: (msg: string) => void;
}

export type ReviewDrawerMode =
  | null
  | { type: 'docPreview'; idx: number }
  | { type: 'markInvalid'; idx: number }
  | { type: 'handover' }
  | { type: 'reject' }
  | { type: 'deny' };

export interface ReviewPanelProps {
  appId: string;
  apps: DeskApplication[];
  onBack: () => void;
  onToast: (msg: string) => void;
  onNotify: (msg: string) => void;
  role: AuthRole;
}

export interface ReviewPanelInnerProps {
  app: DeskApplication;
  apps: DeskApplication[];
  onBack: () => void;
  onToast: (msg: string) => void;
  onNotify: (msg: string) => void;
  role: AuthRole;
}

export interface ReviewStep {
  label: string;
  subtitle: string;
  // ISO timestamp for when this step happened — shown instead of the
  // subtitle once set, for both the active and completed steps.
  timestamp?: string;
}

export interface DocSvgProps {
  name: string;
  large?: boolean;
}

export interface DocPreviewDrawerProps {
  open: boolean;
  app: DeskApplication | null;
  docIndex: number;
  onClose: () => void;
  onMarkValid: () => void;
  onMarkInvalid: () => void;
  readOnly?: boolean;
  // Admin upload/replace on the shipper's behalf — allowUpload gates whether
  // the affordance shows at all (role check, done by the caller); onUploadFile
  // fires with the picked file and which slot it fills, isUploading disables
  // the control while a previous pick is still in flight.
  allowUpload?: boolean;
  onUploadFile?: (file: File, side: 'front' | 'back') => void;
  isUploading?: boolean;
}

export interface MarkInvalidDrawerProps {
  open: boolean;
  doc: ApplicationDocument | null;
  onClose: () => void;
  onConfirm: (reason: string) => void;
}

export interface HandoverDrawerProps {
  open: boolean;
  app: DeskApplication | null;
  apps: DeskApplication[];
  onClose: () => void;
  onConfirm: (agent: string, note: string) => void;
}

export interface RejectDrawerProps {
  open: boolean;
  app: DeskApplication | null;
  onClose: () => void;
  onConfirm: (reason: string, note: string) => void;
}

export interface DenyDrawerProps {
  open: boolean;
  onClose: () => void;
  onConfirm: (reason: string) => void;
}

export interface AddressBlockProps {
  address: DeskApplication['address'];
  label?: string;
}

export interface AuditTrailProps {
  events: Array<[string, string, string?]>;
  title: string;
  extra?: string;
}

export type AuditTrailTone = PipTone | string;

export type PhysicalLrChoice = 'yes' | 'no';

export interface AddedByLoadsmartValues {
  shipperAdvance: string;
  balanceDue: string;
  physicalLr: PhysicalLrChoice;
  lrBooks: string;
  loadingCharges: string;
  unloadingCharges: string;
  billingInstructions: string;
}
