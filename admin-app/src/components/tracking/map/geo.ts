import type { MapPoint } from './types';

/** Ported from the shipper frontend's features/tracking/geo.ts (real-coordinate subset only —
 *  this app has no percent-box mock geometry to map onto a fallback India box). */
export type LatLng = [number, number];

export const toLatLng = (p: MapPoint): LatLng => [p.lat, p.lng];

/** Great-circle distance in km. */
export function distanceKm([lat1, lng1]: LatLng, [lat2, lng2]: LatLng) {
  const rad = Math.PI / 180;
  const a =
    Math.sin(((lat2 - lat1) * rad) / 2) ** 2 +
    Math.cos(lat1 * rad) *
      Math.cos(lat2 * rad) *
      Math.sin(((lng2 - lng1) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(a));
}

/**
 * The newest unbroken stretch of a trail. Two consecutive fixes further apart than `maxJumpKm`
 * are not one drive (a stray or test fix far away), so everything before the jump is dropped
 * instead of drawing a straight line across the country.
 */
export function lastContinuousRun(trail: LatLng[], maxJumpKm = 800): LatLng[] {
  for (let i = trail.length - 1; i > 0; i--) {
    if (distanceKm(trail[i - 1], trail[i]) > maxJumpKm) return trail.slice(i);
  }
  return trail;
}

/** Point `radiusM` metres east of `center` (used for the geofence resize handle). */
export function edgePoint(center: LatLng, radiusM: number): LatLng {
  const dLng = radiusM / (111320 * Math.cos((center[0] * Math.PI) / 180));
  return [center[0], center[1] + dLng];
}

export function formatRadius(m: number) {
  return m >= 1000
    ? `${(m / 1000).toFixed(m % 1000 === 0 ? 0 : 1)} km`
    : `${Math.round(m)} m`;
}

/** Compass bearing from `a` to `b`, in degrees clockwise from north (0–360). */
export function bearingDeg([lat1, lng1]: LatLng, [lat2, lng2]: LatLng): number {
  const r = Math.PI / 180;
  const y = Math.sin((lng2 - lng1) * r) * Math.cos(lat2 * r);
  const x =
    Math.cos(lat1 * r) * Math.sin(lat2 * r) -
    Math.sin(lat1 * r) * Math.cos(lat2 * r) * Math.cos((lng2 - lng1) * r);
  return (Math.atan2(y, x) / r + 360) % 360;
}

/**
 * Which way the trail's last stretch points: from the latest fix back to the first one at least
 * `minKm` away (GPS jitter on a parked truck would spin it otherwise). Null when it hasn't moved.
 */
export function trailHeading(
  trail: LatLng[] | undefined,
  minKm = 0.03
): number | null {
  if (!trail || trail.length < 2) return null;
  const last = trail[trail.length - 1];
  for (let i = trail.length - 2; i >= 0; i--) {
    if (distanceKm(trail[i], last) >= minKm) return bearingDeg(trail[i], last);
  }
  return null;
}
