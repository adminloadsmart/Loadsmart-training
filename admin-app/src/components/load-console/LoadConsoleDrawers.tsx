'use client';

import * as React from 'react';

import { Button } from '@/components/admin/ui/Button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  formatCurrency,
  RateStars,
} from '@/components/load-console/LoadConsoleUi';
import { findLeg, findLoadForLeg } from '@/data/load-console-data';
import { NOTIFICATION_DOT_CLASSES } from '@/data/load-console-ui';
import { cn } from '@/lib/utils';
import type {
  DrawerHeaderProps,
  DrawerPanelProps,
  NegotiateDrawerProps,
  NotificationsDrawerProps,
  PublishDrawerProps,
  QuoteDrawerProps,
  SourcingDrawerProps,
} from '@/types/components/load-console';

export function DrawerPanel({
  drawer,
  loads,
  publishDraft,
  quoteDraft,
  notifications,
  onClose,
  onPublishDraftChange,
  onQuoteDraftChange,
  onPublish,
  onPickBid,
  onDropBid,
  onNegotiate,
  onCounter,
  onSendQuote,
  onAdjustAndRepub,
}: DrawerPanelProps) {
  return (
    <Dialog open={!!drawer} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="flex max-h-[85vh] w-[min(94vw,720px)] max-w-none flex-col gap-0 overflow-hidden p-0">
        {drawer ? (
          <>
            {drawer.type === 'pub' && publishDraft && (
              <PubDrawer
                loads={loads}
                publishDraft={publishDraft}
                onPublishDraftChange={onPublishDraftChange}
                onPublish={onPublish}
              />
            )}
            {drawer.type === 'sourcing' && (
              <SourcingDrawer
                loads={loads}
                legId={drawer.legId}
                onPickBid={onPickBid}
                onDropBid={onDropBid}
                onNegotiate={onNegotiate}
                onAdjustAndRepub={onAdjustAndRepub}
              />
            )}
            {drawer.type === 'negotiate' && (
              <NegotiateDrawer
                loads={loads}
                legId={drawer.legId}
                bidId={drawer.bidId}
                onCounter={onCounter}
              />
            )}
            {drawer.type === 'quote' && quoteDraft && (
              <QuoteDrawer
                loads={loads}
                quoteDraft={quoteDraft}
                onQuoteDraftChange={onQuoteDraftChange}
                onSendQuote={onSendQuote}
              />
            )}
            {drawer.type === 'notifs' && (
              <NotifsDrawer notifications={notifications} />
            )}
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

// ── Drawer header ─────────────────────────────────────────────────────────

function DrawerHd({ title, subtitle }: DrawerHeaderProps) {
  return (
    <DialogHeader className="shrink-0 border-b border-border px-6 py-5 pr-12">
      <DialogTitle className="font-poppins text-[17px] font-bold tracking-[-0.01em]">
        {title}
      </DialogTitle>
      {subtitle ? (
        <DialogDescription className="text-[12.5px]">
          {subtitle}
        </DialogDescription>
      ) : null}
    </DialogHeader>
  );
}

// ── Pub drawer ────────────────────────────────────────────────────────────

function PubDrawer({
  loads,
  publishDraft,
  onPublishDraftChange,
  onPublish,
}: PublishDrawerProps) {
  const leg = findLeg(loads, publishDraft.id);
  if (!leg) return null;
  const load = findLoadForLeg(loads, leg);
  if (!load) return null;
  const price =
    publishDraft.price != null ? publishDraft.price : leg.shipperPrice || 0;
  const cut = Math.round((price * publishDraft.margin) / 100);
  const offer = price - cut;

  return (
    <>
      <DrawerHd
        title={`Price and publish · ${leg.id}`}
        subtitle={`${load.shipper.name} · ${leg.tons} MT · ${load.from.city} → ${load.to.city}`}
      />
      <div className="flex flex-1 flex-col gap-5 overflow-y-auto px-6 py-5">
        {/* KV summary */}
        <div className="grid grid-cols-[150px_1fr] gap-x-4 gap-y-3 text-[13.5px]">
          <span className="font-medium text-muted-foreground">Customer</span>
          <span>
            {load.customer || load.shipper.name}
            {load.po ? ' · PO ' + load.po : ''}
          </span>
          <span className="font-medium text-muted-foreground">Cargo</span>
          <span>
            {load.cargo.commodity} · {leg.tons} MT
          </span>
          <span className="font-medium text-muted-foreground">Pick Up</span>
          <span>{load.pickAt}</span>
        </div>

        {price > 0 ? (
          <div className="flex items-center justify-between rounded-xl border border-blue-200 bg-blue-50 px-4 py-4">
            <span className="text-[11.5px] font-bold uppercase tracking-[0.08em] text-primary">
              Shipper Will Pay
            </span>
            <span className="font-poppins text-[22px] font-bold text-primary">
              {formatCurrency(price)}
            </span>
          </div>
        ) : (
          <div>
            <label
              htmlFor="pub-shipper-price"
              className="mb-1 block text-[12px] font-semibold text-muted-foreground"
            >
              Shipper price <span className="text-destructive">*</span>
            </label>
            <input
              id="pub-shipper-price"
              type="number"
              placeholder="What They Agreed to Pay"
              onChange={(e) =>
                onPublishDraftChange({
                  ...publishDraft,
                  price: Math.max(0, +e.target.value || 0),
                })
              }
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[13px] outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
        )}

        {/* Margin */}
        <div>
          <h4 className="mb-3 font-poppins text-[15px] font-bold text-foreground">
            Our Cut
          </h4>
          <div className="flex flex-wrap items-center gap-2.5">
            {[8, 10, 12, 15, 18].map((m) => (
              <Button
                key={m}
                type="button"
                size="sm"
                variant={publishDraft.margin === m ? 'default' : 'outline'}
                onClick={() =>
                  onPublishDraftChange({ ...publishDraft, margin: m })
                }
              >
                {m}%
              </Button>
            ))}
            <div className="flex items-center gap-1 rounded-lg border border-border bg-background px-3 py-1.5">
              <input
                type="number"
                value={publishDraft.margin}
                min={0}
                max={60}
                onChange={(e) =>
                  onPublishDraftChange({
                    ...publishDraft,
                    margin: Math.max(0, Math.min(60, +e.target.value || 0)),
                  })
                }
                className="w-14 bg-transparent text-[13px] outline-none"
              />
              <span className="text-[12.5px] text-muted-foreground">%</span>
            </div>
          </div>
        </div>

        {/* Calc */}
        <div className="grid grid-cols-[150px_1fr] items-center gap-y-3 rounded-xl border border-border bg-muted/30 p-5 text-[13.5px]">
          <span className="font-medium text-foreground">Shipper Price</span>
          <span className="font-medium">{formatCurrency(price)}</span>
          <span className="font-medium text-foreground">Loadsmart Keeps</span>
          <span className="font-semibold text-primary">
            {formatCurrency(cut)}
          </span>
          <span className="font-semibold text-foreground">
            Published to Carriers
          </span>
          <span className="font-poppins text-[22px] font-bold">
            {formatCurrency(offer)}
          </span>
        </div>

        <p className="text-[12.5px] leading-relaxed text-muted-foreground">
          Carriers See the Published Number and Either Take it or Bid Under it.
          Whatever They Come Back with, the Shipper Still Pays{' '}
          {formatCurrency(price)} — The Difference is Ours.
        </p>
      </div>
      <Button
        type="button"
        variant="brand"
        size="lg"
        onClick={onPublish}
        className="h-auto w-full rounded-none py-4 text-[14px]"
      >
        Publish {formatCurrency(offer)} to carriers
      </Button>
    </>
  );
}

// ── Sourcing drawer ───────────────────────────────────────────────────────

function SourcingDrawer({
  loads,
  legId,
  onPickBid,
  onDropBid,
  onNegotiate,
  onAdjustAndRepub,
}: SourcingDrawerProps) {
  const leg = findLeg(loads, legId);
  if (!leg) return null;
  const load = findLoadForLeg(loads, leg);
  if (!load) return null;
  const openBids = leg.bids
    .filter((bid) => bid.status !== 'rejected')
    .sort((first, second) => first.amount - second.amount);
  const b1 = openBids[0];

  return (
    <>
      <DrawerHd
        title={`${leg.id} · sourcing`}
        subtitle={`${load.shipper.name} · ${leg.tons} MT · ${load.from.city} → ${load.to.city}`}
      />
      <div className="flex flex-1 flex-col gap-5 overflow-y-auto bg-card px-6 py-5">
        {/* Summary KV */}
        <div className="grid grid-cols-[150px_1fr] gap-x-4 gap-y-3 text-[13.5px]">
          <span className="font-medium text-muted-foreground">Cargo</span>
          <span>
            {load.cargo.commodity} · {leg.tons} MT
          </span>
          <span className="font-medium text-muted-foreground">Pick Up</span>
          <span>{load.pickAt}</span>
          <span className="font-medium text-muted-foreground">Distance</span>
          <span>{load.km} kms</span>
          <span className="font-medium text-muted-foreground">
            Shipper Pays
          </span>
          <span className="font-medium">
            {formatCurrency(leg.shipperPrice || 0)}
          </span>
          <span className="font-medium text-muted-foreground">
            Published to Carriers
          </span>
          <span className="font-medium">{formatCurrency(leg.offer || 0)}</span>
          <span className="font-medium text-muted-foreground">Best Bid</span>
          <span className="font-medium">
            {b1
              ? formatCurrency(b1.amount) + ' · ' + b1.carrier
              : 'no bids yet'}
          </span>
          <span className="font-medium text-muted-foreground">
            Our Cut If Taken
          </span>
          <span
            className={cn(
              'font-semibold',
              b1 && (leg.shipperPrice || 0) - b1.amount < 0
                ? 'text-destructive'
                : 'text-primary'
            )}
          >
            {b1
              ? ((leg.shipperPrice || 0) - b1.amount < 0 ? '− ' : '') +
                formatCurrency(Math.abs((leg.shipperPrice || 0) - b1.amount)) +
                ((leg.shipperPrice || 0) - b1.amount < 0 ? ' LOSS' : '')
              : '—'}
          </span>
        </div>

        <div className="flex items-center justify-between">
          <h4 className="font-poppins text-[15px] font-bold text-foreground">
            Carrier Bids
          </h4>
          <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
            Shipper Never Sees These
          </span>
        </div>

        {openBids.length ? (
          openBids.map((bid, i) => (
            <div
              key={bid.id}
              className="rounded-xl border border-border bg-card p-4 shadow-sm"
            >
              <div className="mb-3 flex items-start gap-3">
                <span className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-full bg-muted text-[12px] font-extrabold text-primary">
                  {i + 1}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-[14px] font-semibold">
                    {bid.carrier}
                    {bid.status === 'accepted' && (
                      <span className="rounded-full bg-green-50 px-2 py-0.5 text-[10.5px] font-bold text-green-700">
                        Selected
                      </span>
                    )}
                    {bid.negotiated && (
                      <span className="rounded-full bg-orange-50 px-2 py-0.5 text-[10.5px] font-bold text-orange-700">
                        Countered
                      </span>
                    )}
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-1 text-[12px] text-muted-foreground">
                    <RateStars rating={bid.rating} />· {bid.truckNo} ·{' '}
                    {bid.driver || 'driver not assigned'}
                  </div>
                  <div className="mt-0.5 text-[12px] text-muted-foreground">
                    {bid.km} kms away · bid {bid.placedAt}
                  </div>
                </div>
                <div className="shrink-0 font-poppins text-[19px] font-bold">
                  {formatCurrency(bid.amount)}
                </div>
              </div>
              <div className="flex gap-2.5">
                <Button
                  type="button"
                  size="sm"
                  variant="success"
                  onClick={() => onPickBid(legId, bid.id)}
                  className="flex-1 font-bold"
                >
                  Select this Carrier
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => onNegotiate(legId, bid.id)}
                  className="flex-1 font-bold"
                >
                  Negotiate
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="destructive-outline"
                  onClick={() => onDropBid(legId, bid.id)}
                  className="font-bold"
                >
                  Reject
                </Button>
              </div>
            </div>
          ))
        ) : (
          <div className="rounded-xl border border-dashed border-border p-6 text-center">
            <b className="block text-[15px] font-semibold">
              {leg.bids.length ? 'Every Bid was Rejected' : 'No Bids Yet'}
            </b>
            <p className="mt-1 text-[13.5px] text-muted-foreground">
              {leg.bids.length
                ? 'Adjust the Price and Republish, or Wait for Fresh Offers.'
                : 'Carriers on this Lane Are Still Looking — A Better Published Number Brings Them Faster.'}
            </p>
          </div>
        )}

        {!leg.carrier && (
          <Button
            type="button"
            variant="outline"
            onClick={() => onAdjustAndRepub(legId)}
            className="w-full"
          >
            Adjust Price & Republish
          </Button>
        )}
      </div>
    </>
  );
}

// ── Negotiate drawer ──────────────────────────────────────────────────────

function NegotiateDrawer({
  loads,
  legId,
  bidId,
  onCounter,
}: NegotiateDrawerProps) {
  const leg = findLeg(loads, legId);
  const bid = leg?.bids.find((candidate) => candidate.id === bidId);
  const [amount, setAmount] = React.useState<number>(
    bid ? Math.round(bid.amount * 0.94) : 0
  );
  const [note, setNote] = React.useState('');

  if (!leg || !bid) return null;

  return (
    <>
      <DrawerHd
        title={`Negotiate with ${bid.carrier}`}
        subtitle={`${leg.id} · they asked ${formatCurrency(bid.amount)}`}
      />
      <div className="flex flex-1 flex-col overflow-y-auto pl-5 pr-5 pt-4   gap-4">
        <div>
          <label className="mb-1 block text-[12px] font-semibold text-muted-foreground">
            Counter Offer
          </label>
          <input
            type="number"
            value={amount}
            onChange={(e) => setAmount(+e.target.value)}
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[13px] outline-none focus:ring-2 focus:ring-primary"
          />
          <p className="mt-1 text-[11.5px] text-muted-foreground">
            They See it Instantly and Can Accept or Come Back Once More.
          </p>
        </div>
        <div>
          <label className="mb-1 block text-[12px] font-semibold text-muted-foreground">
            Note
          </label>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. return load available on this lane"
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[13px] outline-none focus:ring-2 focus:ring-primary"
          />
        </div>
      </div>
      <button
        type="button"
        onClick={() => onCounter(legId, bidId, amount)}
        className=" mt-auto w-full  bg-primary px-4 py-5 text-[13px] font-semibold text-primary-foreground hover:bg-primary/90 transition-colors"
      >
        Send Counter Offer
      </button>
    </>
  );
}

// ── Quote drawer ──────────────────────────────────────────────────────────

function QuoteDrawer({
  loads,
  quoteDraft,
  onQuoteDraftChange,
  onSendQuote,
}: QuoteDrawerProps) {
  const leg = findLeg(loads, quoteDraft.id);
  if (!leg || !leg.carrier) return null;
  const load = findLoadForLeg(loads, leg);
  if (!load) return null;
  const cost = leg.carrier.amount;
  const named = !!leg.shipperPrice;
  const quote = named
    ? leg.shipperPrice
    : Math.round(cost * (1 + quoteDraft.margin / 100));

  return (
    <>
      <DrawerHd
        title={`Quote the shipper · ${leg.id}`}
        subtitle={`${load.shipper.name} · ${leg.tons} MT`}
      />
      <div className="flex flex-1 flex-col gap-5 overflow-y-auto px-6 py-5">
        <div className="grid grid-cols-[150px_1fr] gap-x-4 gap-y-3 text-[13.5px]">
          <span className="font-medium text-muted-foreground">Carrier</span>
          <span>{leg.carrier.name}</span>
          <span className="font-medium text-muted-foreground">Vehicle</span>
          <span>
            {leg.carrier.truckNo}
            {leg.carrier.driver ? ' · ' + leg.carrier.driver : ''}
          </span>
          <span className="font-medium text-muted-foreground">
            Carrier Payout
          </span>
          <span className="font-medium">{formatCurrency(cost)}</span>
        </div>

        {!named && (
          <div>
            <h4 className="mb-3 font-poppins text-[15px] font-bold text-foreground">
              Our Margin
            </h4>
            <div className="flex flex-wrap items-center gap-2.5">
              {[8, 10, 12, 15, 18].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() =>
                    onQuoteDraftChange({ ...quoteDraft, margin: m })
                  }
                  className={`rounded-lg px-4 py-2 text-[13px] font-semibold transition-colors ${quoteDraft.margin === m ? 'bg-primary text-primary-foreground' : 'border border-border bg-background text-foreground hover:bg-muted'}`}
                >
                  {m}%
                </button>
              ))}
              <div className="flex items-center gap-1 rounded-lg border border-border bg-background px-3 py-1.5">
                <input
                  type="number"
                  value={quoteDraft.margin}
                  min={0}
                  max={60}
                  onChange={(e) =>
                    onQuoteDraftChange({
                      ...quoteDraft,
                      margin: Math.max(0, Math.min(60, +e.target.value || 0)),
                    })
                  }
                  className="w-14 bg-transparent text-[13px] outline-none"
                />
                <span className="text-[12.5px] text-muted-foreground">%</span>
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-[150px_1fr] items-center gap-y-3 rounded-xl border border-border bg-muted/30 p-5 text-[13.5px]">
          <span className="font-medium text-foreground">
            {named ? 'They Agreed to Pay' : 'Quote to the Shipper'}
          </span>
          <span className="font-medium">{formatCurrency(quote)}</span>
          <span className="font-medium text-foreground">Carrier Payout</span>
          <span className="font-medium">{formatCurrency(cost)}</span>
          <span className="font-semibold text-foreground">We Keep</span>
          <span className="font-poppins text-[22px] font-bold text-teal-600">
            {formatCurrency(quote - cost)}
          </span>
        </div>

        <p className="text-[12.5px] leading-relaxed text-muted-foreground">
          Confirming at the Price They Named. They See the Truck and the Rate —
          Never the Bid, the Payout or Our Cut.
        </p>
      </div>
      <button
        type="button"
        onClick={onSendQuote}
        className="w-full bg-brand-orange px-4 py-4 text-[14px] font-semibold text-brand-orange-foreground transition-colors hover:bg-brand-orange/90"
      >
        Confirm {formatCurrency(quote)} to {load.shipper.name}
      </button>
    </>
  );
}

// ── Notifications drawer ──────────────────────────────────────────────────

function NotifsDrawer({ notifications }: NotificationsDrawerProps) {
  return (
    <>
      <DrawerHd
        title="Notifications"
        subtitle="Loadsmart Operations — Load Console"
      />
      <div className="flex-1 overflow-y-auto px-5 py-4">
        {notifications.length ? (
          <ul className="flex flex-col divide-y divide-border">
            {notifications.map((n) => (
              <li key={n.id} className="flex items-start gap-3 py-3">
                <span
                  className={`mt-1 h-2 w-2 rounded-full shrink-0 ${NOTIFICATION_DOT_CLASSES['blue'] ?? 'bg-slate-400'}`}
                />
                <div className="flex-1 min-w-0">
                  <div className="text-[12.5px] font-semibold">{n.title}</div>
                  <p className="text-[11px] text-muted-foreground">{n.body}</p>
                  <span className="text-[11px] text-muted-foreground/70">
                    {n.time}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <div className="rounded-xl border border-dashed border-border p-6 text-center">
            <b className="block text-sm font-semibold">Nothing Pending</b>
            <p className="text-[11.5px] text-muted-foreground mt-1">
              Notifications Land Here as Console Actions Are Completed.
            </p>
          </div>
        )}
      </div>
    </>
  );
}
