'use client';

import 'leaflet/dist/leaflet.css';
import * as L from 'leaflet';
import { useEffect, useRef } from 'react';

import { cn } from '@/lib/utils';
import { bearingDeg, distanceKm, trailHeading, type LatLng } from './geo';
import {
  directionArrowIcon,
  MARKER_ICONS,
  TRUCK_ROTOR_CLASS,
  vehicleIcon,
  type MarkerKind,
} from './leafletIcons';
import { USER_MOVE_EVENT } from './mapEvents';
import { leafletClassNames as lc } from './mapStyles';

// Ported from the shipper frontend's features/tracking/components/LeafletMap.tsx, trimmed of the
// geofence editor (this admin view has no geofence data source — it only ever shows a trip's
// recorded path and current position).

export type { MarkerKind };

// Fixes arrive every ~5 s; the truck glides between them so it reads as continuous movement.
const GLIDE_MS = 4500;
// Close enough that ~50 m per fix is visible.
const TRUCK_ZOOM = 14;
const ROUTE_WEIGHT = 4;
/** The travelled path: blue over a darker casing. */
const TRAVELLED_COLOR = '#4285f4';
const TRAVELLED_CASING = '#1a56b8';
// Markers the "whole route" view keeps in frame: the trip's ends and where the truck started.
const FIT_MARKER_KINDS = new Set<MarkerKind>(['pickup', 'drop', 'origin']);
// One direction arrow per this many screen pixels of route, re-spaced on zoom.
const ARROW_SPACING_PX = 110;
const MAX_ARROWS = 150;

/** Arrows evenly spaced (in screen pixels) along `route`, each turned to its stretch of road. */
function placeArrows(map: L.Map, route: LatLng[], layer: L.LayerGroup) {
  layer.clearLayers();
  if (route.length < 2) return;
  const pts = route.map((p) => map.latLngToLayerPoint(p));
  let carry = ARROW_SPACING_PX / 2; // first arrow half a gap in, not on the start pin
  let count = 0;
  for (let i = 1; i < pts.length && count < MAX_ARROWS; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    const len = a.distanceTo(b);
    if (len === 0) continue;
    const bearing = bearingDeg(route[i - 1], route[i]);
    while (carry <= len && count < MAX_ARROWS) {
      const k = carry / len;
      const at = map.layerPointToLatLng(
        new L.Point(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k)
      );
      new L.Marker(at, {
        icon: directionArrowIcon(bearing),
        interactive: false,
        keyboard: false,
      }).addTo(layer);
      carry += ARROW_SPACING_PX;
      count++;
    }
    carry -= len;
  }
}

// The map stays over India: panning stops at its edges and it can't zoom out past the country.
const INDIA_BOUNDS = new L.LatLngBounds([5.5, 66.5], [37.6, 98.5]);
const INDIA_MIN_ZOOM = 4;

// The furthest-out zoom is the one at which India just fills this map's box, so a wide panel
// doesn't show half of Asia. Re-run whenever the container is resized.
function lockZoomToIndia(map: L.Map) {
  const size = map.getSize();
  if (!size.x || !size.y) return; // hidden / not laid out yet
  const z = Math.max(INDIA_MIN_ZOOM, map.getBoundsZoom(INDIA_BOUNDS, false));
  // Clamp first, without animation: setMinZoom() on a map below the new floor starts an
  // *animated* zoom-out that lands ~250 ms later and overwrites any fit made in the meantime.
  if (map.getZoom() < z) map.setZoom(z, { animate: false });
  map.setMinZoom(z);
  // The caller re-fits the trip (or India) after a resize.
}

// Basemap tiles. OpenStreetMap's own tiles need no key (fine for development and light use; for
// production traffic set NEXT_PUBLIC_MAP_TILE_URL to a provider you have a key for, e.g.
// https://api.maptiler.com/maps/streets-v2/{z}/{x}/{y}.png?key=YOUR_KEY).
const TILE_URL =
  process.env.NEXT_PUBLIC_MAP_TILE_URL?.trim() ||
  'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const TILE_ATTRIBUTION =
  process.env.NEXT_PUBLIC_MAP_TILE_ATTRIBUTION?.trim() ||
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

export interface LeafletMarker {
  id: string;
  kind: MarkerKind;
  position: LatLng;
  /** Hover card (HTML), e.g. the details of a halt or an over-speeding alert. */
  tooltip?: string;
  /** Always-visible name label under the marker (source / destination). */
  label?: string;
}
export interface LeafletPopup {
  position: LatLng;
  html: string;
}
export interface LeafletMapProps {
  gpsRoute?: LatLng[];
  plannedRoute?: LatLng[];
  /** Truck's first point → loading point. */
  approachRoute?: LatLng[];
  routeWidth?: number;
  markers?: LeafletMarker[];
  vehiclePosition?: LatLng;
  popup?: LeafletPopup;
  onMapClick?: (p: LatLng) => void;
  /** "vehicle" centres on the truck, "route" fits the whole route */
  focus?: 'route' | 'vehicle';
  /** Change this to re-run the auto fit / centre */
  fitKey?: string;
  onReady?: (map: L.Map) => void;
}

/**
 * Frames the trip ("whole route") or the truck. Run on a view / trip change and by the resize
 * observer: the panel is often still laying out (0 px, or growing) when the data first arrives,
 * and a fit at the wrong size lands on the whole-India view. Returns false with nothing to fit.
 */
function fitView(map: L.Map, p: LeafletMapProps): boolean {
  const size = map.getSize();
  if (!size.x || !size.y) return true; // not laid out yet: the resize observer fits later
  const { focus, vehiclePosition, gpsRoute, approachRoute, plannedRoute } = p;
  if (focus === 'vehicle' && vehiclePosition) {
    map.setView(vehiclePosition, TRUCK_ZOOM, { animate: false });
    return true;
  }
  // Source / destination (and where the truck started) are part of "whole route" too, so a
  // trip with no GPS yet still zooms to its two ends instead of showing all of India.
  const ends = (p.markers ?? [])
    .filter((m) => FIT_MARKER_KINDS.has(m.kind))
    .map((m) => m.position);
  const pts: LatLng[] = [
    ...(gpsRoute ?? []),
    ...(approachRoute ?? []),
    ...(plannedRoute ?? []),
    ...ends,
    ...(vehiclePosition ? [vehiclePosition] : []),
  ];
  if (!pts.length) return false;
  const bounds = new L.LatLngBounds(pts);
  // A single point has no real extent: centre on it at a city-level zoom.
  if (bounds.getNorthEast().distanceTo(bounds.getSouthWest()) < 200)
    map.setView(bounds.getCenter(), 13, { animate: false });
  // Extra padding so the always-on "Source / Dest" labels don't clip.
  else
    map.fitBounds(bounds, {
      paddingTopLeft: [60, 70],
      paddingBottomRight: [60, 60],
      maxZoom: 15,
      animate: false,
    });
  return true;
}

/** Which way the truck faces: its last stretch of travel, else the road ahead on its route. */
function truckHeading(
  at: LatLng,
  trail?: LatLng[],
  route?: LatLng[]
): number | null {
  const moved = trailHeading(trail?.length ? [...trail, at] : undefined);
  if (moved !== null) return moved;
  if (!route || route.length < 2) return null;
  let nearest = 0;
  for (let i = 1; i < route.length; i++) {
    if (distanceKm(route[i], at) < distanceKm(route[nearest], at)) nearest = i;
  }
  for (let i = nearest + 1; i < route.length; i++) {
    if (distanceKm(route[nearest], route[i]) >= 0.3)
      return bearingDeg(route[nearest], route[i]);
  }
  return null;
}

export default function LeafletMap(props: LeafletMapProps) {
  const {
    gpsRoute,
    plannedRoute,
    approachRoute,
    markers,
    vehiclePosition,
    popup,
    focus = 'route',
    fitKey,
  } = props;

  const host = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  // Overlays that change on their own schedule: each is updated in place, never rebuilt together.
  const markerLayerRef = useRef<L.LayerGroup | null>(null);
  const popupLayerRef = useRef<L.LayerGroup | null>(null);
  const plannedRef = useRef<L.Polyline | null>(null);
  const approachRef = useRef<L.Polyline | null>(null);
  const casingRef = useRef<L.Polyline | null>(null);
  const gpsRef = useRef<L.Polyline | null>(null);
  const gpsCasingRef = useRef<L.Polyline | null>(null);
  const truckRef = useRef<L.Marker | null>(null);
  // Continuous (unwrapped) heading, so 350° → 10° turns 20° rather than spinning back.
  const headingRef = useRef(0);
  const arrowLayerRef = useRef<L.LayerGroup | null>(null);
  const glideRef = useRef<number | null>(null);

  // always-fresh callbacks / props for event handlers
  const latest = useRef(props);
  // Set once the user pans / zooms / clicks the map: from then on new fixes move the truck but
  // leave the view alone, until the view is reset (Whole route / Truck, another trip).
  const userMovedRef = useRef(false);
  const viewKeyRef = useRef('');
  useEffect(() => {
    latest.current = props;
  });

  /* ---- init ---- */
  useEffect(() => {
    if (!host.current) return;
    const map = new L.Map(host.current, {
      zoomControl: false,
      attributionControl: false,
      minZoom: INDIA_MIN_ZOOM,
      maxBounds: INDIA_BOUNDS,
      maxBoundsViscosity: 1,
      // Quarter steps let India fill the panel instead of jumping a whole level too far out.
      zoomSnap: 0.25,
    })
      // Start at the floor so lockZoomToIndia() fits all of India once the panel has a size.
      .setView([22.5, 78.5], INDIA_MIN_ZOOM);
    lockZoomToIndia(map);
    new L.TileLayer(TILE_URL, {
      maxZoom: 19,
      attribution: TILE_ATTRIBUTION,
    }).addTo(map);
    new L.Control.Attribution({ position: 'bottomleft', prefix: false }).addTo(
      map
    );
    markerLayerRef.current = new L.LayerGroup().addTo(map);
    popupLayerRef.current = new L.LayerGroup().addTo(map);
    arrowLayerRef.current = new L.LayerGroup().addTo(map);
    // Arrows are spaced in pixels, so they are re-laid after every zoom.
    map.on('zoomend', () => {
      if (arrowLayerRef.current)
        placeArrows(map, latest.current.gpsRoute ?? [], arrowLayerRef.current);
    });
    map.on('click', (e: L.LeafletMouseEvent) =>
      latest.current.onMapClick?.([e.latlng.lat, e.latlng.lng])
    );
    // Gestures on the map, and the zoom buttons outside it (they fire USER_MOVE_EVENT).
    const el = host.current;
    const markMoved = () => {
      userMovedRef.current = true;
    };
    el.addEventListener('pointerdown', markMoved);
    el.addEventListener('wheel', markMoved, { passive: true });
    map.on(USER_MOVE_EVENT, markMoved);
    mapRef.current = map;
    latest.current.onReady?.(map);

    const ro = new ResizeObserver(() => {
      map.invalidateSize();
      lockZoomToIndia(map);
      // Keep the trip framed as the panel settles; fall back to all of India with nothing to show.
      if (
        !userMovedRef.current &&
        !fitView(map, latest.current) &&
        map.getZoom() <= map.getMinZoom()
      )
        map.fitBounds(INDIA_BOUNDS, { animate: false });
    });
    ro.observe(host.current);
    return () => {
      ro.disconnect();
      el.removeEventListener('pointerdown', markMoved);
      el.removeEventListener('wheel', markMoved);
      if (glideRef.current !== null) cancelAnimationFrame(glideRef.current);
      glideRef.current = null;
      truckRef.current = null;
      // A zoom's CSS transitionend can still fire after this teardown (React dev-mode's
      // mount→unmount→mount, Fast Refresh, or navigating away mid-zoom); without clearing this
      // flag first, Leaflet's stale handler reaches into the now-removed map's (null) pane and
      // throws reading `_leaflet_pos` of undefined.
      (map as unknown as { _animatingZoom?: boolean })._animatingZoom = false;
      map.remove();
      mapRef.current = null;
      markerLayerRef.current = null;
      popupLayerRef.current = null;
      arrowLayerRef.current = null;
      plannedRef.current = null;
      approachRef.current = null;
      casingRef.current = null;
      gpsRef.current = null;
      gpsCasingRef.current = null;
    };
  }, []);

  /* ---- planned route: one polyline, re-pointed when the route changes ---- */
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (!plannedRoute?.length) {
      plannedRef.current?.remove();
      casingRef.current?.remove();
      plannedRef.current = null;
      casingRef.current = null;
      return;
    }
    // Google-Maps style: a darker casing under a solid blue line.
    if (casingRef.current) casingRef.current.setLatLngs(plannedRoute);
    else
      casingRef.current = new L.Polyline(plannedRoute, {
        color: '#1a56b8',
        weight: ROUTE_WEIGHT + 2,
        lineCap: 'round',
        lineJoin: 'round',
        interactive: false,
      }).addTo(map);
    if (plannedRef.current) plannedRef.current.setLatLngs(plannedRoute);
    else
      plannedRef.current = new L.Polyline(plannedRoute, {
        color: '#4285f4',
        weight: ROUTE_WEIGHT,
        lineCap: 'round',
        lineJoin: 'round',
        interactive: false,
      }).addTo(map);
    plannedRef.current.bringToBack();
    approachRef.current?.bringToBack();
    casingRef.current.bringToBack();
  }, [plannedRoute]);

  /* ---- approach leg (first point → loading point): solid teal line, under the rest ---- */
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (!approachRoute?.length) {
      approachRef.current?.remove();
      approachRef.current = null;
      return;
    }
    if (approachRef.current) approachRef.current.setLatLngs(approachRoute);
    else
      approachRef.current = new L.Polyline(approachRoute, {
        // Solid teal under the grey dashed planned route: where the two share a road the dashes
        // stay visible on top.
        color: '#0d9488',
        weight: 5,
        opacity: 0.9,
        lineCap: 'round',
        interactive: false,
      }).addTo(map);
    approachRef.current.bringToBack();
  }, [approachRoute]);

  /* ---- travelled path: extended in place on every new fix, so it never blinks ---- */
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (!gpsRoute?.length) {
      gpsRef.current?.remove();
      gpsCasingRef.current?.remove();
      gpsRef.current = null;
      gpsCasingRef.current = null;
      return;
    }
    // The travelled path in blue over a darker casing (Google-Maps style). No planned route is
    // drawn, so this is the line on the map.
    if (gpsCasingRef.current) gpsCasingRef.current.setLatLngs(gpsRoute);
    else
      gpsCasingRef.current = new L.Polyline(gpsRoute, {
        color: TRAVELLED_CASING,
        weight: ROUTE_WEIGHT + 2,
        lineCap: 'round',
        lineJoin: 'round',
        interactive: false,
      }).addTo(map);
    if (gpsRef.current) {
      gpsRef.current.setLatLngs(gpsRoute);
    } else
      gpsRef.current = new L.Polyline(gpsRoute, {
        color: TRAVELLED_COLOR,
        weight: ROUTE_WEIGHT,
        lineCap: 'round',
        lineJoin: 'round',
        interactive: false,
      }).addTo(map);
  }, [gpsRoute]);

  /* ---- direction arrows: only on the path the truck actually drove ---- */
  useEffect(() => {
    const map = mapRef.current;
    const layer = arrowLayerRef.current;
    if (!map || !layer) return;
    placeArrows(map, gpsRoute ?? [], layer);
  }, [gpsRoute]);

  /* ---- markers: rebuilt only when their content changes, not on every new array ---- */
  const markerSig =
    markers
      ?.map(
        (m) =>
          `${m.id}|${m.kind}|${m.position[0]},${m.position[1]}|${m.tooltip ?? ''}`
      )
      .join('¦') ?? '';
  useEffect(() => {
    const g = markerLayerRef.current;
    if (!g) return;
    g.clearLayers();
    latest.current.markers?.forEach((m) => {
      const marker = new L.Marker(m.position, {
        icon: MARKER_ICONS[m.kind](),
        interactive: !!m.tooltip,
        keyboard: false,
      });
      if (m.label)
        marker.bindTooltip(m.label, {
          permanent: true,
          direction: 'bottom',
          className: lc.placeLabel,
          offset: [0, m.kind === 'pickup' ? 22 : 10],
        });
      if (m.tooltip) {
        marker.bindPopup(m.tooltip, {
          closeButton: false,
          autoClose: false,
          closeOnClick: false,
          autoPan: false,
          className: lc.popup,
          offset: [0, -8],
        });
        marker.on('mouseover', () => marker.openPopup());
        marker.on('mouseout', () => marker.closePopup());
      }
      marker.addTo(g);
    });
  }, [markerSig]);

  /* ---- popup ---- */
  const popupSig = popup
    ? `${popup.position[0]},${popup.position[1]}|${popup.html}`
    : '';
  useEffect(() => {
    const g = popupLayerRef.current;
    if (!g) return;
    g.clearLayers();
    const current = latest.current.popup;
    if (!current) return;
    new L.Popup({
      closeButton: false,
      autoClose: false,
      closeOnClick: false,
      autoPan: false,
      className: lc.popup,
      offset: [0, -8],
    })
      .setLatLng(current.position)
      .setContent(current.html)
      .addTo(g);
  }, [popupSig]);

  /* ---- truck: one persistent marker that glides to each new fix ---- */
  const truckLat = vehiclePosition?.[0];
  const truckLng = vehiclePosition?.[1];
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (truckLat === undefined || truckLng === undefined) {
      truckRef.current?.remove();
      truckRef.current = null;
      return;
    }
    const to = new L.LatLng(truckLat, truckLng);
    const marker = truckRef.current;
    if (!marker) {
      truckRef.current = new L.Marker(to, {
        icon: vehicleIcon(headingRef.current),
        zIndexOffset: 1000,
        keyboard: false,
        interactive: false,
      }).addTo(map);
      return;
    }

    if (glideRef.current !== null) cancelAnimationFrame(glideRef.current);
    const from = marker.getLatLng();
    const start = performance.now();
    const step = (now: number) => {
      const k = Math.min(1, (now - start) / GLIDE_MS);
      marker?.setLatLng([
        from.lat + (to.lat - from.lat) * k,
        from.lng + (to.lng - from.lng) * k,
      ]);
      glideRef.current = k < 1 ? requestAnimationFrame(step) : null;
    };
    glideRef.current = requestAnimationFrame(step);
    // "Truck" view keeps the truck centred as it moves.
    if (latest.current.focus === 'vehicle' && !userMovedRef.current)
      map.panTo(to, {
        animate: true,
        duration: GLIDE_MS / 1000,
        easeLinearity: 1,
      });
  }, [truckLat, truckLng]);

  /* ---- truck heading: re-aimed whenever the fix, the trail or the route changes ---- */
  useEffect(() => {
    if (truckLat === undefined || truckLng === undefined) return;
    const heading = truckHeading(
      [truckLat, truckLng],
      gpsRoute,
      approachRoute?.length ? approachRoute : plannedRoute
    );
    if (heading === null) return;
    // Unwrapped, so 350° → 10° turns 20° rather than spinning back.
    headingRef.current += ((heading - headingRef.current + 540) % 360) - 180;
    const rotor = truckRef.current
      ?.getElement()
      ?.querySelector<HTMLElement>(`.${TRUCK_ROTOR_CLASS}`);
    if (rotor) rotor.style.transform = `rotate(${headingRef.current}deg)`;
  }, [truckLat, truckLng, gpsRoute, approachRoute, plannedRoute]);

  /* ---- fit / centre ---- */
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.invalidateSize();
    // Only the view switch or a new trip re-fits once the user has moved the map; data arriving
    // (the trail) doesn't take the view away from them.
    const viewKey = `${focus}:${(fitKey ?? '').split(':').slice(0, 2).join(':')}`;
    if (viewKey !== viewKeyRef.current) {
      viewKeyRef.current = viewKey;
      userMovedRef.current = false;
    } else if (userMovedRef.current) return;
    fitView(map, latest.current);
  }, [fitKey, focus]);

  return <div ref={host} className={cn('h-full w-full', lc.container)} />;
}
