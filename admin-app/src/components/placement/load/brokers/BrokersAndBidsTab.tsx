'use client';

import * as React from 'react';
import {
  CircleCheck,
  Clock,
  Info,
  Phone,
  Plus,
  Send,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { toast } from 'sonner';

import { useLoadPage } from '@/components/placement/load/LoadPageContext';
import { pct } from '@/components/placement/load/LoadHeaderCard';
import {
  Margin,
  Plate,
  PlAlert,
  PlButton,
  PlCard,
  PlEmpty,
  PlLink,
  PlPill,
  PL_LABEL,
  PL_MUTED,
  Rank,
  SegTabs,
  type PlTone,
} from '@/components/placement/ui/pl';
import { CALL_OUTCOMES, LOAD_POLL_MS } from '@/data/placement-v2-content';
import { getApiErrorMessage } from '@/lib/api/getApiErrorMessage';
import { ago, istTime, rupees } from '@/lib/placement/clocks';
import { floorBlockOf } from '@/lib/placement/floor';
import {
  defaultPriceToShipper,
  isBelowFloor,
  lowestPriceAllowed,
  marginPercent,
  marginTone,
} from '@/lib/placement/pricing';
import { cn } from '@/lib/utils';
import {
  useAskTruckNumberMutation,
  useGetBrokersTableQuery,
  useGetFinalBidsQuery,
  useGetShipperBidQuery,
  useSendPlacementOfferMutation,
} from '@/store/api/placementApi';
import type { BrokerTableRow, FinalBidOutcome } from '@/types/placement-v2';
import { LoadTabSkeleton } from '@/components/placement/load/PlacementLoadSkeleton';

type Filter = 'all' | 'bids' | 'noreply' | 'call';

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'bids', label: 'Bids' },
  { id: 'noreply', label: 'No reply' },
  { id: 'call', label: 'Call list' },
];

const OUTCOME_LABELS = new Map(
  Object.values(CALL_OUTCOMES)
    .flat()
    .map((outcome) => [outcome.id, outcome.label])
);

const CELL =
  'border-b border-[#E8EDF4] px-3.5 py-[13px] align-middle leading-[1.45]';
const TH =
  'whitespace-nowrap bg-[#FBFCFE] px-3.5 py-[11px] text-left text-[11px] font-bold uppercase tracking-[0.09em] text-[#64748B] shadow-[0_1.5px_0_#E8EDF4]';

const notSent = (row: BrokerTableRow) =>
  row.whatsapp.status === 'not_sent' || row.whatsapp.status === 'not_opted_in';
const onCallList = (row: BrokerTableRow) =>
  row.whatsapp.status === 'unread_call' ||
  row.whatsapp.status === 'not_opted_in' ||
  row.whatsapp.status === 'failed';

/** The WhatsApp pill under a broker's name (prototype waStatus). */
function whatsappPill(
  row: BrokerTableRow,
  now: Date
): { label: string; tone: PlTone } {
  const { whatsapp } = row;
  switch (whatsapp.status) {
    case 'read':
      return { label: `Read ${istTime(whatsapp.readAt)}`, tone: 'blue' };
    case 'unread_call':
      return {
        label: `Unread ${ago(whatsapp.sentAt, now).replace(' ago', '')} · call`,
        tone: 'amber',
      };
    case 'not_opted_in':
      return { label: 'Not opted in · call only', tone: 'amber' };
    case 'rejected':
      return { label: 'Rejected', tone: 'red' };
    case 'failed':
      return { label: whatsapp.failure?.label ?? 'Not delivered', tone: 'red' };
    case 'delivered':
      return { label: 'Delivered', tone: 'grey' };
    case 'sent':
      return { label: 'Sent', tone: 'grey' };
    default:
      return { label: 'Not sent', tone: 'grey' };
  }
}

const FINAL_OUTCOME: Record<FinalBidOutcome, { label: string; tone: PlTone }> =
  {
    won: { label: 'Won', tone: 'green' },
    closed_message_sent: { label: 'Closed message sent', tone: 'grey' },
    rejected: { label: 'Rejected', tone: 'grey' },
    call_only: { label: 'Call only', tone: 'grey' },
    not_chosen: { label: 'Closed message sent', tone: 'grey' },
    no_bid: { label: 'No bid', tone: 'grey' },
  };

/** "2nd", "3rd" — where Loadsmart's price would sit among the shipper's own transporters. */
function ordinal(n: number): string {
  const tail = n % 100;
  if (tail >= 11 && tail <= 13) return `${n}th`;
  return `${n}${['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;
}

/**
 * Brokers and bids (ADM-PLC-011, handover prototype tabBrokers): matched brokers before the rate
 * request, then every broker with his WhatsApp state, latest rate and cuts, rank, truck and Vahan,
 * margin at the shipper's price and last call. Select a bid with a Vahan-cleared truck and the
 * send bar below the table prices Loadsmart's bid. Read only once the load is placed or closed.
 */
export function BrokersAndBidsTab() {
  const page = useLoadPage();
  const { header, now, open, pendingRevise } = page;
  const { sourcingId } = header;
  const { data, isLoading, isError, error } = useGetBrokersTableQuery(
    sourcingId,
    { pollingInterval: LOAD_POLL_MS, skipPollingIfUnfocused: true }
  );
  const closed = ['memo_accepted', 'lost', 'cancelled'].includes(header.status);
  // A broker's bid is already locked in once the load moves past bidding — no more
  // brokers to add or rate requests to (re-)send from here.
  const bidAccepted = [
    'truck_and_driver',
    'memo_sent',
    'memo_expired',
    'memo_accepted',
  ].includes(header.status);
  const { data: finalBids } = useGetFinalBidsQuery(sourcingId, {
    skip: !closed,
  });
  const { data: thread } = useGetShipperBidQuery(sourcingId, {
    skip: header.status !== 'floor_approval_pending',
  });
  const [askTruck] = useAskTruckNumberMutation();
  const [sendOffer, { isLoading: sending }] = useSendPlacementOfferMutation();
  const [filter, setFilter] = React.useState<Filter>('all');
  const [ticked, setTicked] = React.useState<Set<string> | null>(null);
  const [selected, setSelected] = React.useState<string | null>(null);
  const [price, setPrice] = React.useState('');

  // "Send revised bid" from the Shipper bid tab: pick that broker with the price filled in —
  // once per request (adjusting state while rendering, not in an effect).
  const [handledRevise, setHandledRevise] =
    React.useState<typeof pendingRevise>(null);
  if (pendingRevise && pendingRevise !== handledRevise) {
    setHandledRevise(pendingRevise);
    setSelected(pendingRevise.partnerId);
    setPrice(String(pendingRevise.price));
  }

  if (isLoading) {
    return <LoadTabSkeleton label="Loading the brokers" />;
  }
  if (isError || !data) {
    return (
      <PlCard>
        <PlEmpty title="The brokers could not be loaded">
          {getApiErrorMessage(error)}
        </PlEmpty>
      </PlCard>
    );
  }

  const { rows, settings } = data;
  const canAct = header.canAct;
  const biddingClosed = !data.biddingOpen;
  const pre = rows.every(notSent);
  const fromState = header.requirement.pickupParts?.state ?? header.lane.from;
  const toState = header.requirement.dropParts?.state ?? header.lane.to;

  if (header.status === 'no_broker_matched' || !rows.length) {
    return (
      <PlCard>
        <PlEmpty
          icon={<Users />}
          title="No broker matched this lane and truck type"
          action={
            canAct ? (
              <PlButton kind="pri" onClick={() => open({ kind: 'add_broker' })}>
                <Plus />
                Add broker
              </PlButton>
            ) : null
          }
        >
          {fromState ?? '—'} to {toState ?? '—'},{' '}
          {header.requirement.truck.type ?? 'this truck type'}. Search onboarded
          brokers by name, city or lane and add them to this load.
        </PlEmpty>
      </PlCard>
    );
  }

  // Before the request goes out, the opted-in brokers come ticked.
  const tickedSet =
    ticked ??
    new Set(
      pre
        ? rows
            .filter((row) => row.optedIn && row.whatsapp.status === 'not_sent')
            .map((row) => row.partnerId)
        : []
    );
  const toggle = (partnerId: string, on: boolean) => {
    const next = new Set(tickedSet);
    if (on) next.add(partnerId);
    else next.delete(partnerId);
    setTicked(next);
  };

  const outcomes = new Map(
    (finalBids?.rows ?? []).map((row) => [row.partnerId, row.outcome])
  );
  const visible = rows.filter((row) => {
    if (filter === 'bids') return Boolean(row.bid);
    if (filter === 'noreply') return !row.bid && !notSent(row);
    if (filter === 'call') return onCallList(row);
    return true;
  });
  const minCutBase = data.minCut.amount ?? 500;
  const counts = data.counts;

  const selectedRow = selected
    ? (rows.find((row) => row.partnerId === selected) ?? null)
    : null;
  const selectedBid = selectedRow?.bid ?? null;
  const priceValue = Number(price);
  const priceValid = Number.isFinite(priceValue) && priceValue > 0;
  const below =
    selectedBid && priceValid
      ? isBelowFloor(priceValue, selectedBid.rate, settings)
      : false;
  const ownRates = data.ownTransporterBids.map((bid) => bid.rate);

  const select = (row: BrokerTableRow) => {
    if (selected === row.partnerId) {
      setSelected(null);
      return;
    }
    setSelected(row.partnerId);
    setPrice(
      row.bid ? String(defaultPriceToShipper(row.bid.rate, settings)) : ''
    );
  };

  const onAskTruck = async (row: BrokerTableRow) => {
    try {
      await askTruck({ sourcingId, partnerId: row.partnerId }).unwrap();
      toast.success(
        `Asked ${row.contactName ?? row.name} for the truck number · next nudge allowed in 10 min`
      );
    } catch (askError) {
      toast.error(getApiErrorMessage(askError));
    }
  };

  const onSend = async () => {
    if (!selectedRow || !selectedBid) return;
    if (!priceValid) {
      toast.error('Enter the price to the shipper');
      return;
    }
    if (below) {
      open({
        kind: 'floor',
        price: priceValue,
        brokerRate: selectedBid.rate,
        floorKind: 'send_bid',
        partnerBidId: selectedBid.id,
        brokerPartnerId: selectedRow.partnerId,
      });
      return;
    }
    if ((selectedBid.rank ?? 1) !== 1) {
      open({ kind: 'not_lowest', row: selectedRow, price: priceValue });
      return;
    }
    try {
      await sendOffer({
        sourcingId,
        partnerBidId: selectedBid.id,
        price: priceValue,
      }).unwrap();
      toast.success(
        `Bid ${rupees(priceValue)} sent to ${header.shipper.name ?? 'the shipper'}`
      );
      setSelected(null);
      page.openTab('shipper_bid');
    } catch (sendError) {
      const block = floorBlockOf(sendError);
      if (block) {
        open({
          kind: 'floor',
          price: priceValue,
          brokerRate: selectedBid.rate,
          floorKind: 'send_bid',
          partnerBidId: selectedBid.id,
          brokerPartnerId: selectedRow.partnerId,
        });
      } else {
        toast.error(getApiErrorMessage(sendError));
      }
    }
  };

  const pendingFloor =
    header.status === 'floor_approval_pending'
      ? (thread?.floorApprovals.find(
          (row) => row.status === 'pending' && row.kind === 'send_bid'
        ) ?? null)
      : null;
  const placed =
    closed &&
    header.pricing.stage === 'with_shipper' &&
    header.status === 'memo_accepted'
      ? header.pricing
      : null;

  return (
    <div className="flex flex-col">
      {placed ? (
        <PlAlert tone="green" icon={<CircleCheck />} className="mb-3.5">
          <b>Placed with {placed.brokerName ?? 'the broker'}</b> at{' '}
          {rupees(placed.brokerRate)}. Sold to shipper at{' '}
          {rupees(placed.loadsmartBid)} · margin{' '}
          {placed.margin?.marginPercent !== undefined
            ? `${placed.margin.marginPercent}%`
            : '—'}{' '}
          · placed by {header.owner?.name ?? '—'}.
        </PlAlert>
      ) : null}
      {pendingFloor ? (
        <PlAlert tone="amber" icon={<ShieldCheck />} className="mb-3.5">
          <b>
            {rupees(pendingFloor.price)} to the shipper is waiting with Super
            Admin
          </b>{' '}
          (margin{' '}
          {pendingFloor.marginPercent !== null
            ? pct(pendingFloor.marginPercent)
            : '—'}
          ). Sent {ago(pendingFloor.requestedAt, now)}. If there is no answer by{' '}
          {istTime(header.clocks.biddingClosesAt)}, the load goes to the
          no-truck path.
        </PlAlert>
      ) : null}
      {!closed && biddingClosed ? (
        <PlAlert tone="amber" icon={<Clock />} className="mb-3.5">
          <b>Bidding closed at {istTime(header.clocks.biddingClosesAt)}.</b> No
          new rate requests or bids. You can still send Loadsmart&apos;s bid
          from bids already in, or extend bidding up to the reporting time.
        </PlAlert>
      ) : null}

      <PlCard className="overflow-hidden" bodyClassName="p-0">
        <div className="flex flex-wrap items-center gap-3.5 border-b border-[#E8EDF4] px-5 py-4">
          {pre ? (
            <>
              <h2 className="font-poppins text-[16px] font-semibold">
                Matched brokers
              </h2>
              <span className="text-[13px] text-[#64748B]">
                Lane and truck type, city first, then state
              </span>
              <span className="flex-1" />
              {canAct && !closed && !biddingClosed && !bidAccepted ? (
                <>
                  <PlButton onClick={() => open({ kind: 'add_broker' })}>
                    <Plus />
                    Add broker
                  </PlButton>
                  <PlButton
                    kind="pri"
                    onClick={() =>
                      open({ kind: 'send_request', partnerIds: [...tickedSet] })
                    }
                  >
                    <Send />
                    Send rate request to {tickedSet.size}
                  </PlButton>
                </>
              ) : null}
            </>
          ) : (
            <>
              <h2 className="font-poppins text-[16px] font-semibold">
                Brokers and bids
              </h2>
              <span className="text-[13px] text-[#64748B]">
                Sent {counts.sent} · Read {counts.read} · {counts.bids} bids ·
                min cut {rupees(minCutBase)} or 2% of his last bid, whichever is
                lower
                {canAct && !closed && !biddingClosed ? (
                  <>
                    {' '}
                    <PlLink onClick={() => open({ kind: 'min_cut' })}>
                      Change
                    </PlLink>
                  </>
                ) : null}
              </span>
              <span className="flex-1" />
              <SegTabs
                label="Filter brokers"
                items={FILTERS}
                value={filter}
                onChange={setFilter}
              />
              {canAct && !closed && !biddingClosed && !bidAccepted ? (
                <>
                  <PlButton onClick={() => open({ kind: 'add_broker' })}>
                    <Plus />
                    Add broker
                  </PlButton>
                  <PlButton
                    onClick={() =>
                      tickedSet.size
                        ? open({
                            kind: 'send_request',
                            partnerIds: [...tickedSet],
                          })
                        : toast.error('Tick brokers on the table first')
                    }
                  >
                    Re-send to ticked
                  </PlButton>
                </>
              ) : null}
            </>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1080px] border-collapse text-[14px]">
            <thead>
              <tr>
                <th className={TH} />
                <th className={TH}>Broker · WhatsApp</th>
                <th className={cn(TH, 'min-w-[130px] text-right')}>Rate</th>
                <th className={cn(TH, 'min-w-[90px]')}>Rank</th>
                <th className={cn(TH, 'min-w-[170px]')}>Truck</th>
                <th className={cn(TH, 'text-right')}>
                  Margin at shipper price
                </th>
                <th className={TH}>Last call</th>
                <th className={TH}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {visible.length ? (
                visible.map((row) => {
                  const bid = row.bid;
                  const wa = whatsappPill(row, now);
                  // The prototype's truckOk: Vahan cleared, or verified by hand while Vahan was down.
                  const cleared =
                    bid?.vahan === 'cleared' || bid?.vahan === 'hand';
                  const outcome = outcomes.get(row.partnerId);
                  const nextCut = bid
                    ? Math.min(minCutBase, Math.round(bid.rate * 0.02))
                    : minCutBase;
                  const tickable =
                    (pre || !closed) && !biddingClosed && !bidAccepted;
                  return (
                    <tr key={row.partnerId}>
                      <td className={cn(CELL, 'w-9')}>
                        {tickable ? (
                          <input
                            type="checkbox"
                            className="size-[17px] accent-primary"
                            checked={tickedSet.has(row.partnerId)}
                            disabled={!row.optedIn || closed || !canAct}
                            onChange={(event) =>
                              toggle(row.partnerId, event.target.checked)
                            }
                            aria-label={`Tick ${row.name}`}
                          />
                        ) : null}
                      </td>
                      <td className={cn(CELL, 'min-w-[210px]')}>
                        <div className="font-semibold">
                          {row.name}{' '}
                          <button
                            type="button"
                            onClick={() => open({ kind: 'broker_detail', row })}
                            aria-label="Broker details"
                            className="inline-flex rounded-md p-0.5 align-[-3px] text-[#64748B] hover:bg-blue-50 hover:text-[#1D4FD8]"
                          >
                            <Info className="size-[15px]" />
                          </button>
                        </div>
                        <div className={PL_MUTED}>
                          {[row.contactName, row.phone]
                            .filter(Boolean)
                            .join(' · ')}
                        </div>
                        <div className="mt-1">
                          <PlPill tone={wa.tone}>{wa.label}</PlPill>
                        </div>
                        {pre ? (
                          <div className={cn(PL_MUTED, 'mt-1')}>
                            {[
                              row.laneMatch?.kind === 'lane'
                                ? 'Lane claimed'
                                : row.laneMatch
                                  ? 'State lane'
                                  : row.added
                                    ? 'Added by hand'
                                    : null,
                              `${row.loadsOnLane} placed`,
                              row.rating !== null ? `★ ${row.rating}` : null,
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                          </div>
                        ) : null}
                      </td>
                      <td className={cn(CELL, 'whitespace-nowrap text-right')}>
                        {bid ? (
                          <>
                            <div className="font-semibold tabular-nums">
                              {rupees(bid.rate)}
                            </div>
                            <div className={PL_MUTED}>
                              {bid.source === 'call' ? 'Call' : 'WhatsApp'}{' '}
                              {istTime(bid.at)}
                            </div>
                            <div className={PL_MUTED}>
                              {bid.locked
                                ? '3 of 3 cuts · locked'
                                : bid.kept
                                  ? 'Kept bid'
                                  : `${bid.cutsUsed} of 3 cuts used · next cut ${rupees(nextCut)}+`}
                            </div>
                          </>
                        ) : (
                          <span className={PL_MUTED}>No bid yet</span>
                        )}
                      </td>
                      <td className={CELL}>
                        <Rank rank={bid?.rank ?? null} />
                      </td>
                      <td className={cn(CELL, 'whitespace-nowrap')}>
                        {bid?.vehicleNumber ? (
                          <>
                            <Plate>{bid.vehicleNumber}</Plate>
                            <div className="mt-1">
                              {bid.vahan === 'cleared' ? (
                                <PlPill tone="teal">Vahan cleared</PlPill>
                              ) : bid.vahan === 'hand' ? (
                                <PlPill tone="amber">Verified by hand</PlPill>
                              ) : bid.vahan === 'failed' ? (
                                <PlPill tone="red">Vahan check failed</PlPill>
                              ) : (
                                <PlPill tone="amber">
                                  Vahan not responding
                                </PlPill>
                              )}
                            </div>
                          </>
                        ) : bid ? (
                          <span className={PL_MUTED}>No truck</span>
                        ) : null}
                      </td>
                      <td className={cn(CELL, 'text-right')}>
                        <Margin
                          percent={bid?.margin?.marginPercent}
                          tone={bid?.margin?.tone}
                        />
                      </td>
                      <td className={cn(CELL, 'min-w-[170px]')}>
                        {row.lastCall ? (
                          <>
                            <div className="text-[13px] font-semibold">
                              {OUTCOME_LABELS.get(row.lastCall.outcome) ??
                                row.lastCall.outcome}
                            </div>
                            <div className={PL_MUTED}>
                              {istTime(row.lastCall.at)}
                              {row.lastCall.by
                                ? ` · ${row.lastCall.by.split(' ')[0]}`
                                : ''}
                            </div>
                          </>
                        ) : (
                          <span className={PL_MUTED}>Not contacted</span>
                        )}
                      </td>
                      <td className={cn(CELL, 'whitespace-nowrap')}>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {closed ? (
                            <PlPill
                              plain
                              tone={
                                outcome ? FINAL_OUTCOME[outcome].tone : 'grey'
                              }
                            >
                              {outcome
                                ? FINAL_OUTCOME[outcome].label
                                : bid
                                  ? 'Closed message sent'
                                  : row.optedIn
                                    ? 'No bid'
                                    : 'Call only'}
                            </PlPill>
                          ) : bidAccepted ? (
                            <PlPill
                              plain
                              tone={
                                row.partnerId === header.partner?.id
                                  ? 'green'
                                  : 'grey'
                              }
                            >
                              {row.partnerId === header.partner?.id
                                ? 'Bid accepted'
                                : 'Not selected'}
                            </PlPill>
                          ) : !canAct || pre ? null : (
                            <>
                              <PlButton
                                small
                                onClick={() =>
                                  open({
                                    kind: 'log_call',
                                    partnerId: row.partnerId,
                                  })
                                }
                              >
                                <Phone />
                                Log call
                              </PlButton>
                              {bid ? (
                                cleared ? (
                                  <PlButton
                                    small
                                    kind={
                                      selected === row.partnerId
                                        ? 'pri'
                                        : 'line'
                                    }
                                    onClick={() => select(row)}
                                  >
                                    {selected === row.partnerId
                                      ? 'Selected'
                                      : 'Select'}
                                  </PlButton>
                                ) : bid.vahan === 'failed' ? (
                                  <span
                                    className={PL_MUTED}
                                    title="Truck failed Vahan; the broker was sent a Send new truck form"
                                  >
                                    LS_N_0108 sent
                                  </span>
                                ) : bid.vahan === 'pending' ? (
                                  <PlButton
                                    small
                                    onClick={() =>
                                      open({ kind: 'verify_bid_truck', row })
                                    }
                                  >
                                    Verify by hand
                                  </PlButton>
                                ) : !bid.vehicleNumber && !biddingClosed ? (
                                  <PlButton
                                    small
                                    onClick={() => void onAskTruck(row)}
                                  >
                                    Ask truck no.
                                  </PlButton>
                                ) : null
                              ) : null}
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td
                    colSpan={8}
                    className="px-5 py-7 text-center text-[#64748B]"
                  >
                    No brokers in this filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {selectedRow && selectedBid && canAct && !closed ? (
          <div className="flex flex-wrap items-center gap-[18px] border-t-[1.5px] border-[#BFD3F5] bg-[#F5F9FF] px-5 py-3.5">
            <div>
              <div className={PL_LABEL}>Broker rate</div>
              <div className="flex items-center gap-1.5 font-semibold tabular-nums">
                {rupees(selectedBid.rate)} · <Rank rank={selectedBid.rank} />{' '}
                {selectedRow.name}
              </div>
              <div className={PL_MUTED}>
                {selectedBid.vehicleNumber ? (
                  <Plate>{selectedBid.vehicleNumber}</Plate>
                ) : null}{' '}
                {selectedBid.vahan === 'hand'
                  ? 'Verified by hand'
                  : `Vahan ${istTime(selectedBid.at)}`}
              </div>
            </div>
            <div>
              <label htmlFor="price-to-shipper" className={PL_LABEL}>
                Price to shipper (₹)
              </label>
              <div>
                <input
                  id="price-to-shipper"
                  inputMode="numeric"
                  value={price}
                  onChange={(event) =>
                    setPrice(event.target.value.replace(/[^\d]/g, ''))
                  }
                  className="w-[130px] rounded-[10px] border-[1.5px] border-slate-300 bg-white px-2.5 py-2 text-[15px] font-semibold tabular-nums outline-none focus:border-primary focus:shadow-[0_0_0_4px_#DBEAFE]"
                />
              </div>
              <div className={PL_MUTED}>
                Default: rate + {pct(settings.centralMarginPercent)}, rounded to
                ₹100
              </div>
            </div>
            <div>
              <div className={PL_LABEL}>Margin</div>
              <div className="font-semibold">
                {priceValid ? (
                  <Margin
                    percent={marginPercent(priceValue, selectedBid.rate)}
                    tone={marginTone(priceValue, selectedBid.rate, settings)}
                  />
                ) : (
                  '—'
                )}
              </div>
              <div className={PL_MUTED}>
                {below
                  ? `Below the floor · lowest allowed ${rupees(
                      lowestPriceAllowed(selectedBid.rate, settings)
                    )}`
                  : `Floor ${pct(settings.marginFloorPercent)}`}
              </div>
            </div>
            <div>
              <div className={PL_LABEL}>In the shipper&apos;s list</div>
              <div className="font-semibold">
                {ownRates.length && priceValid
                  ? `${ordinal(
                      ownRates.filter((rate) => rate < priceValue).length + 1
                    )} cheapest of ${ownRates.length + 1}`
                  : 'Only bid'}
              </div>
              <div className={PL_MUTED}>
                Loadsmart&apos;s bid sits on top either way
              </div>
            </div>
            <span className="flex-1" />
            <PlButton kind="ghost" onClick={() => setSelected(null)}>
              Cancel
            </PlButton>
            <PlButton
              kind={below ? 'line' : 'pri'}
              isLoading={sending}
              onClick={() => void onSend()}
            >
              {below ? <ShieldCheck /> : <Send />}
              {below ? 'Send to Super Admin' : 'Send to shipper'}
            </PlButton>
          </div>
        ) : null}
      </PlCard>

      {data.ownTransporterBids.length ? (
        <PlCard
          className="mt-5"
          title="Shipper's own transporters on this load"
          actions={<span className={PL_MUTED}>Read only</span>}
          bodyClassName="pt-2"
        >
          <table className="w-full border-collapse text-[14px]">
            <thead>
              <tr>
                <th className={TH}>Transporter</th>
                <th className={TH}>Truck</th>
                <th className={cn(TH, 'text-right')}>Rate</th>
                <th className={TH}>Rank in shipper&apos;s list</th>
                <th className={TH}>Received</th>
              </tr>
            </thead>
            <tbody>
              {[...data.ownTransporterBids]
                .sort((a, b) => a.rate - b.rate)
                .map((bid, index) => (
                  <tr key={bid.id}>
                    <td className={cn(CELL, 'font-semibold')}>
                      {bid.transporter ?? '—'}
                    </td>
                    <td className={CELL}>
                      {bid.vehicleNumber ? (
                        <Plate>{bid.vehicleNumber}</Plate>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td
                      className={cn(
                        CELL,
                        'text-right font-semibold tabular-nums'
                      )}
                    >
                      {rupees(bid.rate)}
                    </td>
                    <td className={CELL}>
                      <Rank rank={index + 1} />
                    </td>
                    <td className={cn(CELL, PL_MUTED)}>{istTime(bid.at)}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </PlCard>
      ) : null}
    </div>
  );
}
