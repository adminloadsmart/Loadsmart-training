'use client';

import { trackingApi } from '@/store/api/trackingApi';
import { useAppDispatch } from '@/store/hooks';
import { pushLivePoint, tripPathKey } from './livePath';
import {
  useTrackingSocketEvent,
  useTrackingSubscription,
} from './useTrackingSocket';
import {
  TRACKING_SOCKET_EVENTS,
  type TrackingPositionEvent,
} from './trackingSocket';

/**
 * Subscribes to a trip's live position and folds `position` events straight into the
 * `getTrackingTrip` RTK Query cache the map already reads, so useTrackingMapData needs no change
 * to pick up live fixes — same approach as the shipper frontend's hooks/use-tracking-live.ts
 * (trimmed to one trip; this admin app has no live-vehicles/alerts caches to patch too).
 */
export function useTrackingLive(tripId: string | undefined) {
  const dispatch = useAppDispatch();
  useTrackingSubscription(tripId ? { type: 'trip', id: tripId } : null);

  useTrackingSocketEvent<TrackingPositionEvent>(
    TRACKING_SOCKET_EVENTS.position,
    (event) => {
      if (!tripId || event.tripId !== tripId) return;
      const { position } = event;

      const fixAt = Date.parse(position.recordedAt ?? position.t ?? '');
      if (!Number.isNaN(fixAt)) {
        pushLivePoint(tripPathKey(tripId), {
          t: fixAt,
          position: [position.lat, position.lng],
        });
      }

      dispatch(
        trackingApi.util.updateQueryData('getTrackingTrip', tripId, (draft) => {
          draft.position = {
            lat: position.lat,
            lng: position.lng,
            recordedAt: position.recordedAt,
          };
        })
      );
    }
  );
}
