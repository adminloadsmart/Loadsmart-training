'use client';

import { ExternalLink, FileText, FileX } from 'lucide-react';

import { useGetFileByKeyQuery } from '@/store/api/storageApi';

/** One stored photo, resolved from its storage key; click to open it full size. */
export function LicencePhoto({
  fileKey,
  url: readyUrl,
  label,
  className = 'h-32',
}: {
  fileKey: string | null;
  /** A link the page already signed; when set the file isn't looked up again. */
  url?: string | null;
  label: string;
  className?: string;
}) {
  const { data, isFetching, isError } = useGetFileByKeyQuery(fileKey ?? '', {
    skip: !fileKey || Boolean(readyUrl),
  });
  const url = readyUrl ?? data?.downloadUrl ?? null;
  const failedToLoad =
    Boolean(fileKey) &&
    !readyUrl &&
    !isFetching &&
    (isError || !data?.downloadUrl);
  const isPdf = readyUrl
    ? /\.pdf(\?|$)/i.test(fileKey ?? '')
    : data?.file?.mimeType === 'application/pdf';

  return (
    <div className="flex flex-col gap-1">
      <span className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-muted-foreground">
        {label}
      </span>
      {url && !isPdf ? (
        <a href={url} target="_blank" rel="noopener noreferrer">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={url}
            alt={label}
            className={`${className} w-full rounded-xl border border-border bg-muted/30 object-contain`}
          />
        </a>
      ) : url ? (
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className={`${className} group flex flex-col items-center justify-center gap-2 rounded-xl border border-border bg-muted/30 transition-colors hover:border-primary/40 hover:bg-primary/5`}
        >
          <span className="flex size-10 items-center justify-center rounded-lg bg-red-50 text-red-600">
            <FileText className="size-5" />
          </span>
          <span className="text-[12px] font-medium text-foreground">
            {label} · PDF
          </span>
          <span className="inline-flex items-center gap-1 rounded-md border border-border bg-card px-2.5 py-1 text-[11.5px] font-semibold text-primary group-hover:border-primary/40">
            <ExternalLink className="size-3" />
            Open PDF
          </span>
        </a>
      ) : (
        <div
          className={`${className} flex flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-border text-[12px] ${
            failedToLoad ? 'text-destructive' : 'text-muted-foreground'
          }`}
        >
          <FileX className="size-5" />
          {fileKey && isFetching
            ? 'Loading…'
            : failedToLoad
              ? "Couldn't load file"
              : 'Not uploaded'}
        </div>
      )}
    </div>
  );
}
