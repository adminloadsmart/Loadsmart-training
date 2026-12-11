'use client';

import * as React from 'react';

import {
  EXECUTION_STEPS,
  INITIAL_LOADS,
  formatCurrency,
  SEED_NOTIFICATIONS,
  getAllLegs,
  formatDateOffset,
  findLeg,
  getNextStage,
  calculatePayout,
  getLegProvider,
  isLegReady,
  getLegTrail,
  findLoadForLeg,
  getMarketLegs,
  formatTime,
  seedLegBids,
} from '@/data/load-console-data';
import type {
  DrawerState,
  Leg,
  Load,
  PublishDraft,
  QuoteDraft,
} from '@/types/load-console';
import type { Notification } from '@/types/components/layout';

let logSequence = 10000;
let notificationSequence = 0;

function appendLegLogEntry(
  loads: Load[],
  legId: string,
  text: string,
  audience = 'all'
): Load[] {
  return loads.map((load) => ({
    ...load,
    legs: load.legs.map((leg) => {
      if (leg.id !== legId) return leg;
      return {
        ...leg,
        log: [
          ...(leg.log || []),
          {
            sequence: ++logSequence,
            text,
            audience,
            by: 'Loadsmart Operations (Loadsmart Admin Console)',
            timestamp: formatTime() + ', ' + formatDateOffset(0),
          },
        ],
      };
    }),
  }));
}

function updateLeg(loads: Load[], legId: string, patch: Partial<Leg>): Load[] {
  return loads.map((load) => ({
    ...load,
    legs: load.legs.map((leg) =>
      leg.id === legId ? { ...leg, ...patch } : leg
    ),
  }));
}

export type LoadBoardTab =
  'all' | 'topub' | 'source' | 'quoted' | 'won' | 'lost';

export interface UseLoadConsoleReturn {
  loads: Load[];
  page: 'board' | 'leg-lifecycle';
  activeLegId: string | null;
  activeBoardTab: LoadBoardTab;
  boardSearchQuery: string;
  drawer: DrawerState;
  publishDraft: PublishDraft | null;
  quoteDraft: QuoteDraft | null;
  toast: string | null;
  notifications: Notification[];
  unreadNotificationCount: number;
  // actions
  goTo: (page: 'board' | 'leg-lifecycle', arg?: string) => void;
  setActiveBoardTab: (tab: LoadBoardTab) => void;
  setBoardSearchQuery: (q: string) => void;
  closeDrawer: () => void;
  openPublishDrawer: (legId: string) => void;
  openSourcingDrawer: (legId: string) => void;
  openNegotiateDrawer: (legId: string, bidId: string) => void;
  openQuoteDrawer: (legId: string) => void;
  openNotificationsDrawer: () => void;
  setPublishDraft: (publishDraft: PublishDraft) => void;
  setQuoteDraft: (quoteDraft: QuoteDraft) => void;
  publishLeg: () => void;
  acceptBid: (legId: string, bidId: string) => void;
  rejectBid: (legId: string, bidId: string) => void;
  counterBid: (legId: string, bidId: string, amount: number) => void;
  sendQuote: () => void;
  attachLegDocument: (legId: string, k: keyof Leg['docs']) => void;
  addLegPing: (legId: string) => void;
  advanceLeg: (legId: string, utrNumber?: string) => void;
  runLegToCompletion: (legId: string) => void;
  markNotificationsRead: () => void;
}

export function useLoadConsole(): UseLoadConsoleReturn {
  const [loads, setLoads] = React.useState<Load[]>(INITIAL_LOADS);
  const [page, setPage] = React.useState<'board' | 'leg-lifecycle'>('board');
  const [activeLegId, setActiveLegId] = React.useState<string | null>(null);
  const [activeBoardTab, setActiveBoardTab] =
    React.useState<LoadBoardTab>('all');
  const [boardSearchQuery, setBoardSearchQuery] = React.useState('');
  const [drawer, setDrawer] = React.useState<DrawerState>(null);
  const [publishDraft, setPublishDraft] = React.useState<PublishDraft | null>(
    null
  );
  const [quoteDraft, setQuoteDraft] = React.useState<QuoteDraft | null>(null);
  const [toast, setToast] = React.useState<string | null>(null);
  const [notifications, setNotifications] = React.useState<Notification[]>(
    SEED_NOTIFICATIONS.map((n) => ({
      id: ++notificationSequence,
      title: n.title,
      body: n.body,
      time: 'just now',
      read: false,
    }))
  );
  const timerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = React.useCallback((msg: string) => {
    setToast(msg);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(
      () => setToast(null),
      Math.min(6000, 2200 + msg.length * 24)
    );
  }, []);

  const pushNotification = React.useCallback(
    (kind: string, title: string, body: string) => {
      setNotifications((prev) => [
        {
          id: ++notificationSequence,
          title,
          body,
          time: 'just now',
          read: false,
        },
        ...prev,
      ]);
      void kind;
    },
    []
  );

  React.useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    },
    []
  );

  const goTo = React.useCallback(
    (nextPage: 'board' | 'leg-lifecycle', legId?: string) => {
      setPage(nextPage);
      setActiveLegId(legId ?? null);
      setDrawer(null);
    },
    []
  );

  const closeDrawer = React.useCallback(() => setDrawer(null), []);

  const openPublishDrawer = React.useCallback((legId: string) => {
    setPublishDraft({ id: legId, margin: 12 });
    setDrawer({ type: 'pub', legId });
  }, []);

  const openSourcingDrawer = React.useCallback((legId: string) => {
    setDrawer({ type: 'sourcing', legId });
  }, []);

  const openNegotiateDrawer = React.useCallback(
    (legId: string, bidId: string) => {
      setDrawer({ type: 'negotiate', legId, bidId });
    },
    []
  );

  const openQuoteDrawer = React.useCallback(
    (legId: string) => {
      const leg = findLeg(loads, legId);
      if (!leg || !leg.carrier) {
        showToast('Select a carrier first');
        return;
      }
      setQuoteDraft({ id: legId, margin: 12 });
      setDrawer({ type: 'quote', legId });
    },
    [loads, showToast]
  );

  const openNotificationsDrawer = React.useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    setDrawer({ type: 'notifs' });
  }, []);

  const markNotificationsRead = React.useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  // ── Publish ──────────────────────────────────────────────────────────────
  const publishLeg = React.useCallback(() => {
    if (!publishDraft) return;
    const leg = findLeg(loads, publishDraft.id);
    if (!leg) return;
    const price =
      publishDraft.price != null ? publishDraft.price : leg.shipperPrice || 0;
    if (price <= 0) {
      showToast(
        'Set the shipper price first — nothing can be published against ₹0'
      );
      return;
    }
    const cut = Math.round((price * publishDraft.margin) / 100);
    const offer = price - cut;
    const republished = !!leg.offer;
    let next = updateLeg(loads, publishDraft.id, {
      shipperPrice:
        publishDraft.price != null ? publishDraft.price : leg.shipperPrice,
      offer,
      margin: cut,
      marginPct: publishDraft.margin,
    });
    // seed bids if none yet
    const updated = findLeg(next, publishDraft.id)!;
    if (!updated.bids.length) {
      const load = findLoadForLeg(next, updated);
      if (load) seedLegBids(updated, load, 2);
      next = updateLeg(next, publishDraft.id, { bids: updated.bids });
    }
    next = appendLegLogEntry(
      next,
      publishDraft.id,
      (republished ? 'Republished' : 'Published') +
        ' to Carriers at ' +
        formatCurrency(offer) +
        ' (' +
        publishDraft.margin +
        '% cut)',
      'ls'
    );
    setLoads(next);
    const lg = findLeg(next, publishDraft.id)!;
    const Lf = findLoadForLeg(next, lg)!;
    pushNotification(
      'b',
      'New Load on Carrier Lane — ' + publishDraft.id,
      Lf.from.city +
        ' → ' +
        Lf.to.city +
        ' · ' +
        lg.tons +
        ' MT · ' +
        formatCurrency(offer) +
        ' on Offer'
    );
    showToast(
      'Published at ' +
        formatCurrency(offer) +
        ' — carriers can take it or bid under it'
    );
    setActiveBoardTab('source');
    setDrawer(null);
  }, [publishDraft, loads, showToast, pushNotification]);

  // ── Pick bid ─────────────────────────────────────────────────────────────
  const acceptBid = React.useCallback(
    (legId: string, bidId: string) => {
      const leg = findLeg(loads, legId);
      if (!leg) return;
      const bid = leg.bids.find((candidate) => candidate.id === bidId);
      if (!bid) return;
      const newBids = leg.bids.map((candidate) => ({
        ...candidate,
        status:
          candidate.id === bidId
            ? ('accepted' as const)
            : candidate.status === 'accepted'
              ? ('open' as const)
              : candidate.status,
      }));
      let next = updateLeg(loads, legId, {
        bids: newBids,
        carrier: {
          name: bid.carrier,
          rating: bid.rating,
          truckNo: bid.truckNo,
          driver: bid.driver,
          driverPhone: bid.driverPhone,
          amount: bid.amount,
        },
      });
      next = appendLegLogEntry(
        next,
        legId,
        bid.carrier + ' Selected at ' + formatCurrency(bid.amount) + ' payout',
        'ls'
      );
      setLoads(next);
      showToast(
        bid.carrier +
          ' selected at ' +
          formatCurrency(bid.amount) +
          ' — now send the shipper a quote'
      );
      setQuoteDraft({ id: legId, margin: 12 });
      setDrawer({ type: 'quote', legId });
    },
    [loads, showToast]
  );

  // ── Drop bid ─────────────────────────────────────────────────────────────
  const rejectBid = React.useCallback(
    (legId: string, bidId: string) => {
      const leg = findLeg(loads, legId);
      if (!leg) return;
      const bid = leg.bids.find((candidate) => candidate.id === bidId);
      if (!bid) return;
      const newBids = leg.bids.map((candidate) =>
        candidate.id === bidId
          ? { ...candidate, status: 'rejected' as const }
          : candidate
      );
      let next = updateLeg(loads, legId, { bids: newBids });
      next = appendLegLogEntry(
        next,
        legId,
        'Bid from ' + bid.carrier + ' rejected',
        'ls'
      );
      setLoads(next);
      showToast(bid.carrier + ' rejected');
      setDrawer({ type: 'sourcing', legId });
    },
    [loads, showToast]
  );

  // ── Counter bid ──────────────────────────────────────────────────────────
  const counterBid = React.useCallback(
    (legId: string, bidId: string, amount: number) => {
      const leg = findLeg(loads, legId);
      if (!leg) return;
      const newBids = leg.bids
        .map((candidate) =>
          candidate.id === bidId
            ? {
                ...candidate,
                amount: Math.max(1, amount),
                negotiated: true,
                status: 'open' as const,
              }
            : candidate
        )
        .sort((first, second) => first.amount - second.amount);
      let next = updateLeg(loads, legId, { bids: newBids });
      next = appendLegLogEntry(
        next,
        legId,
        'Countered Bid at ' + formatCurrency(amount),
        'ls'
      );
      setLoads(next);
      const bid = leg.bids.find((candidate) => candidate.id === bidId);
      pushNotification(
        'a',
        'Counter Offer on ' + legId,
        formatCurrency(amount) + ' from Loadsmart'
      );
      showToast(
        'Counter of ' +
          formatCurrency(amount) +
          ' sent to ' +
          (bid?.carrier ?? '')
      );
      setDrawer({ type: 'sourcing', legId });
    },
    [loads, showToast, pushNotification]
  );

  // ── Send quote ───────────────────────────────────────────────────────────
  const sendQuote = React.useCallback(() => {
    if (!quoteDraft) return;
    const leg = findLeg(loads, quoteDraft.id);
    if (!leg || !leg.carrier) return;
    const load = findLoadForLeg(loads, leg);
    if (!load) return;
    const quote =
      leg.shipperPrice ||
      Math.round(leg.carrier.amount * (1 + quoteDraft.margin / 100));
    let next = updateLeg(loads, quoteDraft.id, {
      shipperPrice: leg.shipperPrice || quote,
      quote: {
        amount: quote,
        sentAt: formatTime() + ', ' + formatDateOffset(0),
        status: 'pending',
        margin: quote - leg.carrier.amount,
      },
    });
    next = appendLegLogEntry(
      next,
      quoteDraft.id,
      'Quote of ' + formatCurrency(quote) + ' Sent to ' + load.shipper.name
    );
    setLoads(next);
    pushNotification(
      'o',
      'Quote Ready for ' + load.id,
      formatCurrency(quote) + ' · ' + leg.tons + ' MT · Carrier Confirmed'
    );
    showToast(
      'Quote of ' + formatCurrency(quote) + ' sent to ' + load.shipper.name
    );
    setActiveBoardTab('quoted');
    setDrawer(null);
  }, [quoteDraft, loads, showToast, pushNotification]);

  // ── Leg doc ──────────────────────────────────────────────────────────────
  const attachLegDocument = React.useCallback(
    (legId: string, k: keyof Leg['docs']) => {
      const leg = findLeg(loads, legId);
      if (!leg) return;
      const newDocs = { ...leg.docs, [k]: 1 };
      let next = updateLeg(loads, legId, { docs: newDocs });
      const labels: Record<string, string> = {
        inv: 'Tax Invoice',
        eway: 'E-Way Bill',
        elr: 'E-LR',
        pod: 'e-POD',
      };
      next = appendLegLogEntry(next, legId, labels[k] + ' attached');
      setLoads(next);
      showToast(labels[k] + ' attached');
    },
    [loads, showToast]
  );

  // ── Leg ping ─────────────────────────────────────────────────────────────
  const addLegPing = React.useCallback(
    (legId: string) => {
      const leg = findLeg(loads, legId);
      if (!leg) return;
      const spots = [
        'Cleared the Plant Gate',
        'Crossed Nashik Bypass',
        'Halt · Driver Rest 30 min',
        'Crossed Shivpuri Toll',
        'Entered the Destination District',
        '5 KM from the Consignee',
      ];
      const spot =
        spots[Math.min(leg.pings.length, spots.length - 1)] ??
        'Position Update';
      const newPings = [
        ...leg.pings,
        {
          location: spot,
          timestamp: formatTime() + ', ' + formatDateOffset(0),
        },
      ];
      let next = updateLeg(loads, legId, { pings: newPings });
      next = appendLegLogEntry(next, legId, '📍 ' + spot);
      setLoads(next);
      showToast('Position updated');
    },
    [loads, showToast]
  );

  // ── Leg advance ──────────────────────────────────────────────────────────
  const advanceLeg = React.useCallback(
    (legId: string, utrNumber?: string) => {
      const leg = findLeg(loads, legId);
      if (!leg) return;
      const nextStage = getNextStage(leg);
      if (!nextStage) return;
      const newEx = leg.stageIndex + 1;
      const newExTrail = {
        ...leg.stageTimestamps,
        [nextStage.stepKey]: formatTime() + ', ' + formatDateOffset(0),
      };
      const payout = calculatePayout({ ...leg, stageIndex: newEx });
      const patch: Partial<Leg> = {
        stageIndex: newEx,
        stageTimestamps: newExTrail,
      };
      if (nextStage.stepKey === 'transit')
        patch.pay = { ...leg.pay, advance: payout.advance };
      if (nextStage.stepKey === 'settled') {
        patch.pay = {
          advance: leg.pay.advance,
          balance: payout.balance,
          utrNumber: utrNumber || 'UTR' + (100000 + leg.id.length * 7919),
        };
      }
      const word: Record<string, string> = {
        placed: 'Truck Placed',
        loading: 'Loading Confirmed',
        transit: 'On the Road',
        reached: 'Reached Delivery',
        pod: 'e-POD received',
        settled: 'Settled & Closed',
      };
      let next = updateLeg(loads, legId, patch);
      const stageWord = word[nextStage.stepKey] ?? nextStage.label;
      next = appendLegLogEntry(
        next,
        legId,
        stageWord + ' — ' + nextStage.subtitle
      );
      setLoads(next);
      showToast(legId + ' — ' + stageWord.toLowerCase());
    },
    [loads, showToast]
  );

  // ── Leg run all ──────────────────────────────────────────────────────────
  const runLegToCompletion = React.useCallback(
    (legId: string) => {
      const leg = findLeg(loads, legId);
      if (!leg) return;
      const fullDocs = { inv: 1, eway: 1, elr: 1, pod: 1 };
      const newPings = leg.pings.length
        ? leg.pings
        : [
            {
              location: 'Cleared the Plant Gate',
              timestamp: formatTime() + ', ' + formatDateOffset(0),
            },
          ];
      let current = { ...leg, docs: fullDocs, pings: newPings };
      const logEntries = [...(leg.log || [])];
      while (getNextStage(current)) {
        const nextStage = getNextStage(current)!;
        current = {
          ...current,
          stageIndex: current.stageIndex + 1,
          stageTimestamps: {
            ...current.stageTimestamps,
            [nextStage.stepKey]: formatTime() + ', ' + formatDateOffset(0),
          },
        };
        logEntries.push({
          sequence: ++logSequence,
          text: nextStage.label + ' — ' + nextStage.subtitle,
          audience: 'all',
          by: 'Loadsmart Operations (Loadsmart Admin Console)',
          timestamp: formatTime() + ', ' + formatDateOffset(0),
        });
      }
      const payout = calculatePayout(current);
      const patch: Partial<Leg> = {
        docs: fullDocs,
        pings: newPings,
        stageIndex: current.stageIndex,
        stageTimestamps: current.stageTimestamps,
        pay: {
          advance: payout.advance,
          balance: payout.balance,
          utrNumber: 'UTR' + (100000 + leg.id.length * 7919),
        },
        log: logEntries,
      };
      const next = updateLeg(loads, legId, patch);
      setLoads(next);
      showToast(
        legId + ' run to close — ' + formatCurrency(payout.total) + ' settled'
      );
    },
    [loads, showToast]
  );

  return {
    loads,
    page,
    activeLegId,
    activeBoardTab,
    boardSearchQuery,
    drawer,
    publishDraft,
    quoteDraft,
    toast,
    notifications,
    unreadNotificationCount: notifications.filter((n) => !n.read).length,
    goTo,
    setActiveBoardTab,
    setBoardSearchQuery,
    closeDrawer,
    openPublishDrawer,
    openSourcingDrawer,
    openNegotiateDrawer,
    openQuoteDrawer,
    openNotificationsDrawer,
    setPublishDraft,
    setQuoteDraft,
    publishLeg,
    acceptBid,
    rejectBid,
    counterBid,
    sendQuote,
    attachLegDocument,
    addLegPing,
    advanceLeg,
    runLegToCompletion,
    markNotificationsRead,
  };
}

// Re-export helpers needed by components
export {
  getAllLegs,
  getMarketLegs,
  findLeg,
  findLoadForLeg,
  isLegReady,
  getNextStage,
  calculatePayout,
  getLegProvider,
  getLegTrail,
  EXECUTION_STEPS,
  formatCurrency,
  formatTime,
  formatDateOffset,
};
