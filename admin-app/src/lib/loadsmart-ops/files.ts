import { toast } from 'sonner';

/** Copies text and says so. */
export const copyText = (text: string) =>
  navigator.clipboard
    ?.writeText(text)
    .then(() => toast.success('Copied'))
    .catch(() => toast.error('Could not copy'));

/** Opens a (signed) file link in a new tab. */
export const openUrl = (url: string | null | undefined) => {
  if (url) window.open(url, '_blank', 'noopener,noreferrer');
};

/** The file name at the end of a storage key. */
export const fileNameOf = (fileKey: string) =>
  decodeURIComponent(fileKey.split('/').pop() ?? fileKey);

/** The name to save a file under: its uploaded name, without the storage's UUID prefix. */
export const savedNameOf = (fileKey: string) =>
  fileNameOf(fileKey).replace(
    /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}-/i,
    ''
  );

/** Saves one file under several names (the e-LR's copies). It is fetched once and saved one
 *  name at a time, spaced out, since browsers drop downloads started back to back. */
export async function downloadCopies(
  url: string | null | undefined,
  names: readonly string[]
): Promise<void> {
  if (!url) return;
  let blobUrl: string;
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(String(response.status));
    blobUrl = URL.createObjectURL(await response.blob());
  } catch {
    openUrl(url);
    return;
  }
  for (const [index, name] of names.entries()) {
    if (index) await new Promise((resolve) => window.setTimeout(resolve, 400));
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = name;
    document.body.appendChild(link);
    link.click();
    link.remove();
  }
  window.setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
}

/** Saves a file under the given name; opens it in a new tab when the browser can't fetch it. */
export async function downloadAs(
  url: string | null | undefined,
  name: string
): Promise<void> {
  if (!url) return;
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(String(response.status));
    const blobUrl = URL.createObjectURL(await response.blob());
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = name;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
  } catch {
    openUrl(url);
  }
}
