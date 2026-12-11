'use client';

import * as React from 'react';
import { toast } from 'sonner';

import { getApiErrorMessage } from '@/lib/api/getApiErrorMessage';
import { useLazyGetFileByKeyQuery } from '@/store/api/storageApi';

/** Signed links to Payables' files: payment advices and the load's papers. */
export function useApFile() {
  const [resolve] = useLazyGetFileByKeyQuery();
  const urlOf = React.useCallback(
    async (key: string) => {
      const { downloadUrl } = await resolve(key).unwrap();
      if (!downloadUrl) throw new Error('The file is not available');
      return downloadUrl;
    },
    [resolve]
  );
  /** Opens the file in a new tab. */
  const open = React.useCallback(
    async (key: string) => {
      try {
        window.open(await urlOf(key), '_blank', 'noopener,noreferrer');
      } catch (error) {
        toast.error(getApiErrorMessage(error));
      }
    },
    [urlOf]
  );
  return { open, urlOf };
}
