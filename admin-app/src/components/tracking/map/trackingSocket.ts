import { io, type Socket } from 'socket.io-client';

/** Ported from the shipper frontend's lib/tracking-socket.ts + redux/api/tracking-endpoints.ts —
 *  this app connects to the same loadsmart-tracking realtime server. */

export const TRACKING_SOCKET_NAMESPACE = '/live';

export const TRACKING_SOCKET_EVENTS = {
  position: 'position',
  authExpired: 'auth:expired',
  subscribe: 'subscribe',
  unsubscribe: 'unsubscribe',
} as const;

export type TrackingSocketStatus =
  'disabled' | 'connecting' | 'connected' | 'reconnecting' | 'disconnected';

export type TrackingSubscription = { type: 'trip'; id: string };

export interface TrackingPositionEvent {
  vehicleId: string;
  tripId: string | null;
  position: { lat: number; lng: number; recordedAt?: string; t?: string };
}

export const TRACKING_SOCKET_URL = (
  process.env.NEXT_PUBLIC_TRACKING_SOCKET_URL ?? ''
)
  .trim()
  .replace(/\/$/, '');

// A server middleware rejection (`next(new Error("unauthorized"))`) arrives as connect_error.message.
const AUTH_ERROR = /unauthori[sz]ed|jwt|token|auth/i;

export const isTrackingSocketAuthError = (error: Error) =>
  AUTH_ERROR.test(error.message);

/** Created idle; the provider connects it. The token is read on every (re)connect. */
export function createTrackingSocket(
  getAccessToken: () => string | null
): Socket {
  return io(`${TRACKING_SOCKET_URL}${TRACKING_SOCKET_NAMESPACE}`, {
    autoConnect: false,
    // The tracking server only accepts the WebSocket transport (polling → "Transport unknown").
    transports: ['websocket'],
    auth: (cb) => cb({ token: getAccessToken() }),
  });
}
