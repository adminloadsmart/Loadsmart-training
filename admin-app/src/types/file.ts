export type FileStatus = 'pending' | 'confirmed' | 'failed';

export type FileRecord = {
  id: string;
  key: string;
  originalFileName: string;
  mimeType: string;
  sizeBytes: number;
  status: FileStatus;
  confirmedAt: string | null;
  createdAt: string;
};

// downloadUrl is a presigned S3 GET URL — only non-null once the file is confirmed.
export type FileWithDownloadUrl = {
  file: FileRecord;
  downloadUrl: string | null;
};

// Mirrors UPLOAD_PURPOSES in the backend's storage.constants.ts. A purpose the
// backend does not list is rejected by POST /files, so keep this in step with it
// (the size and type limits live in data/upload-policies.ts).
export const UPLOAD_PURPOSES = [
  'kyc',
  'trips/pod',
  'trips/lr',
  'masters/vehicle',
  'masters/driver',
  'organizations/shopboard-premises',
  'profile',
  'driver/profile',
  'loads/invoice',
  'loads/eway-bill',
  'loads/payment-proof',
  'loads/issue',
  'maintenance/invoice',
  'loads/loading-photo',
  'loads/weighing-slip',
  'loads/memo',
  'loads/charge-proof',
  'loads/posting-request',
  'loads/claim-evidence',
  'loads/loading-slip',
  'loads/document',
] as const;

export type UploadPurpose = (typeof UPLOAD_PURPOSES)[number];

export type RequestFileUploadBody = {
  purpose: UploadPurpose;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
};

export type RequestFileUploadData = {
  file: FileRecord;
  uploadUrl: string;
  uploadFields: Record<string, string>;
};
