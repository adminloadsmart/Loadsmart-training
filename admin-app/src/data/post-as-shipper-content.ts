import type {
  PostShipperStatus,
  PostShipperStatusDisplay,
  PostingReasonForm,
  PostingStep,
} from '@/types/components/post-as-shipper';

export const POST_AS_SHIPPER_PAGE = {
  title: 'Post as Shipper',
  crumb: 'Post a load on behalf of a shipper',
  heading: 'Post a load as shipper',
  shipperTitle: 'Shipper',
  searchPlaceholder: 'Search shipper',
  noShippers: 'No shippers match your search.',
  requestSourceLabel: 'Request came by',
  requestSourcePlaceholder: 'Select how the request came',
  fromLabel: 'From',
  fromPlaceholder: 'Name, role and phone of the requester',
  proofLabel: 'Proof of the request',
  proofAttach: 'Attach proof',
  proofReplace: 'Replace proof',
  proofHint: 'Screenshot, email or call note · JPG, PNG or PDF, up to 10 MB',
  reasonNote: 'Kept on the load. The shipper sees who posted it.',
  openAccountFallback: 'Select a shipper first',
  incompleteToast: 'Complete the posting reason first',
  incompleteToastNote:
    'Pick an approved shipper, how the request came, who asked, and attach the proof.',
  loadingShippers: 'Loading shippers…',
  shippersError: 'Could not load the shippers. Try again.',
  notApprovedNote: 'Not approved yet, so loads cannot be posted for them.',
} as const;

export const POSTING_STEPS: readonly PostingStep[] = [
  { id: 'shipper', label: 'Shipper' },
  { id: 'load', label: 'Load' },
  { id: 'review', label: 'Review' },
  { id: 'posted', label: 'Posted' },
];

export const REQUEST_SOURCE_OPTIONS = [
  { value: 'whatsapp', label: 'WhatsApp from the shipper' },
  { value: 'call', label: 'Phone call from the shipper' },
  { value: 'email', label: 'Email from the shipper' },
];

export const EMPTY_REASON_FORM: PostingReasonForm = {
  requestSource: '',
  from: '',
  proofFile: null,
};

export const SHIPPER_STATUS_DISPLAY: Record<
  PostShipperStatus,
  PostShipperStatusDisplay
> = {
  approved: { label: 'Approved', tone: 'green' },
  awaiting: { label: 'Awaiting approval', tone: 'amber' },
};
