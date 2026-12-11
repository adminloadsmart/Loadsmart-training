import { useMemo } from 'react';

import {
  useGetTrackingTripEventsQuery,
  useGetTrackingTripFastagQuery,
  useGetTrackingTripQuery,
  useGetTrackingTripTrackQuery,
} from '@/store/api/trackingApi';
import { decodePolyline } from '@/lib/polyline';
import { formatDateTime } from '@/lib/loadsmart-ops/format';
import {
  episodeToMarker,
  fastagOnlyCrossings,
  tollCrossingMarkers,
} from './eventMarkers';
import { lastContinuousRun, type LatLng } from './geo';
import { tripPathKey, useLivePath } from './livePath';
import type { MapMarker, MapPoint } from './types';
import { useTrackingLive } from './useTrackingLive';
import type { TrackingPlace, TrackingPoint } from '@/types/tracking-map-api';

// The trip's stored track is only refetched this often; the /live socket (useTrackingLive) fills
// in fixes between polls when it's connected (NEXT_PUBLIC_TRACKING_SOCKET_URL set), same cadence
// the shipper frontend's live tab polls at.
const REFRESH_MS = 60_000;

const toMapPoint = ([lat, lng]: LatLng): MapPoint => ({ lat, lng });

/** Origin / destination pin, same as the shipper app shows before a trip has any live position
 *  (its name, not a tooltip card, so LeafletMap draws it as the always-visible place label). */
const placeMarker = (
  place: TrackingPlace | null | undefined,
  id: 'origin' | 'destination',
  kind: 'pickup' | 'drop'
): MapMarker | null =>
  place?.lat != null && place?.lng != null
    ? {
        id,
        kind,
        position: { lat: place.lat, lng: place.lng },
        tooltip: { title: place.name, lines: [], tone: 'info' },
      }
    : null;

/** A dot per location fix from SIM (mobile-tower) tracking — these come every few minutes and are
 *  approximate, so each one is shown on its own rather than only as part of the line, same as the
 *  shipper app's simPingMarkers(). */
const simPingMarkers = (points: TrackingPoint[]): MapMarker[] =>
  points.map((p, index) => ({
    id: `sim-${p.t ?? index}`,
    kind: 'sim' as const,
    position: { lat: p.lat, lng: p.lng },
    tooltip: {
      title: 'SIM location',
      lines: [p.t ? formatDateTime(p.t) : '—'],
      tone: 'info' as const,
    },
  }));

export function useTrackingMapData(tripId: string | undefined) {
  const skip = !tripId;

  const trip = useGetTrackingTripQuery(tripId ?? '', {
    skip,
    pollingInterval: REFRESH_MS,
  });
  const track = useGetTrackingTripTrackQuery(
    { tripId: tripId ?? '', resolution: 'medium', format: 'polyline' },
    { skip, pollingInterval: REFRESH_MS }
  );
  // SIM (mobile-tower) fixes on their own, to mark each one on the map. They are sparse.
  const sim = useGetTrackingTripTrackQuery(
    {
      tripId: tripId ?? '',
      resolution: 'full',
      format: 'points',
      source: 'sim',
    },
    { skip, pollingInterval: REFRESH_MS }
  );
  // Halt / over-speeding / deviation / night-driving / FASTag-toll rule episodes, and the trip's
  // raw toll crossings (ULIP) — both only available once the trip has run long enough to have any.
  const events = useGetTrackingTripEventsQuery(tripId ?? '', {
    skip,
    pollingInterval: REFRESH_MS,
  });
  const fastag = useGetTrackingTripFastagQuery(tripId ?? '', {
    skip,
    pollingInterval: REFRESH_MS,
  });
  // No-op (status "disabled") until NEXT_PUBLIC_TRACKING_SOCKET_URL is set — the 60 s poll above
  // is then the only source of new fixes, same as the shipper app when its own socket is unset.
  useTrackingLive(tripId);
  const livePoints = useLivePath(tripId ? tripPathKey(tripId) : undefined);

  // The travelled trail (stored track + any newer live fixes), the truck's starting point (its
  // first recorded fix), and — for a trip tracked only by FASTag, with no GPS/driver-app/SIM fix
  // and no live position — the joined toll crossings as a stand-in path. Ported from the shipper
  // frontend's buildGeometry().
  const route = useMemo(() => {
    const data = track.data;
    const encoded = data && 'polyline' in data ? data.polyline : undefined;
    const lastAt = data && 'lastAt' in data ? data.lastAt : undefined;
    const stored = decodePolyline(encoded);
    const after = lastAt ? Date.parse(lastAt) : 0;
    for (const live of livePoints)
      if (live.t > after) stored.push(live.position);

    const hasOtherFixes = stored.length > 0 || !!trip.data?.position;
    const tollPath = fastagOnlyCrossings(
      fastag.data?.crossings,
      hasOtherFixes
    ).map((c): LatLng => [
      c.tollPlaza.lat as number,
      c.tollPlaza.lng as number,
    ]);
    const trail = stored.length ? lastContinuousRun(stored) : tollPath;
    if (!trail.length)
      return {
        gpsRoute: undefined,
        truckStart: undefined,
        fastagPosition: undefined,
      };

    const [startLat, startLng] = trail[0];
    const [lastTollLat, lastTollLng] = tollPath.at(-1) ?? [];
    return {
      gpsRoute: trail.map(toMapPoint),
      truckStart: { lat: startLat, lng: startLng },
      // FASTag-only trips have no live position; the latest toll crossing stands in for one.
      fastagPosition:
        !stored.length && lastTollLat != null
          ? { lat: lastTollLat, lng: lastTollLng! }
          : undefined,
    };
  }, [track.data, livePoints, fastag.data, trip.data?.position]);

  const vehiclePosition = useMemo<MapPoint | undefined>(() => {
    const position = trip.data?.position;
    return position
      ? { lat: position.lat, lng: position.lng }
      : route.fastagPosition;
  }, [trip.data?.position, route.fastagPosition]);

  const markers = useMemo<MapMarker[]>(() => {
    const simData = sim.data;
    const simPoints = simData && 'points' in simData ? simData.points : [];
    const eventMarkers = (events.data ?? [])
      .map(episodeToMarker)
      .filter((marker): marker is MapMarker => marker !== null);
    return [
      placeMarker(trip.data?.origin, 'origin', 'pickup'),
      placeMarker(trip.data?.destination, 'destination', 'drop'),
      ...simPingMarkers(simPoints),
      ...eventMarkers,
      ...tollCrossingMarkers(fastag.data?.crossings),
      ...(route.truckStart
        ? [
            {
              id: 'truck-start',
              kind: 'origin' as const,
              position: route.truckStart,
              tooltip: {
                title: 'Truck started here',
                lines: [
                  `${route.truckStart.lat.toFixed(5)}, ${route.truckStart.lng.toFixed(5)}`,
                ],
                tone: 'info' as const,
              },
            },
          ]
        : []),
    ].filter((marker): marker is MapMarker => marker !== null);
  }, [trip.data, sim.data, events.data, fastag.data, route.truckStart]);

  return {
    vehiclePosition,
    gpsRoute: route.gpsRoute,
    markers,
    position: trip.data?.position ?? null,
    hasPosition: !!vehiclePosition,
    // The map is worth showing once there's anything to put on it — a live fix, or at least the
    // origin / destination pins — same as the shipper app's "whole route" view pre-trip.
    hasMapData: !!vehiclePosition || markers.length > 0,
    isLoading: trip.isLoading || track.isLoading,
    isError: trip.isError,
  };
}
