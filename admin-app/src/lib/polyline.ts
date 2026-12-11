/** Decodes a Google encoded polyline (precision 5 by default) into [lat, lng] pairs. Ported from
 *  the shipper frontend's lib/polyline.ts — the tracking API returns the same encoding. */
export function decodePolyline(
  encoded: string | null | undefined,
  precision = 5
): [number, number][] {
  if (!encoded) return [];
  const factor = 10 ** precision;
  const out: [number, number][] = [];
  let index = 0;
  let lat = 0;
  let lng = 0;

  const readValue = () => {
    let result = 0;
    let shift = 0;
    let byte: number;
    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20 && index < encoded.length);
    return result & 1 ? ~(result >> 1) : result >> 1;
  };

  while (index < encoded.length) {
    lat += readValue();
    lng += readValue();
    out.push([lat / factor, lng / factor]);
  }
  return out;
}
