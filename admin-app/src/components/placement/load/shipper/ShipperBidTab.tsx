'use client';

import * as React from 'react';
import { Check, Copy, Phone, Send, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';

import { useLoadPage } from '@/components/placement/load/LoadPageContext';
import { pct } from '@/components/placement/load/LoadHeaderCard';
import {
  KvList,
  Margin,
  Plate,
  PlAlert,
  PlButton,
  PlCard,
  PlEmpty,
  PlPill,
  PL_MUTED,
  WhatsAppPreview,
  type PlTone,
} from '@/components/placement/ui/pl';
import { LOAD_POLL_MS } from '@/data/placement-v2-content';
import { cn } from '@/lib/utils';
import { getApiErrorMessage } from '@/lib/api/getApiErrorMessage';
import { ago, istDateTime, istTime, rupees } from '@/lib/placement/clocks';
import { floorBlockOf } from '@/lib/placement/floor';
import { isBelowFloor, lowestPriceAllowed } from '@/lib/placement/pricing';
import {
  useGetShipperBidQuery,
  useRecordBrokerAnswerMutation,
  useRejectShipperPriceMutation,
  useSendPlacementOfferMutation,
} from '@/store/api/placementApi';
import type {
  MarginSettings,
  ShipperBidStatus,
  ShipperBidVersion,
} from '@/types/placement-v2';
import { LoadTabSkeleton } from '@/components/placement/load/PlacementLoadSkeleton';

const STATUS: Record<ShipperBidStatus, { label: string; tone: PlTone }> = {
  sent: { label: 'Sent', tone: 'blue' },
  negotiate: { label: 'Negotiate', tone: 'amber' },
  accepted: { label: 'Accepted', tone: 'green' },
  rejected: { label: 'Rejected', tone: 'red' },
  replaced: { label: 'Replaced', tone: 'grey' },
  expired: { label: 'Expired', tone: 'grey' },
  withdrawn: { label: 'Withdrawn', tone: 'grey' },
};

/** What became of a shipper's earlier ask (it stays on the version it answered). */
const ANSWER: Record<
  'pending' | 'accepted' | 'rejected' | 'none',
  { label: string; tone: PlTone }
> = {
  accepted: { label: 'Accepted', tone: 'green' },
  rejected: { label: 'Rejected', tone: 'red' },
  pending: { label: 'Replaced by a revised bid', tone: 'grey' },
  none: { label: 'Replaced by a revised bid', tone: 'grey' },
};

/** Shipper contact: name, phone with copy, and Log shipper call. */
function ShipperContactCard() {
  const { header, open } = useLoadPage();
  const contact = header.shipper.contact;
  const active = !['memo_accepted', 'lost', 'cancelled'].includes(
    header.status
  );
  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(`Copied ${text}`);
    } catch {
      toast.error('Could not copy');
    }
  };
  return (
    <PlCard title="Shipper contact">
      <KvList
        items={[
          { label: 'Name', value: contact?.name ?? '—' },
          { label: 'Shipper', value: header.shipper.name ?? '—' },
          {
            label: 'Phone',
            value: contact?.phone ? (
              <span className="inline-flex items-center gap-1.5">
                {contact.phone}
                <button
                  type="button"
                  aria-label="Copy phone"
                  onClick={() => void copy(contact.phone!)}
                  className="rounded-md p-0.5 text-[#64748B] hover:bg-blue-50 hover:text-[#1D4FD8]"
                >
                  <Copy className="size-[15px]" />
                </button>
              </span>
            ) : (
              '—'
            ),
          },
        ]}
      />
      {header.canAct && active ? (
        <div className="mt-3.5 flex flex-wrap gap-2.5">
          <PlButton onClick={() => open({ kind: 'shipper_call' })}>
            <Phone />
            Log shipper call
          </PlButton>
        </div>
      ) : null}
    </PlCard>
  );
}

type NegotiateStep = 'ask' | 'agree' | 'send' | 'accept';

const NEGOTIATE_STEPS: { id: NegotiateStep; label: string }[] = [
  { id: 'ask', label: 'Ask the broker' },
  { id: 'agree', label: 'Broker agrees' },
  { id: 'send', label: 'Send to shipper' },
  { id: 'accept', label: 'Shipper accepts' },
];

/** Where the shipper's ask stands: the four steps, done up to the current one. */
function NegotiateSteps({ current }: { current: NegotiateStep }) {
  const at = NEGOTIATE_STEPS.findIndex((step) => step.id === current);
  return (
    <ol className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1.5 text-[12px]">
      {NEGOTIATE_STEPS.map((step, index) => {
        const done = index < at;
        const now = index === at;
        return (
          <li key={step.id} className="flex items-center gap-2">
            <span
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-semibold',
                done
                  ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]'
                  : now
                    ? 'border-[#BFD3F5] bg-[#EFF6FF] text-[#1D4FD8]'
                    : 'border-[#E8EDF4] bg-white text-[#64748B]'
              )}
            >
              {done ? (
                <Check className="size-3" />
              ) : (
                <span className="tabular-nums">{index + 1}</span>
              )}
              {step.label}
            </span>
            {index < NEGOTIATE_STEPS.length - 1 ? (
              <span className="h-px w-4 bg-[#CBD5E1]" aria-hidden />
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}

/**
 * The shipper asked a lower price. Placement doesn't accept it for him: Ask the broker (a lower
 * rate on WhatsApp, PLC-05) → the broker agrees (his tap, or recorded after a call) → Send ₹X to
 * the shipper (a revised version) → the shipper accepts in his app, and only then does the load
 * move to Truck and driver.
 */
function NegotiateActions({
  bid,
  asked,
  contactName,
  brokerName,
  canAct,
  sending,
  answering,
  rejecting,
  settings,
  onAskBroker,
  onBrokerAnswer,
  onSend,
  onSendToSuperAdmin,
  onRevise,
  onCallBroker,
  onReject,
}: {
  bid: ShipperBidVersion;
  asked: number;
  contactName: string;
  brokerName: string;
  canAct: boolean;
  sending: boolean;
  answering: boolean;
  rejecting: boolean;
  settings: MarginSettings;
  onAskBroker: () => void;
  onBrokerAnswer: (agreed: boolean) => void;
  onSend: () => void;
  onSendToSuperAdmin: (brokerRate: number) => void;
  onRevise: () => void;
  onCallBroker: () => void;
  onReject: () => void;
}) {
  const ask = bid.brokerAsk;
  const answer = ask?.answer ?? null;
  const rateNow = bid.brokerRateNow ?? bid.brokerRate;
  const sendBelow =
    rateNow !== null ? isBelowFloor(asked, rateNow, settings) : false;
  const current: NegotiateStep = !ask
    ? 'ask'
    : answer === 'pending'
      ? 'agree'
      : answer === 'agreed'
        ? 'send'
        : 'ask';

  const sendButton = (primary: boolean) =>
    sendBelow && rateNow !== null ? (
      <PlButton onClick={() => onSendToSuperAdmin(rateNow)}>
        <ShieldCheck />
        Send {rupees(asked)} to Super Admin
      </PlButton>
    ) : (
      <PlButton
        kind={primary ? 'pri' : 'line'}
        isLoading={sending}
        onClick={onSend}
      >
        <Send />
        Send {rupees(asked)} to the shipper
      </PlButton>
    );

  return (
    <>
      <NegotiateSteps current={current} />

      {ask && answer === 'pending' ? (
        <PlAlert tone="blue" icon={<Send />} className="mt-3">
          Asked {brokerName} for <b>{rupees(ask.rate)}</b> on WhatsApp{' '}
          {istTime(ask.sentAt)} (his bid {rupees(rateNow)}). Waiting for his
          answer. If he answers on a call, record it here.
        </PlAlert>
      ) : ask && answer === 'agreed' ? (
        <PlAlert tone="green" icon={<Check />} className="mt-3">
          {brokerName} agreed to <b>{rupees(ask.rate)}</b>
          {ask.answeredAt ? ` at ${istTime(ask.answeredAt)}` : ''}. Margin at{' '}
          {rupees(asked)}:{' '}
          <Margin percent={ask.margin?.marginPercent} tone={ask.margin?.tone} />
          . Send it to {contactName}; the load moves on when he accepts.
        </PlAlert>
      ) : ask && answer === 'declined' ? (
        <PlAlert tone="red" className="mt-3">
          {brokerName} declined {rupees(ask.rate)}
          {ask.answeredAt ? ` at ${istTime(ask.answeredAt)}` : ''}. His bid
          stays {rupees(rateNow)}. Ask again at another rate, or send a revised
          bid.
        </PlAlert>
      ) : null}

      {canAct ? (
        <div className="mt-3 flex flex-wrap gap-2.5">
          {!ask || answer === 'declined' ? (
            <>
              <PlButton kind="pri" onClick={onAskBroker}>
                {answer === 'declined'
                  ? 'Ask the broker again'
                  : 'Ask the broker'}
              </PlButton>
              {sendButton(false)}
            </>
          ) : answer === 'pending' ? (
            <>
              <PlButton
                kind="grn"
                isLoading={answering}
                onClick={() => onBrokerAnswer(true)}
              >
                Broker agreed {rupees(ask.rate)}
              </PlButton>
              <PlButton
                isLoading={answering}
                onClick={() => onBrokerAnswer(false)}
              >
                Broker declined
              </PlButton>
            </>
          ) : (
            sendButton(true)
          )}
          {bid.partnerId ? (
            <PlButton onClick={onRevise}>Send revised bid</PlButton>
          ) : null}
          <PlButton onClick={onCallBroker}>Call the broker</PlButton>
          <PlButton kind="ghost" isLoading={rejecting} onClick={onReject}>
            Reject
          </PlButton>
        </div>
      ) : null}
    </>
  );
}

/**
 * Shipper bid (ADM-PLC-012, handover prototype tabShipper): the thread of Loadsmart's bids — price,
 * truck, broker rate and margin, the price the shipper asked with Negotiate and what to do about
 * it (Ask the broker, Send ₹X to the shipper or to Super Admin, Send revised bid, Call the broker,
 * Reject — Placement never accepts his price for him), a rate agreed
 * on a call — next to the shipper's contact and what he sees on WhatsApp.
 */
export function ShipperBidTab() {
  const { header, now, open, openTab, revise } = useLoadPage();
  const { sourcingId } = header;
  const { data, isLoading, isError, error } = useGetShipperBidQuery(
    sourcingId,
    {
      pollingInterval: LOAD_POLL_MS,
      skipPollingIfUnfocused: true,
    }
  );
  const [sendOffer, { isLoading: sending }] = useSendPlacementOfferMutation();
  const [recordAnswer, { isLoading: answering }] =
    useRecordBrokerAnswerMutation();
  const [rejectPrice, { isLoading: rejecting }] =
    useRejectShipperPriceMutation();

  if (isLoading) {
    return <LoadTabSkeleton label="Loading the shipper bid" />;
  }
  if (isError || !data) {
    return (
      <PlCard>
        <PlEmpty title="The shipper bid could not be loaded">
          {getApiErrorMessage(error)}
        </PlEmpty>
      </PlCard>
    );
  }

  const settings = data.settings;
  const latest = data.bids[0] ?? null;
  const contactName = header.shipper.contact?.name ?? 'The shipper';
  const brokerName =
    (header.pricing.stage === 'with_shipper'
      ? header.pricing.brokerName
      : null) ?? 'The broker';

  if (!latest) {
    return (
      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        <PlCard>
          <PlEmpty
            icon={<Send />}
            title="No bid sent to the shipper yet"
            action={
              <PlButton onClick={() => openTab('brokers_and_bids')}>
                Go to Brokers and bids
              </PlButton>
            }
          >
            Select a broker rate with a Vahan-cleared truck on Brokers and bids,
            then send Loadsmart&apos;s bid.
          </PlEmpty>
        </PlCard>
        <div className="flex flex-col gap-5">
          <ShipperContactCard />
        </div>
      </div>
    );
  }

  const pendingFloor =
    data.floorApprovals.find((row) => row.status === 'pending') ?? null;

  /** "Send ₹X to the shipper": a revised bid at the price he asked, on the broker's rate now.
   *  It goes as a new version; only his own Accept moves the load to Truck and driver. */
  const onSendAsked = async (bid: ShipperBidVersion, price: number) => {
    const brokerRate = bid.brokerRateNow ?? bid.brokerRate;
    if (!bid.partnerBidId || brokerRate === null) return;
    try {
      await sendOffer({
        sourcingId,
        partnerBidId: bid.partnerBidId,
        price,
      }).unwrap();
      toast.success(
        `${rupees(price)} sent to the shipper as version ${bid.version + 1}. The load moves on when he accepts.`
      );
    } catch (sendError) {
      const block = floorBlockOf(sendError);
      const reason = (
        sendError as { data?: { error?: { details?: { reason?: string } } } }
      )?.data?.error?.details?.reason;
      if (block) {
        open({
          kind: 'floor',
          price,
          brokerRate,
          floorKind: 'send_bid',
          partnerBidId: bid.partnerBidId,
          brokerPartnerId: bid.partnerId ?? undefined,
        });
      } else if (reason === 'not_lowest' && bid.partnerId) {
        // Not P1 any more: the send bar asks for the reason.
        revise(bid.partnerId, price);
      } else {
        toast.error(getApiErrorMessage(sendError));
      }
    }
  };

  const onBrokerAnswer = async (agreed: boolean) => {
    try {
      await recordAnswer({ sourcingId, agreed }).unwrap();
      toast.success(
        agreed
          ? 'Broker agreed. Send the price to the shipper'
          : 'Broker declined. His bid stays as it was'
      );
    } catch (answerError) {
      toast.error(getApiErrorMessage(answerError));
    }
  };

  const onReject = async () => {
    try {
      await rejectPrice(sourcingId).unwrap();
      toast.success("Shipper's price rejected; pick another bid");
      openTab('brokers_and_bids');
    } catch (rejectError) {
      toast.error(getApiErrorMessage(rejectError));
    }
  };

  // Oldest first, as the prototype reads the conversation.
  const versions = [...data.bids].reverse();

  return (
    <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
      <PlCard title="Bid and negotiation thread" bodyClassName="pt-1.5">
        {versions.map((bid) => {
          const status = STATUS[bid.status] ?? {
            label: bid.status,
            tone: 'grey',
          };
          const asked = bid.priceAsked;
          const negotiating = Boolean(asked) && bid.status === 'negotiate';
          const askBelow =
            asked && bid.brokerRate !== null
              ? isBelowFloor(asked.price, bid.brokerRate, settings)
              : false;
          const gap = asked ? bid.price - asked.price : 0;
          return (
            <div key={bid.id} className="mt-2.5">
              {/* Loadsmart's bid (prototype .thr.me). The version the shipper negotiated is ringed
                  amber, and his ask hangs off it on a connector so it's clear which bid it answers. */}
              <div
                className={cn(
                  'rounded-xl border bg-[#FBFCFE] px-3.5 py-3',
                  negotiating
                    ? 'border-[#FED7AA] shadow-[0_0_0_3px_#FFF4E5]'
                    : 'border-[#E8EDF4]',
                  bid.status === 'replaced' && 'opacity-80'
                )}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[14px] font-semibold">
                    Loadsmart&apos;s bid · version {bid.version}
                  </span>
                  <PlPill tone={status.tone}>{status.label}</PlPill>
                  <span className="flex-1" />
                  <span className={PL_MUTED}>{istDateTime(bid.sentAt)}</span>
                </div>
                <div className="mt-2 flex flex-wrap gap-7">
                  <div>
                    <div className={PL_MUTED}>Price</div>
                    <div className="font-poppins text-[18px] font-semibold tabular-nums">
                      {rupees(bid.price)}
                    </div>
                  </div>
                  <div>
                    <div className={PL_MUTED}>Truck</div>
                    <div className="mt-1">
                      {bid.vehicleNumber ? (
                        <Plate>{bid.vehicleNumber}</Plate>
                      ) : (
                        '—'
                      )}
                    </div>
                  </div>
                  <div>
                    <div className={PL_MUTED}>Broker rate</div>
                    <div className="mt-1 text-[14px] font-semibold tabular-nums">
                      {rupees(bid.brokerRate)}
                    </div>
                  </div>
                  <div>
                    <div className={PL_MUTED}>Margin</div>
                    <div className="mt-1 text-[14px]">
                      <Margin
                        percent={bid.margin?.marginPercent}
                        tone={bid.margin?.tone}
                      />
                    </div>
                  </div>
                </div>
                <div className={`${PL_MUTED} mt-2`}>
                  LS_N_0067 · WhatsApp and app · sent {istTime(bid.sentAt)}
                  {bid.decidedAt ? ` · answered ${istTime(bid.decidedAt)}` : ''}
                </div>
              </div>

              {asked ? (
                <div className="ml-6 border-l-2 border-[#FED7AA] pl-4 pt-2.5">
                  {negotiating ? (
                    <div className="rounded-xl border border-[#FED7AA] bg-[#FFFBF5] px-3.5 py-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[14px] font-semibold">
                          {contactName} asked for {rupees(asked.price)}
                        </span>
                        <span className="flex-1" />
                        <span className={PL_MUTED}>Negotiate on WhatsApp</span>
                      </div>
                      <div className={`${PL_MUTED} mt-1`}>
                        On version {bid.version} ({rupees(bid.price)})
                        {gap > 0
                          ? ` · ${rupees(gap)} below our price`
                          : gap < 0
                            ? ` · ${rupees(-gap)} above our price`
                            : ''}
                        {asked.at ? ` · ${istTime(asked.at)}` : ''}
                      </div>
                      <div className={`${PL_MUTED} mt-1`}>
                        Margin at this price{' '}
                        <Margin
                          percent={asked.margin?.marginPercent}
                          tone={asked.margin?.tone}
                        />
                        {askBelow && bid.brokerRate !== null
                          ? ` · below the ${pct(settings.marginFloorPercent)} floor. Lowest this broker rate allows: ${rupees(
                              lowestPriceAllowed(bid.brokerRate, settings)
                            )}`
                          : ''}
                      </div>
                      {header.status === 'floor_approval_pending' &&
                      pendingFloor ? (
                        <PlAlert
                          tone="amber"
                          icon={<ShieldCheck />}
                          className="mt-2.5"
                        >
                          Sent to Super Admin{' '}
                          {ago(pendingFloor.requestedAt, now)}: “
                          {pendingFloor.note}”
                        </PlAlert>
                      ) : (
                        <NegotiateActions
                          bid={bid}
                          asked={asked.price}
                          contactName={contactName}
                          brokerName={brokerName}
                          canAct={header.canAct}
                          sending={sending}
                          answering={answering}
                          rejecting={rejecting}
                          onAskBroker={() => open({ kind: 'ask_broker', bid })}
                          onBrokerAnswer={(agreed) =>
                            void onBrokerAnswer(agreed)
                          }
                          onSend={() => void onSendAsked(bid, asked.price)}
                          onSendToSuperAdmin={(brokerRate) =>
                            open({
                              kind: 'floor',
                              price: asked.price,
                              brokerRate,
                              floorKind: 'send_bid',
                              partnerBidId: bid.partnerBidId ?? undefined,
                              brokerPartnerId: bid.partnerId ?? undefined,
                            })
                          }
                          onRevise={() =>
                            bid.partnerId && revise(bid.partnerId, bid.price)
                          }
                          onCallBroker={() =>
                            open({
                              kind: 'log_call',
                              partnerId: bid.partnerId ?? undefined,
                            })
                          }
                          onReject={() => void onReject()}
                          settings={settings}
                        />
                      )}
                    </div>
                  ) : (
                    // An earlier ask, already answered: kept on its version as history.
                    <div className="rounded-xl border border-[#E8EDF4] bg-white px-3.5 py-2.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[13px] font-semibold">
                          {contactName} asked for {rupees(asked.price)}
                        </span>
                        <PlPill tone={ANSWER[asked.answer ?? 'none'].tone}>
                          {ANSWER[asked.answer ?? 'none'].label}
                        </PlPill>
                        <span className="flex-1" />
                        <span className={PL_MUTED}>
                          On version {bid.version}
                          {asked.at ? ` · ${istTime(asked.at)}` : ''}
                        </span>
                      </div>
                      <div className={`${PL_MUTED} mt-1`}>
                        Margin at this price{' '}
                        <Margin
                          percent={asked.margin?.marginPercent}
                          tone={asked.margin?.tone}
                        />
                      </div>
                    </div>
                  )}
                </div>
              ) : null}
            </div>
          );
        })}

        {data.callRate ? (
          <div className="mt-3 rounded-xl border border-[#E8EDF4] px-3.5 py-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-semibold">
                Accepted on a call at {rupees(data.callRate.price)}
              </span>
              {data.callRate.status === 'disputed' ? (
                <PlPill tone="red">Disputed by the shipper</PlPill>
              ) : (
                <PlPill tone="green">Recorded by Placement</PlPill>
              )}
            </div>
            <div className={`${PL_MUTED} mt-1`}>
              {data.callRate.status === 'disputed'
                ? `He tapped Not confirmed by me ${ago(data.callRate.disputedAt, now)}. Call the shipper.`
                : 'LS_N_0068 in app: Bid accepted, load memo next. The load memo is his written confirmation.'}
            </div>
          </div>
        ) : null}
      </PlCard>

      <div className="flex flex-col gap-5">
        <ShipperContactCard />
        <PlCard title="What the shipper sees">
          <WhatsAppPreview
            template="LS_N_0067"
            text={`🚚 *Loadsmart's bid for your load*\n\n📍 ${header.lane.from ?? '—'} → ${
              header.lane.to ?? '—'
            }\n🚛 Truck: *${latest.vehicleNumber ?? '—'}* (${
              header.requirement.truck.type ?? '—'
            })\n🗓️ Reporting: ${istDateTime(header.clocks.reportingAt)}\n💰 Rate: *${rupees(
              latest.price
            )}*\n\nAccept it and we'll send the load memo.`}
            buttons={['Accept', 'Negotiate', 'Reject']}
            note="Negotiate opens a price form; his price lands here and he is told “Our representative will call you shortly.” The broker is never named. No reminder: call if he doesn't answer."
          />
        </PlCard>
      </div>
    </div>
  );
}
