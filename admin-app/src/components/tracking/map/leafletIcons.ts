import * as L from 'leaflet';

import { leafletClassNames as lc } from './mapStyles';

// Leaflet div-icons for the tracking map, built as HTML strings because Leaflet renders them
// outside React. Ported from the shipper frontend's features/tracking/components/leafletIcons.ts.

export type MarkerKind =
  | 'origin'
  | 'pickup'
  | 'drop'
  | 'checkpoint'
  | 'sim'
  | 'toll'
  | 'halt'
  | 'longHalt'
  | 'overspeed'
  | 'deviation'
  | 'night'
  | 'alert';

export const pin = (c: string, w = 14, h = 18) =>
  `<svg viewBox="0 0 24 30" width="${w}" height="${h}" style="filter:drop-shadow(0 1px 1px rgba(0,0,0,.3))"><path d="M12 1C6.5 1 2.5 5 2.5 10.2 2.5 17 12 29 12 29s9.5-12 9.5-18.8C21.5 5 17.5 1 12 1Z" fill="${c}"/><circle cx="12" cy="10.5" r="3.6" fill="#fff"/></svg>`;

export const icon = (
  html: string,
  size: [number, number],
  anchor: [number, number]
) =>
  new L.DivIcon({
    className: lc.divIcon,
    html,
    iconSize: size,
    iconAnchor: anchor,
  });

const dot = (bg: string, px: number, ring: string) =>
  `<span style="display:block;width:${px}px;height:${px}px;border-radius:9999px;background:${bg};box-shadow:${ring}"></span>`;

/** Round coloured badge with a one-character glyph, for the alert types that are not halts. */
const badge = (bg: string, glyph: string) =>
  icon(
    `<span style="display:flex;width:18px;height:18px;border-radius:9999px;background:${bg};color:#fff;font:700 11px/1 sans-serif;align-items:center;justify-content:center;box-shadow:0 0 0 2px #fff,0 1px 3px rgba(0,0,0,.3)">${glyph}</span>`,
    [18, 18],
    [9, 9]
  );

/** Larger labelled pin for pickup / drop. */
const bigPin = (c: string, glyph: string) =>
  icon(
    `<div style="position:relative;width:28px;height:36px"><svg viewBox="0 0 24 30" width="28" height="36" style="filter:drop-shadow(0 2px 2px rgba(0,0,0,.35))"><path d="M12 1C6.5 1 2.5 5 2.5 10.2 2.5 17 12 29 12 29s9.5-12 9.5-18.8C21.5 5 17.5 1 12 1Z" fill="${c}"/><circle cx="12" cy="10.5" r="6.2" fill="#fff"/></svg><svg viewBox="0 0 16 16" width="12" height="12" style="position:absolute;top:4px;left:8px" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${glyph}</svg></div>`,
    [28, 36],
    [14, 36]
  );

export const MARKER_ICONS: Record<MarkerKind, () => L.DivIcon> = {
  // Where the truck's recorded path begins: a green pin with a play glyph.
  origin: () =>
    bigPin(
      '#16a34a',
      '<path d="M5.5 3.5v9l7-4.5Z" fill="#16a34a" stroke="none"/>'
    ),
  pickup: () =>
    icon(
      `<div style="width:38px;height:38px;border-radius:6px;background:#fff;box-shadow:0 1px 5px rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center"><svg viewBox="0 0 24 24" width="26" height="26"><path d="M12 3 2.5 11.5h2.8V20h13.4v-8.5h2.8Z" fill="#ef4444"/><path d="M12 3 2.5 11.5h19Z" fill="#1e3a8a" opacity=".85"/><rect x="10" y="13.5" width="4" height="6.5" fill="#fff"/></svg></div>`,
      [38, 38],
      [19, 19]
    ),
  drop: () =>
    icon(
      `<svg viewBox="0 0 24 24" width="34" height="34" style="filter:drop-shadow(0 1px 2px rgba(0,0,0,.35))"><path d="M5 22V3" stroke="#0f766e" stroke-width="2" stroke-linecap="round"/><path d="M5 3.5h15l-3.5 4.5 3.5 4.5H5Z" fill="#14b8a6" stroke="#0f766e" stroke-width="1" stroke-linejoin="round"/></svg>`,
      [34, 34],
      [5, 20]
    ),
  checkpoint: () =>
    icon(
      `<span style="display:block;width:8px;height:8px;border-radius:9999px;background:#fff;border:1px solid #94a3b8"></span>`,
      [8, 8],
      [4, 4]
    ),
  // A location from the SIM (mobile tower): a cyan dot with a white ring, centred in a wider
  // transparent hit area so its hover card is easy to open.
  sim: () =>
    icon(
      `<span style="display:flex;width:22px;height:22px;align-items:center;justify-content:center;cursor:pointer">${dot('#0891b2', 10, '0 0 0 2px #fff,0 1px 3px rgba(0,0,0,.35)')}</span>`,
      [22, 22],
      [11, 11]
    ),
  // FASTag toll crossed: a green ring on the route.
  toll: () =>
    icon(
      `<span style="display:block;width:14px;height:14px;border-radius:9999px;background:#fff;border:3px solid #22c55e;box-shadow:0 1px 3px rgba(0,0,0,.35)"></span>`,
      [14, 14],
      [7, 7]
    ),
  halt: () => icon(pin('#f59e0b'), [14, 18], [7, 18]),
  longHalt: () => icon(pin('#ef4444'), [14, 18], [7, 18]),
  overspeed: () => badge('#ea580c', '!'),
  deviation: () => badge('#7c3aed', '↗'),
  night: () => badge('#4f46e5', '☾'),
  alert: () => badge('#f59e0b', '!'),
};

/** Class of the element the truck icon rotates, so the heading can change without a new icon. */
export const TRUCK_ROTOR_CLASS = 'ls-truck-rotor';

/**
 * The live truck, seen from above with the cab at the front (north at 0°), turned to `bearing`.
 * A white outline and shadow keep it readable over the blue route.
 */
export const vehicleIcon = (bearing = 0) =>
  icon(
    `<div class="${TRUCK_ROTOR_CLASS}" style="width:44px;height:44px;display:flex;align-items:center;justify-content:center;transform:rotate(${bearing}deg);transition:transform .6s linear"><svg viewBox="0 0 24 44" width="22" height="40" style="filter:drop-shadow(0 1px 2px rgba(0,0,0,.45))"><rect x="3" y="14" width="18" height="28" rx="2" fill="#2453d9" stroke="#fff" stroke-width="1.6"/><path d="M7 19v18M12 19v18M17 19v18" stroke="#fff" stroke-opacity=".35" stroke-width="1"/><rect x="4.5" y="2" width="15" height="11" rx="3.5" fill="#1e3a8a" stroke="#fff" stroke-width="1.6"/><rect x="7" y="3.6" width="10" height="3.4" rx="1.2" fill="#bfdbfe"/><rect x="2.4" y="7.5" width="2" height="2.6" rx=".8" fill="#1e3a8a"/><rect x="19.6" y="7.5" width="2" height="2.6" rx=".8" fill="#1e3a8a"/></svg></div>`,
    [44, 44],
    [22, 22]
  );

/** Small white chevron on the grey travelled path, pointing the way the truck drove. */
export const directionArrowIcon = (bearing: number) =>
  icon(
    `<svg viewBox="0 0 12 12" width="12" height="12" style="transform:rotate(${bearing}deg);filter:drop-shadow(0 0 1px rgba(15,23,42,.9))"><path d="M2.5 8.5 6 3.5l3.5 5" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    [12, 12],
    [6, 6]
  );
