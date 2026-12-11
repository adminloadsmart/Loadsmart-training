import type {
  DocumentGateState,
  TrackingDocument,
  TrackingDocumentId,
} from '@/types/components/tracking';
import type { UploadPurpose } from '@/types/file';
import type { ElrRevision, TrackingDocumentType } from '@/types/loadsmart-ops';

/** The names the design uses for each paper, and what each one unlocks. */
export const DOC_META: Record<
  TrackingDocumentId,
  { label: string; numberLabel: string; need: string }
> = {
  lr: {
    label: 'Signed LR',
    numberLabel: 'LR number',
    need: 'Needed to mark delivered. The driver can upload it on the way',
  },
  invoice: {
    label: 'Goods invoice',
    numberLabel: 'Invoice number',
    need: 'Needed to mark Loaded',
  },
  eway: {
    label: 'E-way bill',
    numberLabel: 'E-way bill number',
    need: 'Needed to mark Loaded',
  },
  slip: {
    label: 'Loading slip',
    numberLabel: '',
    need: 'Needed to release the broker advance',
  },
};
export const GATE_ORDER: TrackingDocumentId[] = [
  'lr',
  'invoice',
  'eway',
  'slip',
];
/** What Tracking can add from Upload a document, with where each file is stored, the number
 *  it asks for, and the gate row it fills (if any). */
export const UPLOAD_TYPES: ReadonlyArray<{
  type: TrackingDocumentType;
  label: string;
  purpose: UploadPurpose;
  numberLabel?: string;
  row?: TrackingDocumentId;
}> = [
  {
    type: 'signed_lr',
    label: 'Signed LR',
    purpose: 'trips/lr',
    numberLabel: 'LR number',
    row: 'lr',
  },
  {
    type: 'invoice',
    label: 'Goods invoice',
    purpose: 'loads/invoice',
    numberLabel: 'Invoice number',
    row: 'invoice',
  },
  {
    type: 'eway_bill',
    label: 'E-way bill',
    purpose: 'loads/eway-bill',
    numberLabel: 'E-way bill number',
    row: 'eway',
  },
  {
    type: 'loading_slip',
    label: 'Loading slip',
    purpose: 'loads/loading-slip',
    row: 'slip',
  },
  {
    type: 'weighing_slip',
    label: 'Weighing slip',
    purpose: 'loads/weighing-slip',
    numberLabel: 'Weighing slip number',
  },
  {
    type: 'loading_photo',
    label: 'Loading photo',
    purpose: 'loads/loading-photo',
  },
  { type: 'other', label: 'Other', purpose: 'loads/document' },
];

export const STATE_PILL: Record<
  DocumentGateState,
  { label: string; tone: 'green' | 'amber' | 'muted' }
> = {
  approved: { label: 'Approved', tone: 'green' },
  pending: { label: 'Waiting for review', tone: 'amber' },
  missing: { label: 'Missing', tone: 'muted' },
};

/** Which register document types belong to each row (mirrors mapTrackingDetail). */
export const ROW_DOC_TYPE: Record<
  TrackingDocumentId,
  (docType: string) => boolean
> = {
  invoice: (t) => t.includes('invoice'),
  eway: (t) => t.includes('eway'),
  lr: (t) => t.includes('lr'),
  slip: (t) => t === 'loading_slip',
};

/** The paper's own number (invoice / e-way bill / LR); the register's type name is not one. */
export const numberOf = (doc: TrackingDocument): string | null =>
  doc.file && !/^[a-z_]+$/.test(doc.file) ? doc.file : null;

/** The e-LR's copies, in the order they're handed out. */
export const ELR_COPIES = [
  'Shipper',
  'Consignee',
  'Driver',
  'Transporter',
] as const;

export const CHANGE_LABELS: Record<string, string> = {
  packages: 'Number of packages',
  sealNumber: 'Seal number',
  driverName: 'Driver name',
  driverMobile: 'Driver mobile',
  driverNumber: 'Driver mobile',
  showFreight: 'Freight shown',
  invoiceValue: 'Invoice value',
};
export const REASON_LABELS: Record<string, string> = {
  driver_replaced: 'driver replaced',
  wrong_details: 'wrong details',
  relief_driver: 'relief driver',
  transhipment: 'transhipment',
};

/** "Version 2 · current: Number of packages, Invoice value" / "Version 1, generated". */
export const revisionTitle = (revision: ElrRevision, current: boolean) => {
  const changed = Object.keys(revision.changes ?? {})
    .filter((key) => key !== 'elrNumber')
    .map(
      (key) =>
        CHANGE_LABELS[key] ??
        key.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase())
    );
  const what =
    revision.action === 'issued'
      ? 'generated'
      : revision.action === 'cancelled'
        ? 'cancelled'
        : changed.length
          ? changed.join(', ')
          : (REASON_LABELS[revision.reason ?? ''] ?? 'edited');
  return current
    ? `Version ${revision.revision} · current: ${what}`
    : `Version ${revision.revision}, ${what}`;
};

export const stateOf = (doc: TrackingDocument): DocumentGateState =>
  doc.approved ? 'approved' : doc.file ? 'pending' : 'missing';

/** The backend refuses Tracking's upload over a shipper / driver copy unless that copy was
 *  rejected — review it instead. */
export const isLockedShipperCopy = (doc: TrackingDocument) =>
  doc.source === 'shipper' && Boolean(doc.file) && !doc.rejected;

/** Register documents that have no row of their own (weighing slip, loading photo, other…).
 *  The POD's sides show on the POD tab, the e-LR in its own card. */
export const isExtraDocType = (docType: string) =>
  !docType.startsWith('pod_') &&
  !Object.values(ROW_DOC_TYPE).some((matches) => matches(docType));

const words = (value: string) =>
  value.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase());
export const docTypeLabel = (docType: string) =>
  UPLOAD_TYPES.find((item) => item.type === docType)?.label ?? words(docType);
export const sourceLabel = (source: string) =>
  source === 'console' ? 'Tracking' : words(source);
