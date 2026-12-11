import type { ReactNode } from 'react';

import type {
  LsOriginalPodCall,
  LsOriginalPodStatus,
  LsBalancePreview,
  LsPaymentStatus,
} from '@/types/payables-api';

export type PaymentType = 'advance' | 'balance';

export type PaymentStatus = LsPaymentStatus;

export type PayablesTab =
  'advance' | 'charge' | 'balance' | 'pod' | 'approved' | 'paid' | 'all';

/** A carrier advance or balance from /v1/loadsmart-ops, shaped for the screens. */
export type PaymentRequest = {
  /** Short display number, e.g. "PAY-3F2A1C". */
  id: string;
  paymentId: string;
  loadId: string;
  loadNo: string;
  raisedOn: string;
  type: PaymentType;
  raisedBy: string;
  status: PaymentStatus;
  gross: number;
  tds: number;
  deductions: number;
  net: number;
  lines: { label: string; amount: number }[];
  /** Super Admin's reason to hold or reject. */
  reason: string | null;
  carrier: { broker: string; bank: string };
  utr?: string;
  paidOn?: string;
  proofFileKey?: string;
};

export type PaymentDrawerProps = {
  request: PaymentRequest | null;
  onClose: () => void;
};

// ── Original POD ──────────────────────────────────────────────────────────

export type PodStatus = LsOriginalPodStatus;

/** A load on the original-POD tracker, shaped for the screens. */
export type PodRecord = {
  loadId: string;
  loadNo: string;
  /** LR number, or the truck number when there is no LR. */
  reference: string | null;
  /** ISO date the load was delivered. */
  deliveredOn: string | null;
  /** Load lifecycle: Closed once the balance is settled. */
  loadStatus: 'Delivered' | 'Closed';
  /** A delivery issue holds the balance until Receivables confirms. */
  deliveryIssue: boolean;
  status: PodStatus;
  courier: string | null;
  docket: string | null;
  holder: string | null;
  receivedAt: string | null;
  penalty: number | null;
  calls: LsOriginalPodCall[];
  carrier: { broker: string; bank: string; tdsPercent: number | null };
};

export type PodUpdate = {
  status: PodStatus;
  courierName?: string;
  docketNumber?: string;
  holder?: string;
  note?: string;
};

export type PodUpdateFormProps = Omit<PodUpdateDrawerProps, 'record'> & {
  record: PodRecord;
};

export type PodUpdateDrawerProps = {
  record: PodRecord | null;
  saving: boolean;
  onClose: () => void;
  onSave: (update: PodUpdate) => void;
};

export type PaymentDecisionValue = 'approved' | 'on_hold' | 'rejected';

/** A POD's page: the tracker record and the load's carrier payments. */
export type PodLoad = {
  record: PodRecord;
  payments: PaymentRequest[];
};

export type OriginalPodDetailProps = { loadId: string };

export type OriginalPodTableProps = {
  records: PodRecord[];
  isLoading: boolean;
  isError: boolean;
};

export type LabeledDropdownProps = {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  placeholder?: string;
  onChange: (value: string) => void;
  className?: string;
};

export type FormDrawerProps = {
  open: boolean;
  title: string;
  subtitle?: string;
  submitLabel: string;
  canSubmit: boolean;
  onClose: () => void;
  onSubmit: () => void;
  children: ReactNode;
};

export type RequestBalanceDrawerProps = {
  record: PodRecord | null;
  preview: LsBalancePreview | undefined;
  saving: boolean;
  onClose: () => void;
  onSubmit: (values: { amount: number; deduction: number }) => void;
};

export type RecordPaymentDrawerProps = {
  request: PaymentRequest | null;
  saving: boolean;
  onClose: () => void;
  onSave: (utrReference: string, proofFileKey?: string) => void;
};

export type InfoNoteProps = { children: string };

export type PaymentDecisionProps = { request: PaymentRequest };

export type PaymentBodyProps = {
  request: PaymentRequest;
  onRecord: () => void;
};

export type PaymentRowProps = {
  row: PaymentRequest;
  onOpen: (id: string) => void;
};

export type PaymentsTableProps = {
  rows: PaymentRequest[];
  onOpen: (id: string) => void;
  emptyTitle: string;
  emptyDescription: string;
};

export type PodCardProps = {
  title: string;
  aside?: ReactNode;
  children: ReactNode;
};

export type PodPaymentHistoryProps = {
  payments: PaymentRequest[];
  onOpen: (id: string) => void;
};

export type PodSideCardsProps = { record: PodRecord };
