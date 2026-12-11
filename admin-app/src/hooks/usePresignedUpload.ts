'use client';

import * as React from 'react';

import { validateFileForPurpose } from '@/data/upload-policies';
import { uploadFileToStorage } from '@/lib/api/uploadFileToStorage';
import {
  useConfirmFileUploadMutation,
  useRequestFileUploadMutation,
} from '@/store/api/storageApi';
import type { FileRecord, UploadPurpose } from '@/types/file';

// Generic presigned-URL upload: POST /files (reserve + presigned S3 POST)
// → raw POST to S3 → POST /files/:id/confirm. The purpose is chosen per call
// (a load's invoice, e-way bill and POD each have their own), and the file is
// checked against that purpose's size and type limits first. Resolves to the
// confirmed file record (`.key` references it, `.originalFileName` displays it).
export function usePresignedUpload() {
  const [requestFileUpload] = useRequestFileUploadMutation();
  const [confirmFileUpload] = useConfirmFileUploadMutation();
  const [isUploading, setIsUploading] = React.useState(false);

  const upload = React.useCallback(
    async (file: File, purpose: UploadPurpose): Promise<FileRecord> => {
      const validationError = validateFileForPurpose(file, purpose);
      if (validationError) throw new Error(validationError);

      setIsUploading(true);
      try {
        const {
          file: fileRecord,
          uploadUrl,
          uploadFields,
        } = await requestFileUpload({
          purpose,
          fileName: file.name,
          mimeType: file.type,
          sizeBytes: file.size,
        }).unwrap();
        await uploadFileToStorage(uploadUrl, uploadFields, file);
        return await confirmFileUpload(fileRecord.id).unwrap();
      } finally {
        setIsUploading(false);
      }
    },
    [requestFileUpload, confirmFileUpload]
  );

  return { upload, isUploading };
}
