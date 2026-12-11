import { getBackendApiUrl } from '@/lib/api/apiBaseUrl';
import { baseApi } from '@/store/api/baseApi';
import type { ApiDataResponse } from '@/types/auth';
import type {
  FileRecord,
  FileWithDownloadUrl,
  RequestFileUploadBody,
  RequestFileUploadData,
} from '@/types/file';

const unwrap = <T>(response: ApiDataResponse<T>) => response.data;

export const storageApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // Resolves a stored `fileKey` (e.g. an organisation document) to a fresh presigned S3
    // download URL — never cached across sessions since the URL itself expires.
    getFileByKey: builder.query<FileWithDownloadUrl, string>({
      query: (key) => ({
        url: getBackendApiUrl('files/by-key'),
        params: { key },
      }),
      transformResponse: unwrap<FileWithDownloadUrl>,
    }),

    // Step 1 of the upload flow — reserves a file record and returns a
    // presigned S3 POST (uploadUrl/uploadFields). Step 2 (the actual byte
    // upload) goes straight to S3 via uploadFileToStorage, not through this
    // API — see FILE_UPLOAD.md.
    requestFileUpload: builder.mutation<
      RequestFileUploadData,
      RequestFileUploadBody
    >({
      query: (body) => ({
        url: getBackendApiUrl('files'),
        method: 'POST',
        body,
      }),
      transformResponse: unwrap<RequestFileUploadData>,
    }),

    // Step 3 — call immediately after the S3 upload succeeds. A no-op if
    // already confirmed, so safe to retry.
    confirmFileUpload: builder.mutation<FileRecord, string>({
      query: (fileId) => ({
        url: getBackendApiUrl(`files/${fileId}/confirm`),
        method: 'POST',
      }),
      transformResponse: unwrap<FileRecord>,
    }),
  }),
});

export const {
  useGetFileByKeyQuery,
  useLazyGetFileByKeyQuery,
  useRequestFileUploadMutation,
  useConfirmFileUploadMutation,
} = storageApi;
