'use client';

import * as React from 'react';

import { validateFileForPurpose } from '@/data/upload-policies';
import { uploadFileToStorage } from '@/lib/api/uploadFileToStorage';
import { useUpsertDocumentFileMutation } from '@/store/api/organisationsApi';
import {
  useConfirmFileUploadMutation,
  useRequestFileUploadMutation,
} from '@/store/api/storageApi';
import type { UpsertDocumentFileBody } from '@/types/organisation';

const purposeForDocumentType = (
  documentType: string | undefined
): 'kyc' | 'organizations/shopboard-premises' =>
  documentType === 'shopboard_premises_photo'
    ? 'organizations/shopboard-premises'
    : 'kyc';

export const validateDocumentFile = (
  file: File,
  documentType: string | undefined
): string | null =>
  validateFileForPurpose(file, purposeForDocumentType(documentType));

type UploadArgs = {
  file: File;
  organizationId: string;
  documentType: UpsertDocumentFileBody['documentType'];
  // Which slot this file fills on the document — defaults to front.
  side?: 'front' | 'back';
  // The document's current fileKey/backFileKey (whichever `side` isn't
  // replacing). `fileKey` is a required field on every call to this
  // endpoint, not just on create — and only `documentNumber` is documented
  // as "kept as-is if omitted" (ORGANIZATION_DOCUMENTS_ADMIN.md §3.2), so
  // to avoid silently wiping the other side we always resend both.
  existingFileKey?: string | null;
  existingBackFileKey?: string | null;
};

// Orchestrates the 3-step storage upload (POST /files → raw S3 POST →
// POST /files/:id/confirm, see FILE_UPLOAD.md) and then upserts the
// resulting file.key onto the organisation's document record via a single
// POST — the backend replaces the file whether or not that documentType
// already has one, and resets verificationStatus to "pending" as a side
// effect (ORGANIZATION_DOCUMENTS_ADMIN.md §3).
export function useUploadOrganisationDocument() {
  const [requestFileUpload] = useRequestFileUploadMutation();
  const [confirmFileUpload] = useConfirmFileUploadMutation();
  const [upsertDocumentFile] = useUpsertDocumentFileMutation();
  const [isUploading, setIsUploading] = React.useState(false);

  const upload = React.useCallback(
    async ({
      file,
      organizationId,
      documentType,
      side = 'front',
      existingFileKey,
      existingBackFileKey,
    }: UploadArgs) => {
      const validationError = validateDocumentFile(file, documentType);
      if (validationError) {
        throw new Error(validationError);
      }
      if (side === 'back' && !existingFileKey) {
        throw new Error(
          'This Document has No Front File Yet — Upload the Front Side First.'
        );
      }

      setIsUploading(true);
      try {
        const {
          file: fileRecord,
          uploadUrl,
          uploadFields,
        } = await requestFileUpload({
          purpose: purposeForDocumentType(documentType),
          fileName: file.name,
          mimeType: file.type,
          sizeBytes: file.size,
        }).unwrap();

        await uploadFileToStorage(uploadUrl, uploadFields, file);
        await confirmFileUpload(fileRecord.id).unwrap();

        await upsertDocumentFile({
          organizationId,
          documentType,
          fileKey: side === 'back' ? existingFileKey! : fileRecord.key,
          ...((side === 'front' ? existingBackFileKey : fileRecord.key) && {
            backFileKey:
              side === 'front' ? existingBackFileKey! : fileRecord.key,
          }),
        }).unwrap();
      } finally {
        setIsUploading(false);
      }
    },
    [requestFileUpload, confirmFileUpload, upsertDocumentFile]
  );

  return { upload, isUploading };
}
