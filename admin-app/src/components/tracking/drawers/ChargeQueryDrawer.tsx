'use client';

import * as React from 'react';
import { Paperclip } from 'lucide-react';
import { toast } from 'sonner';

import { CommonButton } from '@/components/admin/ui/CommonButton';
import { CommonDropdown } from '@/components/admin/ui/CommonDropdown';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/admin/ui/Sheet';
import { SendReplyIcon } from '@/components/icons/SendReplyIcon';
import { CONSOLE_TEAMS } from '@/data/auth/teams';
import {
  CHARGE_REPLY_MAX,
  CHARGE_REPLY_TAG_OPTIONS,
} from '@/data/tracking-detail';
import {
  acceptForPurpose,
  validateFileForPurpose,
} from '@/data/upload-policies';
import { useConsoleAccess } from '@/hooks/useConsoleAccess';
import { usePresignedUpload } from '@/hooks/usePresignedUpload';
import { getApiErrorMessage } from '@/lib/api/getApiErrorMessage';
import { cn, formatInr } from '@/lib/utils';
import {
  useDecideChargeAsAdminMutation,
  useReplyToChargeQueryMutation,
} from '@/store/api/loadsmartOpsApi';
import type { ChargeQueryDrawerProps } from '@/types/components/tracking';
import type { ChargeFile, ChargeReplyTag } from '@/types/loadsmart-ops';

const CARD_CLASSES =
  'flex w-full flex-col gap-3 rounded-xl border border-border bg-card p-4';
const META_CLASSES = 'text-[11px] leading-[16.5px] text-muted-foreground';

/** "Today, 12:18 PM", "Yesterday, 9:05 AM" or "12 Nov, 4:30 PM". */
function formatThreadTime(iso: string | null | undefined): string {
  if (!iso) return '';
  const at = new Date(iso);
  const time = at.toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (at.toDateString() === today.toDateString()) return `Today, ${time}`;
  if (at.toDateString() === yesterday.toDateString())
    return `Yesterday, ${time}`;
  return `${at.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}, ${time}`;
}

/** "Kavera Polymers" → "KP". */
const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join('') || '—';

const tagLabel = (tag: ChargeReplyTag | null) =>
  CHARGE_REPLY_TAG_OPTIONS.find((option) => option.value === tag)?.label;

function SummaryItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <span className="text-[12px] leading-4 text-muted-foreground">
        {label}
      </span>
      <span className="truncate text-[12px] font-semibold leading-4 text-foreground">
        {value}
      </span>
    </div>
  );
}

function FileChip({ file }: { file: ChargeFile }) {
  const body = (
    <>
      <Paperclip className="size-3.5 shrink-0" />
      <span className="truncate">{file.name ?? 'Attachment'}</span>
    </>
  );
  const classes =
    'inline-flex max-w-full items-center gap-1.5 rounded-md border border-border bg-card px-[11px] py-[5px] text-[11px] leading-[16.5px] text-slate-600 dark:text-slate-300';
  return file.url ? (
    <a
      href={file.url}
      target="_blank"
      rel="noreferrer"
      className={cn(classes, 'hover:bg-muted/50')}
    >
      {body}
    </a>
  ) : (
    <span className={classes}>{body}</span>
  );
}

/**
 * "Shipper Query" drawer (Figma 2877:1741) — opened from a row in "Charges on
 * this trip". Shows the load, the shipper's "Ask about it" question on the
 * charge, and lets Tracking answer it; the answer puts the charge back with the
 * shipper to approve and notifies the person who asked.
 */
export function ChargeQueryDrawer({
  detail,
  chargeId,
  onClose,
}: ChargeQueryDrawerProps) {
  const { load } = detail;
  const charge = detail.charges.find((item) => item.id === chargeId);
  const query = charge?.query ?? null;
  const isOpen = charge?.status === 'queried';

  const [reply, setReply] = React.useState('');
  const [tag, setTag] = React.useState<ChargeReplyTag>('clarification');
  const [proof, setProof] = React.useState<File | null>(null);
  const proofInputRef = React.useRef<HTMLInputElement>(null);
  const { upload, isUploading } = usePresignedUpload();
  const [sendReply, { isLoading: isSending }] = useReplyToChargeQueryMutation();
  const busy = isUploading || isSending;
  // Super Admin's approval of a charge Tracking raised, before the shipper sees it.
  const awaitingAdmin = charge?.status === 'pending_admin';
  // Only Super Admin decides; other teams (e.g. Tracking) just see the status.
  const { team } = useConsoleAccess();
  const isSuperAdmin = team === CONSOLE_TEAMS.superAdmin;
  const [rejectReason, setRejectReason] = React.useState('');
  const [decideCharge, { isLoading: isDeciding }] =
    useDecideChargeAsAdminMutation();

  const handleDecision = async (decision: 'approved' | 'rejected') => {
    if (!charge) return;
    try {
      await decideCharge({
        loadId: load.id,
        chargeId: charge.id,
        decision,
        ...(decision === 'rejected' ? { reason: rejectReason.trim() } : {}),
      }).unwrap();
      toast.success(
        decision === 'approved' ? 'Charge approved' : 'Charge rejected'
      );
      onClose();
    } catch (error) {
      toast.error('Could not save the decision', {
        description: getApiErrorMessage(error),
      });
    }
  };

  const pickProof = (file: File | undefined) => {
    if (!file) return;
    const error = validateFileForPurpose(file, 'loads/charge-proof');
    if (error) {
      toast.error('Proof not accepted', { description: error });
      return;
    }
    setProof(file);
  };

  const handleSend = async () => {
    const text = reply.trim();
    if (!charge || !text) return;
    try {
      const attachmentFileKey = proof
        ? (await upload(proof, 'loads/charge-proof')).key
        : undefined;
      await sendReply({
        loadId: load.id,
        chargeId: charge.id,
        body: {
          reply: text,
          tag,
          ...(attachmentFileKey ? { attachmentFileKey } : {}),
        },
      }).unwrap();
      toast.success('Reply sent', {
        description: `${query?.askedBy ?? 'The shipper'} has been notified. The charge is back with them to approve.`,
      });
      setReply('');
      setProof(null);
    } catch (error) {
      toast.error('Could not send the reply', {
        description: getApiErrorMessage(error),
      });
    }
  };

  const vehicle = [load.vehicleNo, load.vehicleSpec]
    .filter((part) => part && part !== '—')
    .join(' · ');

  return (
    <Sheet open onOpenChange={(next) => !next && onClose()}>
      <SheetContent className="flex w-full flex-col gap-0 overflow-hidden p-0 sm:max-w-[500px]">
        <SheetHeader className="shrink-0 gap-0 space-y-0 border-b border-border px-6 pb-[17px] pt-4 text-left">
          <SheetTitle className="text-[16px] font-semibold leading-6 tracking-[-0.4px] text-foreground">
            Shipper Query
          </SheetTitle>
          <SheetDescription className="py-0.5 text-[12px] font-medium leading-4 text-muted-foreground">
            {load.loadNo}
          </SheetDescription>
        </SheetHeader>

        <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto p-6">
          {/* 1. Load summary */}
          <section className="flex w-full flex-col gap-3 border-b border-border pb-[17px]">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-semibold uppercase leading-[16.5px] tracking-[0.55px] text-muted-foreground">
                Load summary
              </span>
              <span className="rounded-full border border-blue-200 bg-blue-50 px-[9px] py-[3px] text-[12px] font-medium leading-4 text-blue-700 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-300">
                {load.milestone.label}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-x-4 gap-y-3">
              <SummaryItem label="Route" value={`${load.from} → ${load.to}`} />
              <SummaryItem label="Shipper" value={load.shipper} />
              <SummaryItem label="Vehicle" value={vehicle || '—'} />
              <SummaryItem label="LR Number" value={detail.lrNo} />
            </div>
            <div className="flex items-center justify-between border-t border-border pt-[15px]">
              <span className="text-[12px] leading-4 text-muted-foreground">
                Freight rate
              </span>
              <span className="text-[16px] font-semibold leading-6 text-foreground">
                {load.freight ? formatInr(load.freight) : '—'}
              </span>
            </div>
          </section>

          {!charge ? (
            <p className="text-[12px] text-muted-foreground">
              This charge is no longer on the load.
            </p>
          ) : (
            <>
              {/* 2. Shipper's question */}
              <section className={CARD_CLASSES}>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-full border border-amber-200 bg-amber-50 text-[12px] font-semibold leading-4 text-amber-700 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
                      {initialsOf(load.shipper)}
                    </span>
                    <div className="flex min-w-0 flex-col">
                      <p className="truncate text-[12px] font-semibold leading-4 text-foreground">
                        {load.shipper}
                        {query?.askedBy ? (
                          <span className="font-normal text-muted-foreground">
                            {' '}
                            · {query.askedBy}
                          </span>
                        ) : null}
                      </p>
                      {query ? (
                        <p className={META_CLASSES}>
                          {[formatThreadTime(query.askedAt), 'Via Shipper App']
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                      ) : null}
                    </div>
                  </div>
                  {query ? (
                    <span
                      className={cn(
                        'shrink-0 rounded-md border px-[9px] py-[3px] text-[11px] font-medium leading-[16.5px]',
                        isOpen
                          ? 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300'
                          : 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                      )}
                    >
                      {isOpen
                        ? 'Open Query'
                        : query.reply
                          ? 'Answered'
                          : // The shipper approved or rejected it without waiting.
                            'Closed by shipper'}
                    </span>
                  ) : null}
                </div>

                <div className="rounded-lg border border-border bg-slate-50 px-[15px] py-3.5 text-[12px] leading-[19.5px] text-slate-700 dark:bg-muted/40 dark:text-slate-200">
                  <p className="whitespace-pre-wrap break-words">
                    <b className="font-bold">
                      {charge.label} ({formatInr(charge.amount)}):
                    </b>{' '}
                    {query
                      ? query.reason
                      : 'The shipper has not asked about this charge.'}
                  </p>
                </div>

                {query?.attachment || charge.proofUrl ? (
                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    {query?.attachment ? (
                      <FileChip file={query.attachment} />
                    ) : null}
                    {charge.proofUrl ? (
                      <FileChip
                        file={{
                          name: `Charge proof · ${charge.proof}`,
                          url: charge.proofUrl,
                        }}
                      />
                    ) : null}
                  </div>
                ) : null}
              </section>

              {awaitingAdmin ? (
                <section className={CARD_CLASSES}>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[12px] font-semibold leading-4 text-foreground">
                      Super Admin approval
                    </span>
                    <span className={META_CLASSES}>Before it is paid</span>
                  </div>
                  {isSuperAdmin ? (
                    <>
                      <textarea
                        aria-label="Reason to reject"
                        value={rejectReason}
                        maxLength={500}
                        onChange={(event) =>
                          setRejectReason(event.target.value)
                        }
                        placeholder="Reason, needed only to reject"
                        className="min-h-[72px] w-full resize-none rounded-lg bg-slate-50 px-3 py-3 text-[12px] leading-4 text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:bg-muted/40"
                      />
                      <div className="flex justify-end gap-2">
                        <CommonButton
                          variant="outline"
                          label="Reject"
                          disabled={!rejectReason.trim() || isDeciding}
                          onClick={() => void handleDecision('rejected')}
                          className="h-8 rounded-lg px-3.5 text-[12px] font-semibold text-red-600"
                        />
                        <CommonButton
                          label={isDeciding ? 'Saving…' : 'Approve charge'}
                          disabled={isDeciding}
                          onClick={() => void handleDecision('approved')}
                          className="h-8 rounded-lg px-3.5 text-[12px] font-semibold"
                        />
                      </div>
                    </>
                  ) : (
                    <p className="rounded-lg bg-slate-50 px-3 py-3 text-[12px] leading-[19.5px] text-slate-700 dark:bg-muted/40 dark:text-slate-200">
                      Waiting for Super Admin to approve or reject this charge.
                    </p>
                  )}
                </section>
              ) : null}

              {charge.adminDecision ? (
                <section className={CARD_CLASSES}>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[12px] font-semibold leading-4 text-foreground">
                      Super Admin decision
                    </span>
                    <span
                      className={cn(
                        'shrink-0 rounded-md border px-[9px] py-[3px] text-[11px] font-medium leading-[16.5px]',
                        charge.adminDecision.decision === 'approved'
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                          : 'border-red-200 bg-red-50 text-red-700 dark:border-red-800 dark:bg-red-950/40 dark:text-red-300'
                      )}
                    >
                      {charge.adminDecision.decision === 'approved'
                        ? 'Approved'
                        : 'Rejected'}
                    </span>
                  </div>
                  <p className={META_CLASSES}>
                    {[
                      charge.adminDecision.by,
                      formatThreadTime(charge.adminDecision.at),
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                  <p className="whitespace-pre-wrap break-words rounded-lg bg-slate-50 px-3 py-3 text-[12px] leading-[19.5px] text-slate-700 dark:bg-muted/40 dark:text-slate-200">
                    {charge.adminDecision.decision === 'approved' ? (
                      charge.status === 'approved' ? (
                        'Super Admin approved this charge, and the shipper approved it too.'
                      ) : charge.status === 'rejected' ? (
                        'Super Admin approved this charge, but the shipper rejected it.'
                      ) : (
                        'Super Admin approved this charge. It is with the shipper now.'
                      )
                    ) : (
                      <>
                        <b className="font-bold">Reason:</b>{' '}
                        {charge.adminDecision.reason ?? 'No reason given.'}
                      </>
                    )}
                  </p>
                </section>
              ) : null}

              {/* 3. Admin reply */}
              {isOpen ? (
                <section className={CARD_CLASSES}>
                  <div className="flex items-center justify-between gap-3">
                    <label
                      htmlFor="charge-query-reply"
                      className="text-[12px] font-semibold leading-4 text-foreground"
                    >
                      Admin Reply
                    </label>
                    <span className={META_CLASSES}>
                      Will notify {query?.askedBy ?? 'the shipper'} in the
                      shipper app
                    </span>
                  </div>
                  <textarea
                    id="charge-query-reply"
                    value={reply}
                    maxLength={CHARGE_REPLY_MAX}
                    onChange={(event) => setReply(event.target.value)}
                    placeholder={`Write a clear response regarding the ${formatInr(charge.amount)} ${charge.label.toLowerCase()} charge…`}
                    className="min-h-[92px] w-full resize-none rounded-lg bg-slate-50 px-3 pb-11 pt-3 text-[12px] leading-4 text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:bg-muted/40"
                  />
                  <input
                    ref={proofInputRef}
                    type="file"
                    accept={acceptForPurpose('loads/charge-proof')}
                    className="hidden"
                    onChange={(event) => {
                      pickProof(event.target.files?.[0]);
                      event.target.value = '';
                    }}
                  />
                  <div className="flex flex-wrap items-center justify-between gap-y-2 pt-[11px]">
                    <div className="flex min-w-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => proofInputRef.current?.click()}
                        className="inline-flex max-w-[180px] items-center gap-1.5 rounded-lg border border-border bg-card px-[11px] py-[9px] text-[12px] font-medium leading-4 text-slate-600 hover:bg-muted/50 dark:text-slate-300"
                      >
                        <Paperclip className="size-3.5 shrink-0" />
                        <span className="truncate">
                          {proof ? proof.name : 'Attach proof'}
                        </span>
                      </button>
                      <CommonDropdown
                        value={tag}
                        onValueChange={(value) =>
                          setTag(value as ChargeReplyTag)
                        }
                        options={CHARGE_REPLY_TAG_OPTIONS.map((option) => ({
                          value: option.value,
                          label: `Tag: ${option.label}`,
                        }))}
                        ariaLabel="Reply tag"
                        triggerClassName="h-[34px] w-[153px] rounded-lg bg-card px-[11px] text-[12px] text-slate-600 dark:text-slate-300"
                      />
                    </div>
                    <CommonButton
                      label={
                        <>
                          <SendReplyIcon className="size-3.5" />
                          {busy ? 'Sending…' : 'Send Reply'}
                        </>
                      }
                      disabled={!reply.trim() || busy}
                      onClick={() => void handleSend()}
                      className="h-8 gap-1.5 rounded-lg px-3.5 text-[12px] font-semibold"
                    />
                  </div>
                </section>
              ) : query?.reply ? (
                <section className={CARD_CLASSES}>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[12px] font-semibold leading-4 text-foreground">
                      Admin Reply
                    </span>
                    {tagLabel(query.replyTag) ? (
                      <span className="rounded-md border border-border bg-muted/50 px-2 py-0.5 text-[11px] font-medium leading-[16.5px] text-muted-foreground">
                        {tagLabel(query.replyTag)}
                      </span>
                    ) : null}
                  </div>
                  <p className={META_CLASSES}>
                    {[
                      query.repliedBy,
                      formatThreadTime(query.repliedAt),
                      charge.status === 'raised'
                        ? 'Waiting for the shipper to decide'
                        : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                  <p className="whitespace-pre-wrap break-words rounded-lg bg-slate-50 px-3 py-3 text-[12px] leading-[19.5px] text-slate-700 dark:bg-muted/40 dark:text-slate-200">
                    {query.reply}
                  </p>
                  {query.replyAttachment ? (
                    <div className="flex flex-wrap gap-2">
                      <FileChip file={query.replyAttachment} />
                    </div>
                  ) : null}
                </section>
              ) : null}
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
