/** Pure rules shared by Tracking UI and tests. Backend remains authoritative. */
export const roundInr = (value: number) => Math.round(value);

export function computeAdvance(
  carrierFreight: number,
  advancePercent: number,
  approvedLoadingCharges: number,
  tdsPercent: number
) {
  const base = roundInr((carrierFreight * advancePercent) / 100);
  const gross = base + approvedLoadingCharges;
  const tds = roundInr((gross * tdsPercent) / 100);
  return { base, gross, tds, net: gross - tds };
}

export function canRaiseAdvance(checks: ReadonlyArray<{ done: boolean }>) {
  return checks.length > 0 && checks.every((check) => check.done);
}

export function isPodComplete(front: string | null, back: string | null) {
  return Boolean(front && back);
}

/** Haversine distance in kilometres, for the 3 km trip-start boundary. */
export function distanceKm(
  from: { latitude: number; longitude: number },
  to: { latitude: number; longitude: number }
) {
  const earthRadiusKm = 6371;
  const radians = (degrees: number) => (degrees * Math.PI) / 180;
  const dLat = radians(to.latitude - from.latitude);
  const dLon = radians(to.longitude - from.longitude);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(radians(from.latitude)) *
      Math.cos(radians(to.latitude)) *
      Math.sin(dLon / 2) ** 2;
  return earthRadiusKm * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
