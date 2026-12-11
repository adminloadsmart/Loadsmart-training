'use client';

import { Lock } from 'lucide-react';

import { AdvanceTimeline } from '@/components/tracking/detail/charges/AdvanceTimeline';
import { TrackingTag } from '@/components/tracking/ui/TrackingTag';
import {
  BUTTON,
  LAYOUT,
  LOCKED_NOTE_CLASSES,
  REQUEST,
  SECTION_HEADING_CLASSES,
  TEXT,
} from '@/data/console-ui';
import { ADVANCE_PILL } from '@/data/tracking-detail';
import { isLoadedStage } from '@/data/tracking-ui';
import {
  canRaiseAdvance,
  computeAdvance,
} from '@/lib/loadsmart-ops/trackingRules';
import { cn, formatInr } from '@/lib/utils';
import { useGetPartnerAdvancePreviewQuery } from '@/store/api/loadsmartOpsApi';
import type {
  ChargesAdvanceTabProps,
  PaymentRequest,
} from '@/types/components/tracking';

/** The broker advance: its amounts, what blocks it, and how far it has got. */
export function BrokerAdvanceCard({
  detail,
  onRequestAdvance,
  onRecordPayment,
  onApprove,
  canApprove,
}: Pick<
  ChargesAdvanceTabProps,
  'detail' | 'onRequestAdvance' | 'onRecordPayment' | 'onApprove' | 'canApprove'
>) {
  const { load, advance } = detail;
  // Only the load's owner records what was paid.
  const isOwner = Boolean(detail.trackingOwner?.isMe);
  // The carrier's own advance % and TDS % — the same figures the server charges.
  const preview = useGetPartnerAdvancePreviewQuery(load.id).currentData;

  const percent = preview?.advancePercent ?? null;
  const estimate =
    preview && percent !== null
      ? computeAdvance(load.freight, percent, 0, preview.tdsPercent)
      : null;
  const estimateTds = preview ? `${preview.tdsPercent}% TDS` : 'TDS';
  const loaded = isLoadedStage(load.stageIndex);
  const gateOpen = loaded && canRaiseAdvance(detail.advanceChecks);
  const advanceRequest: PaymentRequest | undefined = detail.requests.find(
    (request) => request.title.toLowerCase().startsWith('advance')
  );
  const blockedWhy = !loaded
    ? 'Mark the load Loaded first. The advance is raised after loading.'
    : !gateOpen
      ? 'Approve the loading documents first. They are needed to release the advance.'
      : null;
  const raised = advance && advance.status !== 'rejected' ? advance : null;
  // What was actually charged when it was raised.
  const raisedTds = raised?.gross
    ? Math.round((raised.tds / raised.gross) * 1000) / 10
    : 0;
  const raisedBase = raised?.lines[0]?.amount ?? raised?.gross ?? 0;
  const raisedPercent = load.freight
    ? Math.round((raisedBase / load.freight) * 1000) / 10
    : null;
  const pill = raised
    ? (ADVANCE_PILL[raised.status] ?? {
        label: raised.status,
        tone: 'muted' as const,
      })
    : { label: 'Not raised', tone: 'muted' as const };

  return (
    <>
      <h3 className={cn(SECTION_HEADING_CLASSES, '!mt-0')}>Broker advance</h3>
      <article className={REQUEST.base}>
        <div className={REQUEST.head}>
          <span className={TEXT.strong}>
            Broker advance{raised?.number ? ` · ${raised.number}` : ''}
          </span>
          <TrackingTag label={pill.label} tone={pill.tone} />
          <div className={LAYOUT.spacer} />
          {!raised && !blockedWhy ? (
            <button
              type="button"
              className={cn(BUTTON.base, BUTTON.primary, BUTTON.small)}
              onClick={onRequestAdvance}
            >
              Raise advance request
            </button>
          ) : null}
          {canApprove &&
          raised &&
          ['raised', 'on_hold'].includes(raised.status) ? (
            <button
              type="button"
              className={cn(BUTTON.base, BUTTON.primary, BUTTON.small)}
              onClick={() => onApprove()}
            >
              Approve
            </button>
          ) : null}
          {isOwner && raised?.status === 'approved' ? (
            <button
              type="button"
              className={cn(BUTTON.base, BUTTON.primary, BUTTON.small)}
              onClick={onRecordPayment}
            >
              Record payment
            </button>
          ) : null}
        </div>
        <div className={REQUEST.numbers}>
          {(raised
            ? [
                [
                  raisedPercent === null || raised.gross !== raisedBase
                    ? 'Gross advance'
                    : `${raisedPercent}% of ${formatInr(load.freight)}`,
                  formatInr(raised.gross),
                ],
                [`TDS ${raisedTds}%`, formatInr(raised.tds)],
                ['Net transfer', formatInr(raised.net)],
              ]
            : [
                ['Agreed freight', formatInr(load.freight)],
                [
                  percent === null ? 'Advance' : `Up to ${percent}%`,
                  estimate ? formatInr(estimate.base) : '—',
                ],
                [
                  `Net after ${estimateTds}`,
                  estimate ? formatInr(estimate.net) : '—',
                ],
              ]
          ).map(([label, value]) => (
            <div key={label}>
              {label}
              <b>{value}</b>
            </div>
          ))}
        </div>
        {raised?.requestNote ? (
          <p className={cn(TEXT.sub, 'mt-2.5')}>
            Remarks for Super Admin: {raised.requestNote}
          </p>
        ) : null}
        {!raised && blockedWhy ? (
          <div className={cn(TEXT.sub, '!mt-[10px]')}>
            <span className={LOCKED_NOTE_CLASSES}>
              <Lock />
              {blockedWhy}
            </span>
          </div>
        ) : null}
        {raised ? (
          <AdvanceTimeline raised={raised} request={advanceRequest} />
        ) : null}
      </article>
    </>
  );
}
