'use client';

import {
  createContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { Socket } from 'socket.io-client';

import { getBackendApiUrl } from '@/lib/api/apiBaseUrl';
import {
  clearRefreshTokenCookie,
  getRefreshTokenCookie,
  setRefreshTokenCookie,
} from '@/lib/api/refreshTokenCookie';
import { stripRefreshToken } from '@/lib/auth/session';
import { clearSession, updateSession } from '@/store/slices/authSlice';
import { useAppDispatch, useAppSelector, useAppStore } from '@/store/hooks';
import type { BackendRefreshSessionResponse } from '@/types/auth';
import {
  createTrackingSocket,
  isTrackingSocketAuthError,
  TRACKING_SOCKET_EVENTS,
  TRACKING_SOCKET_URL,
  type TrackingSocketStatus,
} from './trackingSocket';

/** Ported from the shipper frontend's features/tracking/components/TrackingSocketProvider.tsx,
 *  with its token refresh swapped for this app's own refresh-cookie flow (baseApi.ts's). */

interface TrackingSocketContextValue {
  socket: Socket | null;
  status: TrackingSocketStatus;
}

export const TrackingSocketContext = createContext<TrackingSocketContextValue>({
  socket: null,
  status: 'disabled',
});

/** Refreshes the session the same way baseApi's 401 handling does, for a socket that was
 *  rejected on an expired token. Returns the new access token, or null when refresh failed. */
async function refreshAccessToken(
  store: ReturnType<typeof useAppStore>,
  dispatch: ReturnType<typeof useAppDispatch>
): Promise<string | null> {
  const refreshToken = getRefreshTokenCookie();
  if (!refreshToken) return null;
  try {
    const staleToken = store.getState().auth.accessToken;
    const response = await fetch(getBackendApiUrl('auth/refresh'), {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...(staleToken ? { Authorization: `Bearer ${staleToken}` } : {}),
      },
      body: JSON.stringify({ refreshToken, portal: 'platform' }),
    });
    if (!response.ok) throw new Error('refresh failed');
    const body = (await response.json()) as BackendRefreshSessionResponse;
    setRefreshTokenCookie(body.data.refreshToken);
    const session = stripRefreshToken(body.data);
    dispatch(updateSession(session));
    return session.accessToken;
  } catch {
    clearRefreshTokenCookie();
    dispatch(clearSession());
    return null;
  }
}

/** One loadsmart-tracking realtime connection for the tracking map, opened only while a page
 *  mounts this provider (unlike the shipper app's app-wide one — this admin app only needs live
 *  updates on the map page itself). */
export function TrackingSocketProvider({ children }: { children: ReactNode }) {
  const store = useAppStore();
  const dispatch = useAppDispatch();
  const authenticated = useAppSelector((state) => state.auth.isAuthenticated);

  const socket = useMemo(
    () =>
      TRACKING_SOCKET_URL && authenticated
        ? createTrackingSocket(() => store.getState().auth.accessToken)
        : null,
    [authenticated, store]
  );
  const [state, setState] = useState<{
    socket: Socket | null;
    status: TrackingSocketStatus;
  }>({
    socket: null,
    status: 'connecting',
  });

  useEffect(() => {
    if (!socket) return;
    const set = (status: TrackingSocketStatus) => setState({ socket, status });
    // One token refresh per rejection streak, so a token the service keeps refusing can't loop.
    let refreshedAfterReject = false;

    const onConnect = () => {
      refreshedAfterReject = false;
      set('connected');
    };
    const onDisconnect = (reason: Socket.DisconnectReason) => {
      if (reason === 'io client disconnect') return set('disconnected');
      set('reconnecting');
      // The server dropped us (e.g. token expired); socket.io won't retry this one on its own.
      if (reason === 'io server disconnect') socket.connect();
    };
    const onConnectError = async (error: Error) => {
      // Network / transport failures: socket.io keeps retrying with backoff.
      if (socket.active) return set('reconnecting');
      if (refreshedAfterReject || !isTrackingSocketAuthError(error))
        return set('disconnected');

      refreshedAfterReject = true;
      set('reconnecting');
      const token = await refreshAccessToken(store, dispatch);
      if (token) socket.connect();
      else set('disconnected');
    };

    // The token expired server-side: refresh it, then reconnect with the new one.
    const onAuthExpired = async () => {
      set('reconnecting');
      const token = await refreshAccessToken(store, dispatch);
      if (token) socket.connect();
      else set('disconnected');
    };

    socket.on('connect', onConnect);
    socket.on(TRACKING_SOCKET_EVENTS.authExpired, onAuthExpired);
    socket.on('disconnect', onDisconnect);
    socket.on('connect_error', onConnectError);
    socket.connect();

    return () => {
      socket.off('connect', onConnect);
      socket.off(TRACKING_SOCKET_EVENTS.authExpired, onAuthExpired);
      socket.off('disconnect', onDisconnect);
      socket.off('connect_error', onConnectError);
      socket.disconnect();
    };
  }, [socket, store, dispatch]);

  const status: TrackingSocketStatus = !TRACKING_SOCKET_URL
    ? 'disabled'
    : !socket
      ? 'disconnected'
      : state.socket === socket
        ? state.status
        : 'connecting';

  const value = useMemo(() => ({ socket, status }), [socket, status]);

  return (
    <TrackingSocketContext.Provider value={value}>
      {children}
    </TrackingSocketContext.Provider>
  );
}
