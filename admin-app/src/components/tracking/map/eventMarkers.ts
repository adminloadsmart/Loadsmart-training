import { formatDateTime } from '@/lib/loadsmart-ops/format';
import type {
  TrackingEvent,
  TrackingFastagCrossing,
} from '@/types/tracking-map-api';
import type { MapLegendItem } from './TrackingMap';
import type { MarkerKind } from './leafletIcons';
import type { MapLayerToggle, MapMarker, MapPoint } from './types';

/** Ported from the shipper frontend's features/tracking/apiMapping.ts (episodeToMarker,
 *  tollCrossingMarkers, fastagOnlyCrossings, legendFor — trimmed to the alert severity this app
 *  can know from the event alone, since it doesn't also fetch the separate alerts endpoint). */

const DASH = '-';

// Google plus code ("XR3H+5WQ") and Google's placeholder for a nameless road, both useless in an
// address line.
const PLUS_CODE_RE =
  /(^|[\s,])[23456789CFGHJMPQRVWX]{2,8}\+[23456789CFGHJMPQRVWX]{0,3}(?=[\s,]|$)\s*,?/gi;
const UNNAMED_ROAD_RE = /(^|,)\s*unnamed road\s*(?=,|$),?/gi;

function cleanAddress(address: string | null | undefined) {
  if (!address) return address;
  return address
    .replace(PLUS_CODE_RE, '$1')
    .replace(UNNAMED_ROAD_RE, '$1')
    .replace(/^[\s,]+/, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function fmtDuration(seconds: number) {
  const min = Math.round(seconds / 60);
  return min >= 60
    ? `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, '0')} m`
    : `${min} min`;
}

const LONG_HALT_S = 3 * 3600;

/**
 * One marker for a rule episode (halt, over-speeding, deviation, night driving, FASTag toll).
 * Data gaps ("no data") and episodes without a place have nothing to pin.
 */
export function episodeToMarker(event: TrackingEvent): MapMarker | null {
  if (event.kind === 'no_data' || !event.anchor) return null;
  const family = event.ruleId.split('-')[0];
  const metrics = event.metrics ?? {};
  const num = (key: string) =>
    typeof metrics[key] === 'number' ? (metrics[key] as number) : null;
  const where = `${event.anchor.lat.toFixed(4)}, ${event.anchor.lng.toFixed(4)}`;
  const when = `${formatDateTime(event.startedAt)} → ${event.endedAt ? formatDateTime(event.endedAt) : 'ongoing'}`;
  const address =
    typeof metrics.address === 'string' ? cleanAddress(metrics.address) : null;
  const duration = fmtDuration(event.durationS);
  const position: MapPoint = { lat: event.anchor.lat, lng: event.anchor.lng };

  const tags = event.tags ?? [];
  const isToll =
    family === 'TOLL' ||
    family === 'FASTAG' ||
    event.source === 'fastag' ||
    tags.includes('toll') ||
    tags.includes('fastag');

  if (isToll) {
    const plaza = typeof metrics.plaza === 'string' ? metrics.plaza : null;
    return {
      id: event.episodeId,
      kind: 'toll',
      position,
      tooltip: {
        title: plaza ?? address ?? 'Toll plaza',
        lines: [
          `Address: ${address ?? plaza ?? where}`,
          `Time: ${formatDateTime(event.startedAt)}`,
          'Type: FASTag',
        ],
        tone: 'info',
      },
    };
  }

  if (family === 'HALT') {
    const long = event.durationS >= LONG_HALT_S;
    return {
      id: event.episodeId,
      kind: long ? 'longHalt' : 'halt',
      position,
      tooltip: {
        title: `Halt · ${duration}${event.endedAt ? '' : ' so far'}`,
        lines: [
          `Start Time: ${formatDateTime(event.startedAt)}`,
          `End Time: ${event.endedAt ? formatDateTime(event.endedAt) : 'Ongoing'}`,
          `Duration: ${duration}`,
          `Address: ${address ?? DASH}`,
          `Loc: ${where}`,
        ],
        tone: long ? 'danger' : 'warning',
      },
    };
  }

  if (family === 'OVER') {
    const max = num('maxSpeedKmh');
    const limit = num('limitKmh');
    const lines = [where, when];
    if (limit) lines.unshift(`Limit ${limit} km/h`);
    return {
      id: event.episodeId,
      kind: 'overspeed',
      position,
      tooltip: {
        title: `Over-speeding${max ? ` · ${Math.round(max)} km/h` : ''}`,
        lines,
        tone: 'danger',
      },
    };
  }

  if (family === 'DEV') {
    const off = num('offRouteKm');
    const lines = [where, when];
    if (off) lines.unshift(`${off} km off the planned route`);
    return {
      id: event.episodeId,
      kind: 'deviation',
      position,
      tooltip: { title: 'Route deviation', lines, tone: 'warning' },
    };
  }

  if (family === 'NIGHT') {
    return {
      id: event.episodeId,
      kind: 'night',
      position,
      tooltip: { title: 'Night driving', lines: [where, when], tone: 'info' },
    };
  }

  return {
    id: event.episodeId,
    kind: 'alert',
    position,
    tooltip: { title: event.ruleId, lines: [where, when], tone: 'warning' },
  };
}

/** A toll marker per FASTag crossing that has plaza coordinates. */
export function tollCrossingMarkers(
  crossings: TrackingFastagCrossing[] = []
): MapMarker[] {
  return crossings.flatMap((crossing, index) => {
    const { name, lat, lng } = crossing.tollPlaza;
    if (lat == null || lng == null) return [];
    const lines = [`Crossed: ${formatDateTime(crossing.crossedAt)}`];
    if (crossing.laneDirection)
      lines.push(`Direction: ${crossing.laneDirection}`);
    lines.push(`Toll ${index + 1} of ${crossings.length} · FASTag`);
    return [
      {
        id: `toll-${crossing.seqNo}`,
        kind: 'toll' as const,
        position: { lat, lng },
        tooltip: { title: name || 'Toll plaza', lines, tone: 'info' as const },
      },
    ];
  });
}

/**
 * A trip tracked only by FASTag — no GPS, driver-app or SIM fix and no live position — is located
 * by its toll crossings: the crossings with plaza coordinates, oldest first. Empty when any other
 * source has reported (that source draws the path and places the truck).
 */
export function fastagOnlyCrossings(
  crossings: TrackingFastagCrossing[] = [],
  hasOtherFixes: boolean
): TrackingFastagCrossing[] {
  if (hasOtherFixes) return [];
  return crossings
    .filter((c) => c.tollPlaza.lat != null && c.tollPlaza.lng != null)
    .sort((a, b) => Date.parse(a.crossedAt) - Date.parse(b.crossedAt));
}

const LEGEND_BY_KIND: Partial<Record<MarkerKind, MapLegendItem>> = {
  origin: { label: 'Truck start point', swatch: 'start' },
  toll: { label: 'Toll crossed (FASTag)', swatch: 'tollRing' },
  sim: { label: 'SIM location', swatch: 'sim' },
  halt: { label: 'Halt', swatch: 'amber' },
  longHalt: { label: 'Halt over 3 h', swatch: 'red' },
  overspeed: { label: 'Over-speeding', swatch: 'orange' },
  deviation: { label: 'Route deviation', swatch: 'purple' },
  night: { label: 'Night driving', swatch: 'indigo' },
  alert: { label: 'Alert', swatch: 'amber' },
};

/** Legend for the travelled path (when there is one), then the marker types actually on the map. */
export function legendFor(
  markers: MapMarker[],
  hasRoute: boolean
): MapLegendItem[] {
  const seen = new Set(markers.map((m) => m.kind));
  const items = (Object.keys(LEGEND_BY_KIND) as MarkerKind[])
    .filter((kind) => seen.has(kind))
    .map((kind) => LEGEND_BY_KIND[kind]!);
  return [
    ...(hasRoute
      ? [{ label: 'Travelled path', swatch: 'travelled' as const }]
      : []),
    ...items,
  ];
}

/**
 * The trip map's "Show on map" layer rows — FASTag tolls and halts are always listed (even with a
 * 0 count), SIM location only once the trip actually has any SIM fixes to show.
 */
export function mapLayersFor(markers: MapMarker[]): MapLayerToggle[] {
  const count = (...kinds: MarkerKind[]) =>
    markers.filter((m) => kinds.includes(m.kind)).length;
  const simCount = count('sim');
  return [
    {
      id: 'fastag',
      label: 'FASTag tolls',
      count: count('toll'),
      defaultOn: true,
    },
    {
      id: 'halts',
      label: 'Halts',
      count: count('halt', 'longHalt'),
      defaultOn: true,
    },
    ...(simCount > 0
      ? [
          {
            id: 'sim' as const,
            label: 'SIM location',
            count: simCount,
            defaultOn: true,
          },
        ]
      : []),
  ];
}

/** Flips one "Show on map" layer row. */
export function toggleMapLayer(
  state: Record<string, boolean>,
  id: string
): Record<string, boolean> {
  return { ...state, [id]: !(state[id] ?? true) };
}

/** Markers left after the "Show on map" layer rows switched off are filtered out. */
export function filterByLayers(
  markers: MapMarker[],
  layers: Record<string, boolean>
): MapMarker[] {
  return markers.filter(
    (m) =>
      (m.kind !== 'toll' || layers.fastag !== false) &&
      (m.kind !== 'sim' || layers.sim !== false) &&
      ((m.kind !== 'halt' && m.kind !== 'longHalt') || layers.halts !== false)
  );
}
