'use client';

import * as React from 'react';
import { toast } from 'sonner';

import {
  TrackingCancelButton,
  TrackingDrawer,
  TrackingField,
  TrackingFileBox,
  TrackingPrimaryButton,
} from '@/components/tracking/ui/TrackingDrawer';
import { INPUT_CLASSES } from '@/data/console-ui';
import { UPLOAD_TYPES, isLockedShipperCopy } from '@/data/tracking-documents';
import { acceptForPurpose } from '@/data/upload-policies';
import { usePresignedUpload } from '@/hooks/usePresignedUpload';
import { getApiErrorMessage } from '@/lib/api/getApiErrorMessage';
import { useAddTrackingDocumentMutation } from '@/store/api/loadsmartOpsApi';
import type {
  TrackingDocument,
  TrackingDocumentId,
} from '@/types/components/tracking';
import type {
  AddTrackingDocumentBody,
  TrackingDocumentType,
} from '@/types/loadsmart-ops';

/** `YYYY-MM-DDTHH:mm` in local time, the datetime-local input's value shape. */
const toLocalInput = (date: Date) => {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

/** "Upload a document": the type, the fields that type needs, and the file. */
export function UploadDocumentDrawer({
  loadId,
  reference,
  documents,
  initialType,
  initialEwayExpiry,
  onClose,
  onUploaded,
}: {
  loadId: string;
  reference: string;
  documents: TrackingDocument[];
  /** A gate row's id when opened from that row, else ''. */
  initialType: TrackingDocumentId | '';
  initialEwayExpiry: string;
  onClose: () => void;
  onUploaded?: (id: TrackingDocumentId, fileName: string) => void;
}) {
  const [type, setType] = React.useState<TrackingDocumentType | ''>(
    () => UPLOAD_TYPES.find((item) => item.row === initialType)?.type ?? ''
  );
  const [number, setNumber] = React.useState('');
  const [documentName, setDocumentName] = React.useState('');
  const [expiry, setExpiry] = React.useState(initialEwayExpiry);
  const [file, setFile] = React.useState<File | null>(null);
  const [submitted, setSubmitted] = React.useState(false);
  // Checked on Save (the clock is read then, not while rendering).
  const [expiryPast, setExpiryPast] = React.useState(false);
  const { upload: uploadToStorage, isUploading } = usePresignedUpload();
  const [addDocument, { isLoading: isSaving }] =
    useAddTrackingDocumentMutation();

  // The picker starts at the moment the drawer opened: an e-way bill can't be valid till the past.
  const [minExpiry] = React.useState(() => toLocalInput(new Date()));
  const meta = UPLOAD_TYPES.find((item) => item.type === type);
  const doc = meta?.row
    ? documents.find((item) => item.id === meta.row)
    : undefined;
  const locked = doc ? isLockedShipperCopy(doc) : false;
  // The signed LR's number defaults to the issued e-LR's, so only the others require one.
  const numberRequired = Boolean(meta?.numberLabel) && type !== 'signed_lr';
  const errors = {
    type: !type
      ? 'Choose the document type.'
      : locked
        ? "The shipper's copy is on file. Review it instead."
        : undefined,
    number:
      meta?.numberLabel && numberRequired && !number.trim()
        ? `Enter the ${meta.numberLabel.toLowerCase()}.`
        : undefined,
    documentName:
      type === 'other' && !documentName.trim()
        ? 'Name the document.'
        : undefined,
    expiry:
      type !== 'eway_bill'
        ? undefined
        : !expiry
          ? 'Enter the validity date.'
          : expiryPast
            ? 'The validity has already passed. Enter a date and time ahead.'
            : undefined,
    file: !file ? 'Attach the file.' : undefined,
  };
  const show = (key: keyof typeof errors) =>
    submitted ? errors[key] : undefined;

  const bodyOf = (fileKey: string): AddTrackingDocumentBody | null => {
    const value = number.trim();
    switch (type) {
      case 'signed_lr':
        return {
          docType: type,
          fileKey,
          ...(value ? { lrNumber: value } : {}),
        };
      case 'invoice':
        return { docType: type, fileKey, invoiceNumber: value };
      case 'eway_bill':
        return {
          docType: type,
          fileKey,
          ewayBillNumber: value,
          expiresAt: new Date(expiry).toISOString(),
        };
      case 'weighing_slip':
        return { docType: type, fileKey, weighingSlipNumber: value };
      case 'other':
        return { docType: type, fileKey, documentName: documentName.trim() };
      case 'loading_slip':
      case 'loading_photo':
        return { docType: type, fileKey };
      default:
        return null;
    }
  };

  const save = async () => {
    setSubmitted(true);
    const past =
      type === 'eway_bill' &&
      Boolean(expiry) &&
      new Date(expiry).getTime() <= Date.now();
    setExpiryPast(past);
    if (past || Object.values(errors).some(Boolean) || !meta || !file) return;
    try {
      const record = await uploadToStorage(file, meta.purpose);
      const body = bodyOf(record.key);
      if (!body) return;
      await addDocument({ loadId, body }).unwrap();
      if (meta.row) onUploaded?.(meta.row, record.originalFileName);
      toast.success(`${meta.label} uploaded`);
      onClose();
    } catch (error) {
      toast.error(`${meta.label} upload failed`, {
        description: getApiErrorMessage(error),
      });
    }
  };

  return (
    <TrackingDrawer
      open
      onClose={onClose}
      title="Upload a document"
      subtitle={`${reference} · documents you upload count as approved`}
      footer={
        <>
          <TrackingCancelButton onClick={onClose} />
          <TrackingPrimaryButton
            onClick={() => void save()}
            disabled={isUploading || isSaving}
          >
            {isUploading || isSaving ? 'Uploading…' : 'Upload'}
          </TrackingPrimaryButton>
        </>
      }
    >
      <TrackingField
        id="doc-type"
        label="Document type"
        required
        error={show('type')}
      >
        <select
          id="doc-type"
          value={type}
          onChange={(event) =>
            setType(event.target.value as TrackingDocumentType | '')
          }
          aria-invalid={Boolean(show('type'))}
          className={INPUT_CLASSES}
        >
          <option value="">Choose</option>
          {UPLOAD_TYPES.map((item) => (
            <option key={item.type} value={item.type}>
              {item.label}
            </option>
          ))}
        </select>
      </TrackingField>
      {meta?.numberLabel ? (
        <TrackingField
          id="doc-number"
          label={meta.numberLabel}
          required={numberRequired}
          hint={
            type === 'signed_lr'
              ? "Leave empty to use the issued e-LR's number."
              : undefined
          }
          error={show('number')}
        >
          <input
            id="doc-number"
            type="text"
            value={number}
            maxLength={50}
            onChange={(event) => setNumber(event.target.value)}
            aria-invalid={Boolean(show('number'))}
            className={INPUT_CLASSES}
          />
        </TrackingField>
      ) : null}
      {type === 'other' ? (
        <TrackingField
          id="doc-name"
          label="Document name"
          required
          error={show('documentName')}
        >
          <input
            id="doc-name"
            type="text"
            value={documentName}
            maxLength={120}
            onChange={(event) => setDocumentName(event.target.value)}
            aria-invalid={Boolean(show('documentName'))}
            className={INPUT_CLASSES}
          />
        </TrackingField>
      ) : null}
      {type === 'eway_bill' ? (
        <TrackingField
          id="doc-expiry"
          label="Valid till"
          required
          error={show('expiry')}
          hint="Update this when the shipper extends the e-way bill."
        >
          <input
            id="doc-expiry"
            type="datetime-local"
            value={expiry}
            min={minExpiry}
            onChange={(event) => {
              setExpiry(event.target.value);
              setExpiryPast(false);
            }}
            aria-invalid={Boolean(show('expiry'))}
            className={INPUT_CLASSES}
          />
        </TrackingField>
      ) : null}
      <TrackingField label="File" required error={show('file')}>
        <TrackingFileBox
          id="doc-file"
          file={file}
          accept={acceptForPurpose(meta?.purpose ?? 'loads/document')}
          onFile={setFile}
          invalid={Boolean(show('file'))}
        />
      </TrackingField>
    </TrackingDrawer>
  );
}
