'use client';

import * as React from 'react';
import { ChevronLeft, ChevronRight, ZoomIn, ZoomOut } from 'lucide-react';

import {
  TransformComponent,
  TransformWrapper,
  type ReactZoomPanPinchContentRef,
} from 'react-zoom-pan-pinch';

import { CommonCopyButton } from '@/components/admin/ui/CommonCopyButton';
import { CommonDrawer as QueueDrawer } from '@/components/admin/ui/CommonDrawer';
import { CommonLoader } from '@/components/admin/ui/CommonLoader';
import { Pip } from '@/components/admin/ui/Pip';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  DOCUMENT_REJECTION_REASONS,
  REJECTION_REASONS_FULL,
  activeFieldCount,
  docColor,
} from '@/data/verification-queue-data';
import { FIELD_AGENT_TEAM } from '@/data/employees-data';
import { DOCUMENT_NUMBER_LABELS } from '@/data/organisations-data';
import { getApiErrorMessage } from '@/lib/api/getApiErrorMessage';
import { cn } from '@/lib/utils';
import { useGetStaffQuery } from '@/store/api/organisationsApi';
import { useGetFileByKeyQuery } from '@/store/api/storageApi';
import type { ApplicationAddress, ApplicationDocument } from '@/types/common';
import { REPLACEABLE_DOCUMENT_TYPES } from '@/types/organisation';
import type { DocumentType } from '@/types/organisation';
import type { FileRecord } from '@/types/file';
import type {
  AddressBlockProps,
  AuditTrailProps,
  DenyDrawerProps,
  DocPreviewDrawerProps,
  DocSvgProps,
  HandoverDrawerProps,
  MarkInvalidDrawerProps,
  RejectDrawerProps,
} from '@/types/components/verification-queue';

export { QueueDrawer };

// ── Zoom controls — shared by the front/back preview panes in the doc
// preview modal. CSS-transform based (no extra dependency): images scale
// in place, PDFs scale the iframe's natural size so the embedded viewer
// renders at that size rather than just stretching pixels. ────────────────

const ZOOM_MIN = 0.5;
const ZOOM_MAX = 3;
const ZOOM_STEP = 0.25;

function useZoom() {
  const [zoom, setZoom] = React.useState(1);
  return {
    zoom,
    zoomIn: () =>
      setZoom((z) => Math.min(ZOOM_MAX, +(z + ZOOM_STEP).toFixed(2))),
    zoomOut: () =>
      setZoom((z) => Math.max(ZOOM_MIN, +(z - ZOOM_STEP).toFixed(2))),
    reset: () => setZoom(1),
  };
}

function ZoomControls({
  zoom,
  onZoomIn,
  onZoomOut,
}: {
  zoom: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
}) {
  return (
    <div className="flex items-center gap-1 rounded-lg border border-border bg-card/95 px-1 py-1 shadow-md backdrop-blur-sm">
      <button
        type="button"
        onClick={onZoomOut}
        disabled={zoom <= ZOOM_MIN}
        aria-label="Zoom out"
        className="flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
      >
        <ZoomOut className="h-3.5 w-3.5" />
      </button>
      <span className="min-w-[3.5ch] px-0.5 text-center text-[11px] font-semibold tabular-nums text-muted-foreground">
        {Math.round(zoom * 100)}%
      </span>
      <button
        type="button"
        onClick={onZoomIn}
        disabled={zoom >= ZOOM_MAX}
        aria-label="Zoom in"
        className="flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
      >
        <ZoomIn className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

// ── Zoomed image — pan/zoom/pinch delegated to react-zoom-pan-pinch
// rather than hand-rolled. Bounds, drag, wheel-zoom and pinch-zoom are
// all computed by the library from measured element sizes, not from a
// scroll container's browser-dependent notion of "scrollable overflow"
// — the class of bug the hand-rolled version kept tripping on. The
// content pane is forced to fill the wrapper (h-full/w-full) so the
// image can sit centered inside it via ordinary object-contain; the
// library then scales that whole pane uniformly, image included.
//
// Zoom buttons go through the `ref` API (not the children-as-function
// render prop) and the displayed percentage is tracked via `onTransform`
// — the render prop's `state` is a snapshot taken whenever TransformWrapper
// itself last rendered, not a subscription, so it doesn't update on drag/
// wheel/pinch: it would show a stale percentage even though the pan/zoom
// underneath is working correctly. ──────────────────────────────────────
function ZoomableImage({ src, alt }: { src: string; alt: string }) {
  const apiRef = React.useRef<ReactZoomPanPinchContentRef>(null);
  const [scale, setScale] = React.useState(1);

  return (
    <div className="relative h-full w-full overflow-hidden rounded-lg border border-border bg-muted/10 p-2">
      <TransformWrapper
        ref={apiRef}
        initialScale={1}
        minScale={ZOOM_MIN}
        maxScale={ZOOM_MAX}
        centerOnInit
        wheel={{ step: 0.15 }}
        doubleClick={{ mode: 'toggle' }}
        onTransform={(_ref, state) => setScale(state.scale)}
      >
        <TransformComponent
          wrapperClass="!h-full !w-full !cursor-grab active:!cursor-grabbing"
          contentClass="!flex !h-full !w-full !items-center !justify-center"
        >
          {/* Presigned S3 URL — next/image can't optimize an expiring, query-signed URL. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={src}
            alt={alt}
            draggable={false}
            className="max-h-full max-w-full select-none rounded object-contain"
          />
        </TransformComponent>
      </TransformWrapper>
      <div className="absolute top-4 right-4 z-10">
        <ZoomControls
          zoom={scale}
          onZoomIn={() => apiRef.current?.zoomIn(ZOOM_STEP)}
          onZoomOut={() => apiRef.current?.zoomOut(ZOOM_STEP)}
        />
      </div>
    </div>
  );
}

// ── PDF preview — same idea, still a manual iframe zoom (the library
// can't reach into a cross-origin iframe's own scroll/pointer handling)
// but with its own floating controls now that zoom is no longer a
// prop threaded down from the drawer body. ─────────────────────────────
function PdfFilePreview({ src, title }: { src: string; title: string }) {
  const { zoom, zoomIn, zoomOut } = useZoom();
  return (
    <div className="relative h-full w-full overflow-hidden rounded-lg border border-border">
      <div className="h-full w-full overflow-auto">
        <iframe
          src={src}
          title={title}
          className="rounded-lg"
          style={{
            width: `${zoom * 100}%`,
            height: `${zoom * 100}%`,
            minWidth: '100%',
            minHeight: '100%',
          }}
        />
      </div>
      <div className="absolute top-4 right-4 z-10">
        <ZoomControls zoom={zoom} onZoomIn={zoomIn} onZoomOut={zoomOut} />
      </div>
    </div>
  );
}

// ── Renders the actual uploaded file (image/PDF) or an appropriate
// fallback for missing/unconfirmed/unsupported files. Fills its parent —
// the caller controls the box size. Each file type owns its own zoom
// state and floating controls now (see ZoomableImage/PdfFilePreview),
// so there's nothing to thread through from here. ──────────────────────
function DocFilePreview({
  fileKey,
  file,
  downloadUrl,
  isLoading,
  isError,
}: {
  fileKey: string | null | undefined;
  file: FileRecord | undefined;
  downloadUrl: string | null | undefined;
  isLoading: boolean;
  isError: boolean;
}) {
  const boxClass =
    'flex h-full w-full items-center justify-center rounded-lg border border-border bg-muted/20 text-center text-[12.5px] text-muted-foreground';

  if (!fileKey) {
    return <div className={boxClass}>No File on Record for this Document.</div>;
  }
  if (isLoading) {
    return (
      <div className={boxClass}>
        <CommonLoader className="size-8" label="Loading Preview…" />
      </div>
    );
  }
  if (isError) {
    return (
      <div className={boxClass}>Couldn&apos;t load this file. Try again.</div>
    );
  }
  if (!downloadUrl || !file) {
    return <div className={boxClass}>Upload Not Confirmed Yet.</div>;
  }

  if (file.mimeType.startsWith('image/')) {
    return <ZoomableImage src={downloadUrl} alt={file.originalFileName} />;
  }

  if (file.mimeType === 'application/pdf') {
    return <PdfFilePreview src={downloadUrl} title={file.originalFileName} />;
  }

  return (
    <div className={boxClass}>
      Preview Isn&apos;t Supported for this File Type.
    </div>
  );
}

// ── Doc preview SVG (client-side rendered document thumbnail) ─────────────

export function DocSVG({ name, large = false }: DocSvgProps) {
  const c = docColor(name);
  const W = large ? 340 : 54;
  const H = large ? 440 : 70;
  const label = name.length > 22 ? name.slice(0, 21) + '…' : name;
  return (
    <svg
      width={W}
      height={H}
      viewBox="0 0 100 130"
      style={{
        borderRadius: large ? 10 : 6,
        boxShadow: `0 ${large ? 8 : 2}px ${large ? 26 : 6}px rgba(11,26,43,.18)`,
        display: 'block',
      }}
    >
      <rect width="100" height="130" fill="#fff" />
      <rect width="100" height="26" fill={c} />
      <text
        x="7"
        y="12"
        fill="#fff"
        fontSize="7.4"
        fontWeight="800"
        fontFamily="Poppins,Inter,sans-serif"
      >
        {label}
      </text>
      <text
        x="7"
        y="21"
        fill="#ffffffcc"
        fontSize="4.6"
        fontFamily="Inter,sans-serif"
      >
        GOVERNMENT OF INDIA · CERTIFICATE
      </text>
      {[38, 47, 56, 65, 74, 83].map((y, i) => (
        <rect
          key={y}
          x="8"
          y={y}
          width={[84, 66, 78, 52, 72, 44][i]}
          height="3.6"
          rx="1.8"
          fill="#E5E7EB"
        />
      ))}
      <rect x="8" y="96" width="40" height="22" rx="3" fill="#F3F4F6" />
      <text
        x="12"
        y="109"
        fontSize="4.6"
        fill="#9CA3AF"
        fontFamily="Inter,sans-serif"
      >
        PHOTO / QR
      </text>
      <circle
        cx="78"
        cy="107"
        r="12"
        fill="none"
        stroke={c}
        strokeWidth="1.6"
        strokeDasharray="3 2"
      />
      <text
        x="78"
        y="109"
        fontSize="4.2"
        fill={c}
        textAnchor="middle"
        fontWeight="700"
        fontFamily="Inter,sans-serif"
      >
        VERIFY
      </text>
      <text
        x="50"
        y="66"
        fontSize={large ? 13 * 2.4 : 3.4 * 2.4}
        fill="rgba(17,24,39,.07)"
        textAnchor="middle"
        transform="rotate(-24 50 66)"
        fontWeight="900"
        fontFamily="Poppins,sans-serif"
      >
        SPECIMEN
      </text>
    </svg>
  );
}

// ── Doc thumbnail — the real uploaded image/PDF at DocSVG's size, so the
// document row shows what was actually submitted instead of a mock
// specimen. Falls back to DocSVG while loading, on error, or for file
// types with no visual preview (matches DocFilePreview's fallbacks). ─────

export function DocThumbnail({
  name,
  fileKey,
  large = false,
}: {
  name: string;
  fileKey: string | null | undefined;
  large?: boolean;
}) {
  const { data, isLoading, isError } = useGetFileByKeyQuery(fileKey ?? '', {
    skip: !fileKey,
  });

  const W = large ? 340 : 54;
  const H = large ? 440 : 70;
  const radius = large ? 10 : 6;
  const shadow = `0 ${large ? 8 : 2}px ${large ? 26 : 6}px rgba(11,26,43,.18)`;

  if (!fileKey || isLoading || isError || !data?.downloadUrl) {
    return <DocSVG name={name} large={large} />;
  }

  const { file, downloadUrl } = data;

  if (file.mimeType.startsWith('image/')) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={downloadUrl}
        alt={file.originalFileName}
        width={W}
        height={H}
        style={{ width: W, height: H, borderRadius: radius, boxShadow: shadow }}
        className="shrink-0 object-cover"
      />
    );
  }

  if (file.mimeType === 'application/pdf') {
    // Render the PDF at 3x this thumbnail's size, then scale the whole
    // frame down — gives a legible miniature of the actual first page
    // instead of the browser trying to lay out a native viewer this small.
    return (
      <div
        style={{ width: W, height: H, borderRadius: radius, boxShadow: shadow }}
        className="shrink-0 overflow-hidden bg-white"
      >
        <iframe
          src={downloadUrl}
          title={file.originalFileName}
          tabIndex={-1}
          className="pointer-events-none border-0"
          style={{
            width: W * 3,
            height: H * 3,
            transform: 'scale(0.3333)',
            transformOrigin: 'top left',
          }}
        />
      </div>
    );
  }

  return <DocSVG name={name} large={large} />;
}

// ── One slide in the multi-image preview slider — fetches its own file so
// the parent doesn't need a fixed number of hook calls for a variable-length
// fileKeys array. ───────────────────────────────────────────────────────
function DocImageSlide({ fileKey }: { fileKey: string | null | undefined }) {
  const { data, isLoading, isError } = useGetFileByKeyQuery(fileKey ?? '', {
    skip: !fileKey,
  });
  return (
    <DocFilePreview
      fileKey={fileKey}
      file={data?.file}
      downloadUrl={data?.downloadUrl}
      isLoading={isLoading}
      isError={isError}
    />
  );
}

// ── Doc Preview Drawer ────────────────────────────────────────────────────

export function DocPreviewDrawer({
  open,
  app,
  docIndex,
  onClose,
  onMarkValid,
  onMarkInvalid,
  readOnly = false,
  allowUpload = false,
  onUploadFile,
  isUploading = false,
}: DocPreviewDrawerProps) {
  const doc = app?.documents[docIndex];

  if (!open || !app || !doc) return null;

  const locked =
    app.status === 'approved' || app.status === 'rejected' || readOnly;
  // 'pan'/'aadhaar' documents aren't replaceable via the admin upload
  // endpoint (ORGANIZATION_DOCUMENTS_ADMIN.md §3.2) — don't offer the
  // control for a documentType that would just 400.
  const canUpload =
    allowUpload &&
    !!doc.documentType &&
    REPLACEABLE_DOCUMENT_TYPES.includes(doc.documentType as DocumentType);

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="flex h-[94vh] w-[97vw] max-w-none flex-col gap-0 overflow-hidden p-0 sm:h-[90vh] sm:w-[94vw] lg:w-[88vw] lg:max-w-[1440px]">
        <DialogHeader className="shrink-0 border-b border-border px-6 py-3 pr-12">
          <DialogTitle className="text-lg">{doc.name}</DialogTitle>
          <DialogDescription className="text-[13px]">
            Uploaded by the Applicant — Exactly What the Verifier Judges
          </DialogDescription>
        </DialogHeader>
        {/* Keyed by docIndex so slide-index state starts fresh for each
            document — remounting on key change resets it naturally,
            no effect + setState needed. */}
        <DocPreviewContent
          key={docIndex}
          doc={doc}
          companyLegalName={app.companyLegalName}
          address={app.address}
          locked={locked}
          onMarkValid={onMarkValid}
          onMarkInvalid={onMarkInvalid}
          allowUpload={canUpload}
          onUploadFile={onUploadFile}
          isUploading={isUploading}
        />
      </DialogContent>
    </Dialog>
  );
}

function DocPreviewContent({
  doc,
  companyLegalName,
  address,
  locked,
  onMarkValid,
  onMarkInvalid,
  allowUpload = false,
  onUploadFile,
  isUploading = false,
}: {
  doc: ApplicationDocument;
  companyLegalName?: string;
  address: ApplicationAddress;
  locked: boolean;
  onMarkValid: () => void;
  onMarkInvalid: () => void;
  allowUpload?: boolean;
  onUploadFile?: (file: File, side: 'front' | 'back') => void;
  isUploading?: boolean;
}) {
  // fileKeys is the API's source of truth for what to show; fall back to
  // fileKey/backFileKey for documents that still only carry those.
  const images = (
    doc.fileKeys?.length
      ? doc.fileKeys
      : [doc.fileKey, doc.backFileKey].filter(Boolean)
  ) as string[];
  const [activeIndex, setActiveIndex] = React.useState(0);
  const hasMultiple = images.length > 1;
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const canAct = !locked && doc.status === 'Pending';
  const canReplace =
    !locked &&
    allowUpload &&
    (doc.status === 'Invalid' || doc.status === 'Missing');
  // The replace-upload endpoint only understands a front/back pair — beyond
  // that, replacing individual slides isn't supported here.
  const activeSide: 'front' | 'back' = activeIndex === 0 ? 'front' : 'back';

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      {/* Info (left) + decision (right) row, directly under the header. */}
      <div className="flex shrink-0 flex-col gap-4 border-b border-border px-6 py-4 sm:flex-row sm:items-start sm:justify-between sm:gap-14">
        <div className="flex flex-wrap gap-x-16 gap-y-3 text-[14px]">
          {doc.documentType !== 'shopboard_premises_photo' && (
            <>
              <div>
                <div className="text-[12px] font-semibold uppercase tracking-wide text-muted-foreground">
                  Company Legal Name
                </div>
                <div className="mt-0.5 break-words">
                  {companyLegalName || '—'}
                </div>
              </div>
              {doc.documentNumber ? (
                <div>
                  <div className="text-[12px] font-semibold uppercase tracking-wide text-muted-foreground">
                    {DOCUMENT_NUMBER_LABELS[doc.documentType as DocumentType] ??
                      'Document Number'}
                  </div>
                  <div className="mt-0.5 flex items-center gap-1">
                    <span className="break-words">{doc.documentNumber}</span>
                    <CommonCopyButton
                      value={doc.documentNumber}
                      label={
                        DOCUMENT_NUMBER_LABELS[
                          doc.documentType as DocumentType
                        ] ?? 'Document Number'
                      }
                    />
                  </div>
                </div>
              ) : null}
              <div>
                <div className="text-[12px] font-semibold uppercase tracking-wide text-muted-foreground">
                  Operational Address
                </div>
                <div className="mt-0.5 max-w-sm break-words">
                  {address.line1}, {address.line2}, {address.city}{' '}
                  {address.district}, {address.state} · PIN {address.pin}
                </div>
              </div>
            </>
          )}
          {doc.status !== 'Pending' && (
            <div>
              <Pip
                label={doc.status}
                tone={
                  doc.status === 'Valid'
                    ? 'green'
                    : doc.status === 'Invalid'
                      ? 'red'
                      : 'muted'
                }
                highContrast
              />
            </div>
          )}
        </div>

        <div className="flex shrink-0 flex-col gap-2 sm:w-[220px]">
          {canAct ? (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onMarkValid}
                className="flex-1 rounded-lg bg-green-600 px-4 py-2.5 text-[13px] font-semibold text-white transition-colors hover:bg-green-700"
              >
                Valid
              </button>
              <button
                type="button"
                onClick={onMarkInvalid}
                className="flex-1 rounded-lg border border-red-200 px-4 py-2.5 text-[13px] font-semibold text-red-700 transition-colors hover:border-red-600"
              >
                Invalid
              </button>
            </div>
          ) : doc.status !== 'Valid' ? (
            <p className="text-[11.5px] text-muted-foreground">
              {doc.status === 'Missing'
                ? 'Not Submitted Yet — Nothing to Judge Here.'
                : 'Decision Already Recorded — Reopen via Re-Upload Flow If Needed.'}
            </p>
          ) : null}
          {canReplace && (
            <>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,application/pdf"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (file)
                    onUploadFile?.(file, hasMultiple ? activeSide : 'front');
                }}
              />
              <button
                type="button"
                disabled={isUploading}
                aria-busy={isUploading || undefined}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border px-4 py-2.5 text-[13px] font-semibold transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isUploading && (
                  <CommonLoader
                    className="size-3.5 border-current/30 border-t-current"
                    label="Uploading"
                  />
                )}
                {isUploading
                  ? 'Uploading…'
                  : doc.status === 'Missing'
                    ? 'Upload on Behalf →'
                    : hasMultiple
                      ? `Replace ${activeSide} file →`
                      : 'Replace File →'}
              </button>
            </>
          )}
        </div>
      </div>

      {/* Preview area — full width now that info/actions live above it.
          Each pane (ZoomableImage/PdfFilePreview) floats its own zoom
          controls over itself, bottom-right. */}
      <div className="relative flex min-h-[45vh] min-w-0 flex-1 flex-col bg-muted/10 mb-2 ">
        <div className="relative min-h-0 flex-1 p-3 pt-5 mb-2">
          {hasMultiple ? (
            <div className="relative h-full w-full overflow-hidden rounded-lg">
              <div
                className="flex h-full transition-transform duration-300 ease-out"
                style={{
                  transform: `translateX(-${activeIndex * 100}%)`,
                }}
              >
                {images.map((key, idx) => (
                  <div key={idx} className="h-full w-full shrink-0">
                    <DocImageSlide fileKey={key} />
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
                disabled={activeIndex === 0}
                aria-label="Previous image"
                className="absolute left-4 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-card/90 text-foreground shadow-sm transition-opacity hover:bg-muted disabled:pointer-events-none disabled:opacity-0"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() =>
                  setActiveIndex((i) => Math.min(images.length - 1, i + 1))
                }
                disabled={activeIndex === images.length - 1}
                aria-label="Next image"
                className="absolute right-4 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-card/90 text-foreground shadow-sm transition-opacity hover:bg-muted disabled:pointer-events-none disabled:opacity-0"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <DocImageSlide fileKey={images[0]} />
          )}
        </div>
        {hasMultiple && (
          <div className="flex shrink-0 justify-center gap-1.5 pb-2">
            {images.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setActiveIndex(idx)}
                aria-label={`Image ${idx + 1}`}
                className={cn(
                  'h-1.5 w-4 rounded-full transition-colors',
                  activeIndex === idx ? 'bg-primary' : 'bg-border'
                )}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ── Mark Invalid Drawer ───────────────────────────────────────────────────

export function MarkInvalidDrawer({
  open,
  doc,
  onClose,
  onConfirm,
}: MarkInvalidDrawerProps) {
  const [reason, setReason] = React.useState(
    DOCUMENT_REJECTION_REASONS[0]?.reason ?? ''
  );
  const [customReason, setCustomReason] = React.useState('');
  if (!open || !doc) return null;
  const whenUsed = DOCUMENT_REJECTION_REASONS.find(
    (r) => r.reason === reason
  )?.whenUsed;
  const isOther = reason === 'Other (specify)';
  const canConfirm = !isOther || customReason.trim().length > 0;
  return (
    <QueueDrawer
      open={open}
      onClose={onClose}
      title={`Invalid — ${doc.name}`}
      sub="A Template Reason Travels with It"
    >
      <div>
        <label className="mb-1 block text-[12px] font-semibold text-muted-foreground">
          Template reason <span className="text-red-500">*</span>
        </label>
        <select
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[13px] outline-none focus:ring-2 focus:ring-primary"
        >
          {DOCUMENT_REJECTION_REASONS.map(({ reason: r }) => (
            <option key={r}>{r}</option>
          ))}
        </select>
        {whenUsed ? (
          <p className="mt-1.5 text-[11.5px] text-muted-foreground">
            {whenUsed}
          </p>
        ) : null}
      </div>
      {isOther ? (
        <div>
          <label className="mb-1 block text-[12px] font-semibold text-muted-foreground">
            Specify reason <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            autoFocus
            value={customReason}
            onChange={(e) => setCustomReason(e.target.value)}
            placeholder="what's actually wrong with this document"
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[13px] outline-none focus:ring-2 focus:ring-primary"
          />
        </div>
      ) : null}
      <button
        type="button"
        disabled={!canConfirm}
        onClick={() => onConfirm(isOther ? customReason.trim() : reason)}
        className="w-full rounded-lg bg-red-600 px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-red-700 transition-colors disabled:cursor-not-allowed disabled:opacity-50"
      >
        Invalid
      </button>
    </QueueDrawer>
  );
}

// ── Handover Drawer ───────────────────────────────────────────────────────

export function HandoverDrawer({
  open,
  app,
  apps,
  onClose,
  onConfirm,
}: HandoverDrawerProps) {
  if (!open || !app) return null;
  // Keyed by app.id so the agent/note fields reset to fresh initial state
  // (rather than carrying over stale values) whenever a different
  // application's handover is opened — no effect-based sync needed.
  return (
    <HandoverDrawerBody
      app={app}
      apps={apps}
      onClose={onClose}
      onConfirm={onConfirm}
      key={app.id}
    />
  );
}

function HandoverDrawerBody({
  app,
  apps,
  onClose,
  onConfirm,
}: {
  app: NonNullable<HandoverDrawerProps['app']>;
  apps: HandoverDrawerProps['apps'];
  onClose: HandoverDrawerProps['onClose'];
  onConfirm: HandoverDrawerProps['onConfirm'];
}) {
  const {
    data: fieldStaff,
    isFetching,
    isError,
    error,
  } = useGetStaffQuery({ team: FIELD_AGENT_TEAM, limit: 100 });
  const fieldAgents = fieldStaff?.items ?? [];
  const [agent, setAgent] = React.useState(app.fieldAgentId ?? '');
  const [note, setNote] = React.useState('');

  return (
    <Dialog open onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="flex max-h-[85vh] w-[min(94vw,720px)] max-w-none flex-col gap-0 overflow-hidden p-0">
        <DialogHeader className="shrink-0 border-b border-border px-6 py-4 pr-12">
          <DialogTitle>Hand over to Physical KYC — {app.company}</DialogTitle>
          <DialogDescription>
            Online KYC ({app.assigned}) is done. Pick who does the field visit.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-4 overflow-y-auto px-6 py-5">
          <div>
            <label className="mb-1 block text-[12px] font-semibold text-muted-foreground">
              Field KYC agent <span className="text-red-500">*</span>
            </label>
            <select
              value={agent}
              onChange={(e) => setAgent(e.target.value)}
              disabled={fieldAgents.length === 0}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[13px] outline-none focus:ring-2 focus:ring-primary disabled:cursor-not-allowed disabled:opacity-50"
            >
              <option value="" disabled>
                Select a Field Agent...
              </option>
              {fieldAgents.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.fullName} — {e.coverage} ({activeFieldCount(apps, e.id)}{' '}
                  visits open)
                </option>
              ))}
            </select>
            {isError ? (
              <p className="mt-1.5 text-[11.5px] font-semibold text-destructive">
                Couldn&apos;t load field agents — {getApiErrorMessage(error)}
              </p>
            ) : !isFetching && fieldAgents.length === 0 ? (
              <p className="mt-1.5 text-[11.5px] text-muted-foreground">
                No Offline KYC Staff Found — Hire One from the Employees Tab
                first.
              </p>
            ) : null}
          </div>
          <div>
            <label className="mb-1 block text-[12px] font-semibold text-muted-foreground">
              Note to the Agent
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Referral code missing — capture on-site"
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[13px] outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
          <div className="flex items-start gap-2 rounded-lg border border-sky-200 bg-sky-50 px-3 py-2.5">
            <span className="mt-1 h-2 w-2 rounded-full bg-info shrink-0" />
            <p className="text-[12px] text-sky-800">
              After the Visit, this Application Returns to <b>{app.assigned}</b>{' '}
              — The Source Verifier — For Final Approval. Every Handoff Lands on
              the Trail with Names.
            </p>
          </div>
          <button
            type="button"
            disabled={fieldAgents.length === 0 || !agent}
            onClick={() => onConfirm(agent, note)}
            className="w-full rounded-lg bg-primary px-4 py-2.5 text-[13px] font-semibold text-primary-foreground hover:bg-primary/90 transition-colors disabled:cursor-not-allowed disabled:opacity-50"
          >
            Hand Over →
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ── Reject Drawer ─────────────────────────────────────────────────────────

export function RejectDrawer({
  open,
  app,
  onClose,
  onConfirm,
}: RejectDrawerProps) {
  const [reason, setReason] = React.useState(REJECTION_REASONS_FULL[0] ?? '');
  const [note, setNote] = React.useState('');
  if (!open || !app) return null;
  return (
    <QueueDrawer
      open={open}
      onClose={onClose}
      title={`Reject — ${app.company}`}
      sub="The Applicant Sees the Reason and Can Fix Only What is Flagged"
    >
      <button
        type="button"
        onClick={() => onConfirm(reason, note)}
        className="w-full rounded-lg bg-red-600 px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-red-700 transition-colors"
      >
        Send Rejection
      </button>
      <div>
        <label className="mb-1 block text-[12px] font-semibold text-muted-foreground">
          Reason <span className="text-red-500">*</span>
        </label>
        <select
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[13px] outline-none focus:ring-2 focus:ring-primary"
        >
          {REJECTION_REASONS_FULL.map((r) => (
            <option key={r}>{r}</option>
          ))}
        </select>
      </div>
      <div>
        <label className="mb-1 block text-[12px] font-semibold text-muted-foreground">
          Remarks to the Applicant
        </label>
        <input
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="what exactly they should correct"
          className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[13px] outline-none focus:ring-2 focus:ring-primary"
        />
      </div>
    </QueueDrawer>
  );
}

// ── Deny Drawer ───────────────────────────────────────────────────────────

export function DenyDrawer({ open, onClose, onConfirm }: DenyDrawerProps) {
  const [reason, setReason] = React.useState('');
  if (!open) return null;
  return (
    <QueueDrawer
      open={open}
      onClose={onClose}
      title="Deny Platform Access"
      sub="Stops the Account — Not a Re-Upload Request"
    >
      <div>
        <label className="mb-1 block text-[12px] font-semibold text-muted-foreground">
          Reason for denial <span className="text-red-500">*</span>
        </label>
        <input
          type="text"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Mandatory — Shown on the Account Record"
          className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[13px] outline-none focus:ring-2 focus:ring-primary"
        />
      </div>
      <button
        type="button"
        onClick={() => {
          if (!reason.trim()) return;
          onConfirm(reason);
        }}
        className="w-full rounded-lg bg-red-600 px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-red-700 transition-colors"
      >
        Deny Access
      </button>
    </QueueDrawer>
  );
}

// ── Address block ─────────────────────────────────────────────────────────

export function AddressBlock({ address, label }: AddressBlockProps) {
  return (
    <>
      {label && <span className="font-semibold text-foreground">{label}</span>}
      <span>
        {address.line1}, {address.line2}, {address.city} {address.district},{' '}
        {address.state} · PIN {address.pin}
      </span>
    </>
  );
}

// ── Audit trail card ──────────────────────────────────────────────────────

export function AuditTrail({ events, title, extra }: AuditTrailProps) {
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
      {/* Header */}
      <div className="mb-6 flex flex-wrap items-baseline justify-between gap-3">
        <h3 className="font-poppins text-[16px] font-bold tracking-tight text-slate-900">
          {title}
        </h3>
        {extra && (
          <span className="text-[12.5px] font-normal text-slate-500">
            {extra}
          </span>
        )}
      </div>

      {/* Horizontal Steps Grid */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
        {events.map(([text, when], i) => {
          const isLast = i === events.length - 1;

          return (
            <div key={i} className="flex flex-col">
              {/* Dot + Gradient Line */}
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-green-600" />
                {!isLast && (
                  <span className="h-[2px] flex-1 rounded-full bg-gradient-to-r from-green-600 via-green-600/50 to-green-100/60" />
                )}
              </div>

              {/* Event Content */}
              <div className="mt-3 pr-2">
                <div className="text-[13.5px] font-bold leading-snug text-slate-900">
                  {text}
                </div>
                <div className="mt-1.5 text-[12px] font-normal text-slate-500">
                  {when}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
