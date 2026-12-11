// Step 2 of the upload flow (see FILE_UPLOAD.md) — a raw multipart POST
// straight to S3 using the presigned fields from POST /files. This is
// deliberately NOT an RTK Query endpoint: it doesn't go through baseApi
// (no Authorization header, no JSON, a different origin entirely), and a
// non-2xx response here is S3's XML error shape, not this API's JSON error
// envelope — callers must handle it as a distinct failure path.
export async function uploadFileToStorage(
  uploadUrl: string,
  uploadFields: Record<string, string>,
  file: File
): Promise<void> {
  const form = new FormData();
  Object.entries(uploadFields).forEach(([key, value]) =>
    form.append(key, value)
  );
  form.append('file', file); // must be appended last

  const response = await fetch(uploadUrl, { method: 'POST', body: form });
  if (!response.ok) {
    throw new Error(
      `Upload to storage failed (${response.status}). Try again.`
    );
  }
}
