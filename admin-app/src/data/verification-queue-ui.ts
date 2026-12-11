import type { JourneyTimestamps } from '@/types/common';
import type {
  AddedByLoadsmartValues,
  ReviewStep,
} from '@/types/components/verification-queue';

export const QUEUE_TABLE_HEADERS = [
  'Application',
  'City',
  'Fleet',
  'Gov Result',
  'Referral',
  'Journey Stage',
  'Status',
  'Created',
  '',
];

// Gov Result fits its longest badge, "GST Verified · Name Mismatch"; the total is the table's
// min-width in QueueList.
export const QUEUE_TABLE_COLUMN_WIDTHS = [
  '220px',
  '120px',
  '80px',
  '230px',
  '190px',
  '250px',
  '140px',
  '120px',
  '110px',
] as const;

export const REVIEW_STEPS: ReviewStep[] = [
  { label: 'Submitted', subtitle: 'application in' },
  { label: 'Online KYC', subtitle: 'desk · verifier' },
  { label: 'Handover', subtitle: 'agent picked' },
  { label: 'Physical KYC', subtitle: 'field agent' },
  { label: 'Back to Source', subtitle: 'source verifier' },
  { label: 'Final Approval', subtitle: 'source verifier only' },
  { label: 'Live', subtitle: 'org active' },
];

// Same order as REVIEW_STEPS — which JourneyTimestamps key backs each step.
export const REVIEW_STEP_JOURNEY_KEYS: Array<keyof JourneyTimestamps> = [
  'submitted',
  'onlineKyc',
  'handover',
  'physicalKyc',
  'backToSource',
  'finalApproval',
  'live',
];

export const AUDIT_TRAIL_COLORS: Record<string, string> = {
  g: 'bg-green-500',
  a: 'bg-amber-500',
  r: 'bg-red-500',
  b: 'bg-blue-500',
};

// "Added by Loadsmart" — the shipper terms Approval fills in on top of what
// onboarding captured (spec: "What Approval adds that onboarding does not
// capture"). POD type is intentionally not asked here.
export const ADDED_BY_LOADSMART_COPY = {
  title: 'Added by Loadsmart',
  badge: 'Approval Fills These',
  shipperAdvance: 'Shipper Advance',
  shipperAdvanceHint: 'Due within 1 day of loading',
  balanceDue: 'Balance Due',
  physicalLr: 'Physical LR',
  lrBooks: 'LR Books Issued',
  lrBooksPlaceholder: 'e.g. 1 book of 20',
  loadingCharges: 'Loading Charges Shipper Pays',
  loadingChargesPlaceholder: 'e.g. Up to ₹2,000 per load',
  loadingChargesHint: 'Preapproved',
  unloadingCharges: 'Unloading Charges Shipper Pays',
  unloadingChargesPlaceholder: 'e.g. Actuals, ask each time',
  billingInstructions: 'Billing Instructions',
  billingInstructionsPlaceholder:
    'e.g. Loading charges up to ₹2,000 are inside the rate; bill only the excess.',
} as const;

export const SHIPPER_ADVANCE_OPTIONS = [
  { value: '0', label: '0%' },
  { value: '25', label: '25%' },
  { value: '50', label: '50%' },
  { value: '75', label: '75%' },
  { value: '90', label: '90%' },
  { value: '100', label: '100%' },
];

export const BALANCE_DUE_OPTIONS = [
  { value: '3', label: '3 days from invoice receipt' },
  { value: '7', label: '7 days from invoice receipt' },
  { value: '10', label: '10 days from invoice receipt' },
  { value: '15', label: '15 days from invoice receipt' },
  { value: '30', label: '30 days from invoice receipt' },
];

export const PHYSICAL_LR_OPTIONS = [
  { id: 'yes', label: 'Yes' },
  { id: 'no', label: 'No, E-LR is Enough' },
] as const;

export const ADDED_BY_LOADSMART_DEFAULTS: AddedByLoadsmartValues = {
  shipperAdvance: '0',
  balanceDue: '30',
  physicalLr: 'yes',
  lrBooks: '',
  loadingCharges: '',
  unloadingCharges: '',
  billingInstructions: '',
};
