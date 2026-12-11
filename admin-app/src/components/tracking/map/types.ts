import type { MarkerKind } from './leafletIcons';

/** A map point as a real [lat, lng] pair (ported from the shipper frontend's `MapPoint`, trimmed
 *  to the real-coordinate case — this app has no percent-box mock geometry to support). */
export interface MapPoint {
  lat: number;
  lng: number;
}

export interface MapMarkerTooltip {
  title: string;
  lines: string[];
  tone: 'danger' | 'warning' | 'info';
}

export interface MapMarker {
  id: string;
  kind: MarkerKind;
  position: MapPoint;
  tooltip?: MapMarkerTooltip;
}

export interface MapPopup {
  position: MapPoint;
  title: string;
  lines: string[];
  tone: 'danger' | 'warning' | 'info';
}

/** One row of the "Show on map" layer panel. */
export interface MapLayerToggle {
  id: 'fastag' | 'halts' | 'sim';
  label: string;
  count?: number;
  defaultOn: boolean;
}
