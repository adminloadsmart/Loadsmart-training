'use client';

import { toast } from 'sonner';

import {
  Countdown,
  duration,
  Margin,
  PlButton,
  PlPill,
  PL_MUTED,
  RecreatedTag,
  type PlTone,
} from '@/components/placement/ui/pl';
import {
  NEXT_STEP_LABELS,
  PLACEMENT_STATUS_PIPS,
} from '@/data/placement-v2-content';
import { getApiErrorMessage } from '@/lib/api/getApiErrorMessage';
import { istDateTime, istDay, istTime, rupees } from '@/lib/placement/clocks';
import { cn } from '@/lib/utils';
import { useClaimLoadMutation } from '@/store/api/placementApi';
import type { PipTone } from '@/types/common';
import type {
  LoadPageTab,
  NextStepAction,
  PlacementQueueRow as Row,
} from '@/types/placement-v2';

const CELL =
  'border-b border-[#E8EDF4] px-3.5 py-[13px] align-middle leading-[1.45]';
const MAIN = 'font-semibold text-foreground';

/** The prototype's pill colours for each status tone. */
export function plToneOf(tone: PipTone): PlTone {
  if (tone === 'muted') return 'grey';
  if (tone === 'purple' || tone === 'orange') return 'amber';
  return tone as PlTone;
}

/** Next steps that are the main thing to do (a filled button); the rest are outlined. */
const PRIMARY_STEPS: NextStepAction[] = [
  'send_rate_request',
  'search_brokers',
  'send_to_shipper',
  'send_memo',
];

/**
 * A queue row (prototype rowHTML): the load and owner, created, lane and truck, the reporting
 * time with the bidding-close countdown, the price and max buy, bids and WhatsApp, and the status
 * with its next step. A red edge marks a load reporting within 4 hours with no Loadsmart bid at
 * the shipper.
 */
export function PlacementQueueRow({
  row,
  now,
  userId,
  isSuperAdmin,
  onOpen,
}: {
  row: Row;
  now: Date;
  userId: string | null;
  isSuperAdmin: boolean;
  onOpen: (row: Row, tab?: LoadPageTab) => void;
}) {
  const [claim, { isLoading: claiming }] = useClaimLoadMutation();
  const status = PLACEMENT_STATUS_PIPS[row.status];
  const active = !['memo_accepted', 'lost', 'cancelled'].includes(row.status);
  const mine = row.owner?.id === userId || isSuperAdmin;

  const onClaim = async (event: React.MouseEvent) => {
    event.stopPropagation();
    try {
      await claim(row.sourcingId).unwrap();
      toast.success(`${row.loadCode} is yours`);
    } catch (error) {
      // "The first claim wins; the second person sees Claimed by <name>."
      toast.error(getApiErrorMessage(error));
    }
  };

  const statusSub =
    row.status === 'memo_sent' && row.statusDetail.memoExpiresAt
      ? `Expires in ${duration(
          (new Date(row.statusDetail.memoExpiresAt).getTime() - now.getTime()) /
            60_000
        )}`
      : row.status === 'shipper_negotiating' && row.statusDetail.askedPrice
        ? `Asked ${rupees(row.statusDetail.askedPrice)}`
        : row.status === 'floor_approval_pending' && row.statusDetail.floorPrice
          ? `${rupees(row.statusDetail.floorPrice)} at Super Admin`
          : null;

  const nextStep = (() => {
    if (!active) return null;
    if (!row.owner) {
      return (
        <PlButton
          kind="pri"
          small
          isLoading={claiming}
          onClick={(event) => void onClaim(event)}
        >
          Claim
        </PlButton>
      );
    }
    if (!mine) {
      return (
        <span className={PL_MUTED}>
          {row.owner.name ?? 'Another member'}&apos;s load
        </span>
      );
    }
    const step = row.nextStep;
    if (!step) return null;
    if (step.passive) {
      return <span className={PL_MUTED}>{NEXT_STEP_LABELS[step.action]}</span>;
    }
    const label =
      step.action === 'call_brokers' && step.count
        ? `Call ${step.count} broker${step.count === 1 ? '' : 's'}`
        : NEXT_STEP_LABELS[step.action];
    return (
      <PlButton
        kind={PRIMARY_STEPS.includes(step.action) ? 'pri' : 'line'}
        small
        onClick={(event) => {
          event.stopPropagation();
          onOpen(row, step.tab);
        }}
      >
        {label}
      </PlButton>
    );
  })();

  const truckLine = [
    row.lane.distanceKm !== null
      ? `${row.lane.distanceKm.toLocaleString('en-IN')} km`
      : null,
    row.truck.type,
    row.truck.tonnes ? `${row.truck.tonnes} MT` : null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <tr
      tabIndex={0}
      onClick={() => onOpen(row)}
      onKeyDown={(event) => {
        if (event.key === 'Enter') onOpen(row);
      }}
      className={cn(
        'cursor-pointer text-[14px] transition-colors hover:bg-[#F6F9FF] focus-visible:bg-[#F6F9FF] focus-visible:outline-none',
        row.atRisk && '[&>td:first-child]:shadow-[inset_3px_0_0_#C81E1E]'
      )}
    >
      <td className={cn(CELL, 'whitespace-nowrap')}>
        <div className={MAIN}>
          {row.loadCode}
          {row.recreated ? <RecreatedTag /> : null}
        </div>
        <div className={PL_MUTED}>{row.shipperName ?? '—'}</div>
        <div className={PL_MUTED}>
          {row.shipperRef ? `${row.shipperRef} · ` : ''}
          {row.owner ? (row.owner.name ?? 'Claimed') : 'Unclaimed'}
        </div>
      </td>
      <td className={cn(CELL, 'whitespace-nowrap')}>
        <div>{istDay(row.postedAt)}</div>
        <div className={PL_MUTED}>{istTime(row.postedAt)}</div>
      </td>
      <td className={CELL}>
        <div className={MAIN}>
          {row.lane.from ?? '—'} → {row.lane.to ?? '—'}
        </div>
        <div className={PL_MUTED}>{truckLine || '—'}</div>
        {row.ownTransporters > 0 ? (
          <div className={PL_MUTED}>
            + {row.ownTransporters} own transporter
            {row.ownTransporters === 1 ? '' : 's'} competing
          </div>
        ) : null}
      </td>
      <td className={cn(CELL, 'whitespace-nowrap')}>
        <div>{istDateTime(row.reportingAt)}</div>
        <div className="mt-[3px]">
          {active ? (
            <Countdown at={row.biddingClosesAt} now={now} />
          ) : (
            <span className={PL_MUTED}>Reported</span>
          )}
        </div>
      </td>
      <td className={cn(CELL, 'whitespace-nowrap text-right tabular-nums')}>
        <div className={MAIN}>
          {row.price.askForQuotes
            ? 'Ask for quotes'
            : rupees(row.price.shipperPrice)}
        </div>
        <div className={PL_MUTED}>
          {row.price.askForQuotes
            ? 'No shipper price'
            : `Max buy ${rupees(row.price.maxBuy)}`}
        </div>
      </td>
      <td className={CELL}>
        {row.whatsapp.sent === 0 && row.bids.count === 0 ? (
          <span className={PL_MUTED}>Not sent</span>
        ) : (
          <>
            <div className={cn(MAIN, 'tabular-nums')}>
              {row.bids.count} bid{row.bids.count === 1 ? '' : 's'}
              {row.bids.best ? ` · ${rupees(row.bids.best.rate)}` : ''}{' '}
              {row.bids.best?.margin ? (
                <Margin
                  percent={row.bids.best.margin.marginPercent}
                  tone={row.bids.best.margin.tone}
                />
              ) : null}
            </div>
            <div className={PL_MUTED}>
              Sent {row.whatsapp.sent} · Read {row.whatsapp.read}
            </div>
            {row.whatsapp.toCall ? (
              <div className="text-[12px] font-semibold text-amber-700">
                {row.whatsapp.toCall} to call
              </div>
            ) : null}
          </>
        )}
      </td>
      <td className={cn(CELL, 'min-w-[168px]')}>
        <div>
          <PlPill tone={plToneOf(status.tone)}>{status.label}</PlPill>
        </div>
        {statusSub ? (
          <div className={cn(PL_MUTED, 'mt-1')}>{statusSub}</div>
        ) : null}
        {nextStep ? <div className="mt-2">{nextStep}</div> : null}
      </td>
    </tr>
  );
}
