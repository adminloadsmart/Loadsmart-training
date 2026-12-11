import { toast as sonner } from 'sonner';

import { commit, overlay } from '@/components/receivables/model/store';
import { validateFileForPurpose } from '@/data/upload-policies';
import { getApiErrorMessage } from '@/lib/api/getApiErrorMessage';
import { uploadFileToStorage } from '@/lib/api/uploadFileToStorage';
import type { AppDispatch } from '@/store';
import { storageApi } from '@/store/api/storageApi';
import type { UploadPurpose } from '@/types/file';

// Changes go to the server from plain functions, so the screen hands over its dispatch once.
let dispatch: AppDispatch | null = null;
export const setDispatch = (next: AppDispatch) => {
  dispatch = next;
};

type Sent = { unwrap: () => Promise<unknown> };
export const send = <T = unknown>(action: unknown): Promise<T> =>
  (
    dispatch!(action as Parameters<AppDispatch>[0]) as unknown as Sent
  ).unwrap() as Promise<T>;

let busy = false;

/** Runs a change: closes the drawer and says so when the server accepts it, else shows the
 *  server's reason and leaves the form as typed. A second click while it runs does nothing. */
export async function run(
  change: () => Promise<unknown>,
  message?: string,
  after?: () => void
): Promise<boolean> {
  if (busy) return false;
  busy = true;
  try {
    await change();
    overlay.drawer = null;
    if (message) sonner.success(message);
    after?.();
    return true;
  } catch (error) {
    sonner.error(
      error instanceof Error ? error.message : getApiErrorMessage(error)
    );
    return false;
  } finally {
    busy = false;
    commit();
  }
}

/** Uploads a file for the given purpose and returns the key the API takes. */
export async function upload(
  file: File,
  purpose: UploadPurpose
): Promise<string> {
  const problem = validateFileForPurpose(file, purpose);
  if (problem) throw new Error(problem);
  const {
    file: record,
    uploadUrl,
    uploadFields,
  } = await send<{
    file: { id: string };
    uploadUrl: string;
    uploadFields: Record<string, string>;
  }>(
    storageApi.endpoints.requestFileUpload.initiate({
      purpose,
      fileName: file.name,
      mimeType: file.type,
      sizeBytes: file.size,
    })
  );
  await uploadFileToStorage(uploadUrl, uploadFields, file);
  const confirmed = await send<{ key: string }>(
    storageApi.endpoints.confirmFileUpload.initiate(record.id)
  );
  return confirmed.key;
}

/** Opens a stored file in a new tab through a signed link. */
export async function openFile(key: string) {
  try {
    const { downloadUrl } = await send<{ downloadUrl: string | null }>(
      storageApi.endpoints.getFileByKey.initiate(key, { forceRefetch: true })
    );
    if (!downloadUrl) throw new Error('The file is not available');
    window.open(downloadUrl, '_blank', 'noopener,noreferrer');
  } catch (error) {
    sonner.error(
      error instanceof Error ? error.message : getApiErrorMessage(error)
    );
  }
}
