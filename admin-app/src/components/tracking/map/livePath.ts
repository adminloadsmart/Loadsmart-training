'use client';

import { useSyncExternalStore } from 'react';

import type { LatLng } from './geo';

/**
 * Positions received over the /live socket since the page opened, for one trip. The trip's stored
 * track is only refetched every minute, so these extend the blue trail in between. Ported from the
 * shipper frontend's features/tracking/livePath.ts (trimmed to trips — no vehicle paths here).
 * A tiny external store: the socket handler pushes, the map hook reads.
 */
export interface LivePoint {
  /** Fix time, epoch ms. */
  t: number;
  position: LatLng;
}

const MAX_POINTS = 3000;
const EMPTY: readonly LivePoint[] = [];
const paths = new Map<string, readonly LivePoint[]>();
const listeners = new Set<() => void>();

export const tripPathKey = (tripId: string) => `trip:${tripId}`;

export function pushLivePoint(key: string, point: LivePoint) {
  const current = paths.get(key) ?? EMPTY;
  const last = current[current.length - 1];
  if (last && point.t <= last.t) return; // duplicate or out-of-order fix
  const next = [...current, point];
  paths.set(key, next.length > MAX_POINTS ? next.slice(-MAX_POINTS) : next);
  listeners.forEach((notify) => notify());
}

const subscribe = (notify: () => void) => {
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
  };
};

export function useLivePath(key: string | undefined): readonly LivePoint[] {
  return useSyncExternalStore(
    subscribe,
    () => (key ? (paths.get(key) ?? EMPTY) : EMPTY),
    () => EMPTY
  );
}
