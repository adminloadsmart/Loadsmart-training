'use client';

import { useContext, useEffect, useRef } from 'react';

import { TrackingSocketContext } from './TrackingSocketProvider';
import {
  TRACKING_SOCKET_EVENTS,
  type TrackingSubscription,
} from './trackingSocket';

/** Ported from the shipper frontend's hooks/use-tracking-socket.ts (trimmed to what the map
 *  needs: a trip subscription and its position events — no fleet/vehicle rooms). */

export function useTrackingSocketStatus() {
  return useContext(TrackingSocketContext).status;
}

/** Listens to a tracking-service event while mounted. The handler may change without re-subscribing. */
export function useTrackingSocketEvent<T>(
  event: string,
  handler: (payload: T) => void
) {
  const { socket } = useContext(TrackingSocketContext);
  const latest = useRef(handler);
  useEffect(() => {
    latest.current = handler;
  });

  useEffect(() => {
    if (!socket) return;
    const listener = (payload: T) => latest.current(payload);
    socket.on(event, listener);
    return () => {
      socket.off(event, listener);
    };
  }, [socket, event]);
}

/**
 * Subscribes to a trip's live position. The server only streams `position` events for a target
 * once `subscribe` is acked, and forgets it on reconnect, so this re-emits on every (re)connect.
 * Pass `null` to skip.
 */
export function useTrackingSubscription(
  subscription: TrackingSubscription | null
) {
  const { socket } = useContext(TrackingSocketContext);
  const key = JSON.stringify(subscription);

  useEffect(() => {
    if (!socket || !key || key === 'null') return;
    const target = JSON.parse(key) as TrackingSubscription;
    const join = () =>
      socket.emit(
        TRACKING_SOCKET_EVENTS.subscribe,
        target,
        (ack?: { ok: boolean; error?: string }) => {
          // A refused subscribe means no live events will ever arrive for this target.
          if (!ack?.ok)
            console.warn(
              'Tracking subscribe refused',
              target,
              ack?.error ?? 'no ack'
            );
        }
      );
    if (socket.connected) join();
    socket.on('connect', join);
    return () => {
      socket.off('connect', join);
      if (socket.connected)
        socket.emit(TRACKING_SOCKET_EVENTS.unsubscribe, target);
    };
  }, [socket, key]);
}
