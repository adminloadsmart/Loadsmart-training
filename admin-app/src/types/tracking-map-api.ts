/** Mirrors the shipper frontend's tracking-microservice types (types/tracking/tracking-api.ts) —
 *  this admin app reads the same /trips endpoints, so the shapes must match exactly. */

export type TrackingPointSource = 'driver_app' | 'roadcast' | 'sim';

export interface TrackingPoint {
  t?: string;
  lat: number;
  lng: number;
  speedKmh?: number | null;
  heading?: number | null;
  source?: TrackingPointSource | string;
  motion?: string | null;
}

export type TrackingPosition = TrackingPoint & {
  recordedAt?: string;
  ageSeconds?: number;
  stale?: boolean;
  address?: string | null;
};

export interface TrackingPlace {
  id: string;
  name: string;
  city: string | null;
  address: string | null;
  lat: number | null;
  lng: number | null;
}

export interface TrackingTrip {
  tripId: string;
  trackingStartedAt?: string | null;
  position: TrackingPosition | null;
  origin: TrackingPlace | null;
  destination: TrackingPlace | null;
}

export type TrackingResolution = 'low' | 'medium' | 'full';
export type TrackingTrackFormat = 'polyline' | 'points';

export interface TrackingTrackParams {
  tripId: string;
  resolution: TrackingResolution;
  /** "points" is only valid with resolution "full". */
  format: TrackingTrackFormat;
  source?: TrackingPointSource;
}

/** Google encoded polyline (precision 5), server-simplified. */
export interface TrackingPolyline {
  encoding: string;
  polyline: string;
  pointCount?: number;
  lastAt?: string | null;
}

export interface TrackingPoints {
  points: TrackingPoint[];
}

export type TrackingTrack = TrackingPolyline | TrackingPoints;

/** One FASTag toll plaza the trip's truck crossed (ULIP), from GET /trips/:id/fastag. */
export interface TrackingFastagCrossing {
  seqNo: string;
  vehicleNumber: string;
  crossedAt: string;
  /** lat / lng are null when ULIP sent no coordinates for the plaza. */
  tollPlaza: { name: string; lat: number | null; lng: number | null };
  laneDirection: string | null;
  vehicleType: string | null;
}

/** Toll crossings of a trip, oldest first; `truncated` when over the service's cap. */
export interface TrackingTripFastag {
  tripId: string;
  count: number;
  truncated: boolean;
  crossings: TrackingFastagCrossing[];
}

/** Trip / vehicle rule episode (halt, over-speeding, deviation, night driving, FASTag toll),
 *  from GET /trips/:id/events. */
export interface TrackingEvent {
  episodeId: string;
  ruleId: string;
  /** The rule id, or "no_data" for a gap in the data. */
  kind: string;
  source?: string;
  status?: string;
  vehicleId?: string | null;
  tripId?: string | null;
  startedAt: string;
  endedAt: string | null;
  durationS: number;
  anchor: { lat: number; lng: number } | null;
  /** Reverse-geocoded place of the anchor (null when unavailable). */
  address?: string | null;
  metrics?: Record<string, unknown>;
  tags?: string[];
}
