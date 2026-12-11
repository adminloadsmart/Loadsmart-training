import type { ApplicationDocument, PipTone } from '@/types/common';
import type {
  DocumentType,
  OrganisationDetail,
  OrganisationJourneyStage,
} from '@/types/organisation';

export const ORGANISATION_JOURNEY_STAGE_LABELS: Record<
  OrganisationJourneyStage,
  { label: string; tone: PipTone }
> = {
  application_submitted: { label: 'Application Submitted', tone: 'blue' },
  online_kyc: { label: 'Online KYC', tone: 'blue' },
  online_kyc_completed: { label: 'Online KYC Completed', tone: 'teal' },
  physical_kyc: { label: 'Physical KYC', tone: 'orange' },
  physical_kyc_handover: { label: 'Physical KYC Handover', tone: 'orange' },
  physical_kyc_completed: { label: 'Physical KYC Completed', tone: 'orange' },
  final_approval: { label: 'Final Approval', tone: 'amber' },
  approved: { label: 'Approved', tone: 'green' },
  rejected: { label: 'Rejected', tone: 'red' },
};

// Casing chosen to match docColor()'s substring checks (GST/PAN/Aadhaar/Shop)
// in QueuePanels.tsx, so real document thumbnails keep the same color-coding
// the mock data had.
export const DOCUMENT_TYPE_LABELS: Record<DocumentType, string> = {
  gst_certificate: 'GST Certificate',
  pan: 'PAN',
  udyam: 'Udyam',
  aadhaar: 'Aadhaar',
  cin: 'CIN',
  shop_establishment: 'Shop & Establishment',
  shopboard_premises_photo: 'Shopboard / Premises Photo',
};

// Label for a document's registration number in the doc preview drawer —
// only the types that actually carry one (shopboard_premises_photo is a
// photo, never has a documentNumber).
export const DOCUMENT_NUMBER_LABELS: Partial<Record<DocumentType, string>> = {
  gst_certificate: 'GST No.',
  udyam: 'Udyam Number',
  cin: 'CIN',
  shop_establishment: 'Shop & Establishment No.',
};

export const DOC_STATUS_MAP: Record<
  OrganisationDetail['documents'][number]['verificationStatus'],
  ApplicationDocument['status']
> = {
  pending: 'Pending',
  verified: 'Valid',
  invalid: 'Invalid',
};
