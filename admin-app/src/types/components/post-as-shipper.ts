import type { PipTone } from '@/types/common';

export type PostingStepId = 'shipper' | 'load' | 'review' | 'posted';

export type PostingStep = {
  id: PostingStepId;
  label: string;
};

export type PostShipperStatus = 'approved' | 'awaiting';

export type PostShipper = {
  id: string;
  name: string;
  /** Secondary line, e.g. "Sangrur · sales Krish Bansal · last load 2 days ago". */
  detail: string;
  status: PostShipperStatus;
};

export type PostingReasonForm = {
  /** How the request came: whatsapp, call or email. */
  requestSource: string;
  /** Who asked: name, role and phone of the requester. */
  from: string;
  /** The shipper's request (screenshot, email, call note), uploaded when the load is posted. */
  proofFile: File | null;
};

export type PostShipperStatusDisplay = {
  label: string;
  tone: PipTone;
};

export type PostingStepperProps = {
  steps: readonly PostingStep[];
  activeId: PostingStepId;
};

export type ShipperPickerProps = {
  shippers: PostShipper[];
  isLoading?: boolean;
  isError?: boolean;
  search: string;
  onSearchChange: (value: string) => void;
  selectedId: string | null;
  onSelect: (id: string) => void;
};

export type PostingReasonPanelProps = {
  form: PostingReasonForm;
  onChange: (form: PostingReasonForm) => void;
  shipperName: string | null;
  onOpenAccount: () => void;
};
