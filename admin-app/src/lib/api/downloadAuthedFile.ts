import { getBackendApiUrl } from '@/lib/api/apiBaseUrl';

/**
 * Downloads a file the API streams (an Excel export) with the session's access token, and saves
 * it under `fileName`. Throws with the server's message when the request fails.
 */
export async function downloadAuthedFile(
  path: string,
  params: Record<string, string | number | boolean>,
  accessToken: string | null,
  fileName: string
): Promise<void> {
  const query = new URLSearchParams(
    Object.entries(params).map(([key, value]) => [key, String(value)])
  ).toString();
  const response = await fetch(
    `${getBackendApiUrl(path)}${query ? `?${query}` : ''}`,
    {
      credentials: 'include',
      headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : {},
    }
  );
  if (!response.ok) {
    let message = `Download failed (${response.status})`;
    try {
      const body = (await response.json()) as { message?: string };
      if (body.message) message = body.message;
    } catch {
      // Not JSON — keep the status message.
    }
    throw new Error(message);
  }
  const url = URL.createObjectURL(await response.blob());
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
