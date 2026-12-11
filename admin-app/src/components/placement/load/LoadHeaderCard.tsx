'use client';

import type { ReactNode } from 'react';
import { Ban, TriangleAlert } from 'lucide-react';
import { toast } from 'sonner';

import {
  Countdown,
  Margin,
  PlAlert,
  PlCard,
  PlLink,
  PlPill,
  PL_LABEL,
  PL_MUTED,
  RecreatedTag,
} from '@/components/placement/ui/pl';
import { plToneOf } from '@/components/placement/queue/PlacementQueueRow';
import {
  PLACEMENT_STATUS_PIPS,
  STEP_LABELS,
  STEP_TABS,
} from '@/data/placement-v2-content';
import { istDateTime, rupees } from '@/lib/placement/clocks';
import { cn } from '@/lib/utils';
import type {
  AddressParts,
  LoadPageTab,
  PlacementHeader,
} from '@/types/placement-v2';

const CHANNEL_LABELS: Record<string, string> = {
  app: 'Shipper app',
  whatsapp: 'WhatsApp',
  call: 'a call',
  email: 'email',
};

/** "Plot 31, Gate 1, Focal Point Industrial Area, Rajpura, Punjab 140401". */
export function addressLine(
  parts: AddressParts | null,
  fallback: string | null
): string {
  if (!parts) return fallback ?? '—';
  const statePin = [parts.state, parts.pin].filter(Boolean).join(' ');
  return (
    [parts.door, parts.area, parts.city, statePin].filter(Boolean).join(', ') ||
    fallback ||
    '—'
  );
}

/** "+5%" / "−5%" with a real minus sign. */
export function pct(value: number): string {
  return `${value < 0 ? '−' : ''}${Math.abs(value)}%`;
}

function postedVia(header: PlacementHeader): string {
  const { posted } = header;
  if (posted.onBehalfBy) {
    return `Approval team (in shipper account)${
      posted.channel
        ? ` · ${CHANNEL_LABELS[posted.channel] ?? posted.channel}`
        : ''
    }`;
  }
  return 'Shipper app';
}

function StripCell({
  label,
  value,
  foot,
}: {
  label: string;
  value: ReactNode;
  foot: ReactNode;
}) {
  return (
    <div className="border-r border-[#E8EDF4] bg-[#FBFCFE] px-3.5 py-2.5 last:border-r-0">
      <div className={PL_LABEL}>{label}</div>
      <div className="mt-0.5 font-poppins text-[15px] font-semibold tabular-nums">
        {value}
      </div>
      <div className="mt-px text-[11px] text-[#64748B]">{foot}</div>
    </div>
  );
}

/**
 * The load page header (prototype .lh): the load ID with its status, who posted it and the
 * owner, the actions this user may take, the Recreated / Lost / Cancelled notices, both clocks
 * and who Loadsmart competes with, the requirement in four columns, the six-step stepper and
 * the pricing strip (which switches once a bid is with the shipper).
 */
export function LoadHeaderCard({
  header,
  now,
  actions,
  onOpenTab,
}: {
  header: PlacementHeader;
  now: Date;
  actions: ReactNode;
  onOpenTab: (tab: LoadPageTab) => void;
}) {
  const status = PLACEMENT_STATUS_PIPS[header.status];
  const active = !['memo_accepted', 'lost', 'cancelled'].includes(
    header.status
  );
  const { requirement, pricing, settings, clocks } = header;
  const pickup = addressLine(requirement.pickupParts, requirement.pickup);
  const drop = addressLine(requirement.dropParts, requirement.drop);
  const truckLine = [
    requirement.truck.type,
    requirement.weightTonnes ? `${requirement.weightTonnes} MT` : null,
  ]
    .filter(Boolean)
    .join(' · ');
  const goodsLine = [
    requirement.goods,
    requirement.packaging,
    requirement.odc ? 'ODC' : null,
    requirement.distanceKm !== null
      ? `${requirement.distanceKm.toLocaleString('en-IN')} km`
      : null,
  ]
    .filter(Boolean)
    .join(' · ');
  const terms = requirement.terms;

  const copyPickup = async () => {
    try {
      await navigator.clipboard.writeText(pickup);
      toast.success(`Copied ${pickup.slice(0, 40)}`);
    } catch {
      toast.error('Could not copy the address');
    }
  };

  return (
    <PlCard bodyClassName="px-[22px] py-5">
      <div className="flex flex-wrap items-start gap-4">
        <div className="min-w-0">
          <h1 className="flex flex-wrap items-center gap-2.5 font-poppins text-[24px] font-bold">
            {header.loadCode}
            <PlPill tone={plToneOf(status.tone)}>{status.label}</PlPill>
            {header.recreated ? <RecreatedTag /> : null}
          </h1>
          <div className="mt-1.5 flex flex-wrap gap-x-3.5 gap-y-1 text-[13.5px] text-[#5C6779]">
            <span>
              <b className="font-semibold text-foreground">
                {header.shipper.name ?? '—'}
              </b>
              {header.shipper.ref ? ` · ${header.shipper.ref}` : ''}
            </span>
            {header.posted.at ? (
              <span>
                Posted {istDateTime(header.posted.at)} via {postedVia(header)}
              </span>
            ) : null}
            <span>
              Owner{' '}
              <b className="font-semibold text-foreground">
                {header.owner ? (header.owner.name ?? 'Claimed') : 'Unclaimed'}
              </b>
            </span>
          </div>
        </div>
        <span className="flex-1" />
        <div className="flex flex-wrap items-center gap-2.5">{actions}</div>
      </div>

      {header.recreated ? (
        <PlAlert tone="amber" icon={<TriangleAlert />} className="mt-3.5">
          <b>Recreated load.</b> {header.recreated.reason ?? 'Truck cancelled'}
          {header.recreated.broker
            ? `; ${header.recreated.broker} could not send another truck`
            : ''}
          . Collect bids again
          {clocks.biddingClosesAt
            ? ` before ${istDateTime(clocks.biddingClosesAt).split(', ')[1]}`
            : ''}
          .
        </PlAlert>
      ) : null}
      {header.cancelled ? (
        <PlAlert tone="red" icon={<Ban />} className="mt-3.5">
          <b>Cancelled by {header.cancelled.by}</b>{' '}
          {istDateTime(header.cancelled.at)}. {header.cancelled.reason}. Brokers
          with a bid or truck were told.
        </PlAlert>
      ) : null}
      {header.lost ? (
        <PlAlert tone="red" icon={<Ban />} className="mt-3.5">
          <b>Lost: {header.lost.reason ?? '—'}.</b>{' '}
          {header.lost.note ?? 'No note.'} No message was sent.
        </PlAlert>
      ) : null}

      <div className="mt-4 flex flex-wrap gap-2.5">
        <div className="flex items-center gap-2.5 rounded-xl border border-[#E8EDF4] bg-[#FBFCFE] px-3 py-2">
          <div>
            <div className={PL_LABEL}>Truck reports</div>
            <div className="font-semibold tabular-nums">
              {istDateTime(clocks.reportingAt)}
            </div>
          </div>
          {active ? <Countdown at={clocks.reportingAt} now={now} /> : null}
        </div>
        <div className="flex items-center gap-2.5 rounded-xl border border-[#E8EDF4] bg-[#FBFCFE] px-3 py-2">
          <div>
            <div className={PL_LABEL}>Bidding closes</div>
            <div className="font-semibold tabular-nums">
              {istDateTime(clocks.biddingClosesAt)}
            </div>
          </div>
          {active ? (
            <Countdown at={clocks.biddingClosesAt} now={now} />
          ) : (
            <span className="text-[12px] font-semibold text-[#64748B]">
              Closed
            </span>
          )}
        </div>
        <div className="flex items-center gap-2.5 rounded-xl border border-[#E8EDF4] bg-[#FBFCFE] px-3 py-2">
          <div>
            <div className={PL_LABEL}>Competing</div>
            <div className="font-semibold">
              {header.competing.ownTransporters
                ? `Loadsmart + ${header.competing.ownTransporters} own transporter${
                    header.competing.ownTransporters === 1 ? '' : 's'
                  }`
                : 'Loadsmart only'}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-[18px] grid grid-cols-1 gap-[18px] border-t border-[#E8EDF4] pt-4 md:grid-cols-[1.2fr_1.2fr_1fr_1fr]">
        <div>
          <div className={cn(PL_LABEL, 'mb-1')}>Pickup</div>
          <div className="text-[13.5px] font-semibold">{pickup}</div>
          <div className="mt-0.5 text-[12px]">
            <PlLink onClick={() => void copyPickup()}>Copy address</PlLink>
          </div>
        </div>
        <div>
          <div className={cn(PL_LABEL, 'mb-1')}>Drop</div>
          <div className="text-[13.5px] font-semibold">{drop}</div>
          {header.shipper.customer ? (
            <div className={cn(PL_MUTED, 'mt-0.5')}>
              Customer: {header.shipper.customer}
            </div>
          ) : null}
        </div>
        <div>
          <div className={cn(PL_LABEL, 'mb-1')}>Truck and goods</div>
          <div className="text-[13.5px] font-semibold">{truckLine || '—'}</div>
          {goodsLine ? (
            <div className={cn(PL_MUTED, 'mt-0.5')}>{goodsLine}</div>
          ) : null}
          {requirement.note ? (
            <div className={cn(PL_MUTED, 'mt-0.5')}>
              Note: {requirement.note}
            </div>
          ) : null}
        </div>
        <div>
          <div className={cn(PL_LABEL, 'mb-1')}>Terms</div>
          <div className="text-[13.5px] font-semibold">
            {terms.advancePercent !== null
              ? `${terms.advancePercent}% advance`
              : '—'}
          </div>
          <div className={cn(PL_MUTED, 'mt-0.5')}>
            {[
              terms.balancePaidBy
                ? `Balance paid by ${terms.balancePaidBy}`
                : null,
              terms.creditDays !== null
                ? `${terms.creditDays} days credit`
                : null,
            ]
              .filter(Boolean)
              .join(' · ')}
          </div>
        </div>
      </div>

      <div
        role="list"
        className="mt-[18px] grid grid-cols-3 gap-1 lg:grid-cols-6"
      >
        {header.stepper.map((item, index) => {
          const reach = item.state !== 'to_come';
          return (
            <button
              key={item.step}
              type="button"
              role="listitem"
              disabled={!reach}
              onClick={() => onOpenTab(STEP_TABS[item.step])}
              className={cn(
                'min-h-[54px] px-3.5 py-[9px] text-left text-[12.5px] [clip-path:polygon(0_0,calc(100%-10px)_0,100%_50%,calc(100%-10px)_100%,0_100%,10px_50%)] disabled:cursor-default',
                index === 0 &&
                  'rounded-l-[10px] [clip-path:polygon(0_0,calc(100%-10px)_0,100%_50%,calc(100%-10px)_100%,0_100%)]',
                index === header.stepper.length - 1 &&
                  'rounded-r-[10px] [clip-path:polygon(0_0,100%_0,100%_100%,0_100%,10px_50%)]',
                item.state === 'done' && 'bg-green-100 text-green-900',
                item.state === 'current' && 'bg-primary text-white',
                item.state === 'failed' && 'bg-red-100 text-red-700',
                item.state === 'to_come' && 'bg-slate-100 text-[#5C6779]',
                reach && 'hover:brightness-[0.98]'
              )}
            >
              <span className="block font-bold">{STEP_LABELS[item.step]}</span>
              <span className="mt-px block overflow-hidden text-ellipsis whitespace-nowrap text-[11.5px] opacity-90">
                {item.summary}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-3.5 grid grid-cols-2 overflow-hidden rounded-xl border border-[#E8EDF4] md:grid-cols-5">
        {pricing.stage === 'with_shipper' ? (
          <>
            <StripCell
              label="Shipper price"
              value={
                pricing.shipperPrice !== null
                  ? rupees(pricing.shipperPrice)
                  : 'Quotes'
              }
              foot={
                pricing.shipperPrice !== null
                  ? 'Expected price'
                  : 'Ask for quotes'
              }
            />
            <StripCell
              label="Broker rate"
              value={rupees(pricing.brokerRate)}
              foot={pricing.brokerName ?? '—'}
            />
            <StripCell
              label="Loadsmart's bid"
              value={rupees(pricing.loadsmartBid)}
              foot={pricing.bidVersion ? `Version ${pricing.bidVersion}` : '—'}
            />
            <StripCell
              label="Margin"
              value={
                <Margin
                  percent={pricing.margin?.marginPercent}
                  tone={pricing.margin?.tone}
                />
              }
              foot="(bid − rate) ÷ bid"
            />
            <StripCell
              label="Max buy"
              value={pricing.maxBuy !== null ? rupees(pricing.maxBuy) : '—'}
              foot={`Floor ${pct(settings.marginFloorPercent)}`}
            />
          </>
        ) : (
          <>
            <StripCell
              label="Shipper price"
              value={
                pricing.shipperPrice !== null
                  ? rupees(pricing.shipperPrice)
                  : 'Quotes'
              }
              foot={
                pricing.shipperPrice !== null
                  ? 'Expected price'
                  : 'Ask for quotes'
              }
            />
            <StripCell
              label="Target buy"
              value={
                pricing.targetBuy !== null ? rupees(pricing.targetBuy) : '—'
              }
              foot={`Shipper price × (1 − ${pct(settings.centralMarginPercent)})`}
            />
            <StripCell
              label="Max buy"
              value={pricing.maxBuy !== null ? rupees(pricing.maxBuy) : '—'}
              foot={`Shipper price × (1 + ${pct(-settings.marginFloorPercent)})`}
            />
            <StripCell
              label="Best broker bid"
              value={
                pricing.bestBrokerBid !== null
                  ? rupees(pricing.bestBrokerBid)
                  : 'No bids'
              }
              foot={pricing.bestBrokerName ?? '—'}
            />
            <StripCell
              label="Best own transporter"
              value={
                pricing.bestOwnTransporterBid !== null
                  ? rupees(pricing.bestOwnTransporterBid)
                  : '—'
              }
              foot={
                pricing.ownTransporterBids
                  ? `${pricing.ownTransporterBids} own transporter bid${
                      pricing.ownTransporterBids === 1 ? '' : 's'
                    }`
                  : 'Loadsmart only'
              }
            />
          </>
        )}
      </div>
    </PlCard>
  );
}
