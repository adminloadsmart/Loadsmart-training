'use client';

import dynamic from 'next/dynamic';
import { useCallback, useMemo, useRef, type ReactNode } from 'react';
import type { Map as LeafletInstance } from 'leaflet';

import { CommonButton } from '@/components/admin/ui/CommonButton';
import { cn } from '@/lib/utils';
import { toLatLng } from './geo';
import type { LeafletMapProps } from './LeafletMap';
import { MapSpinner } from './MapSpinner';
import { USER_MOVE_EVENT } from './mapEvents';
import { mapClassNames as t, swatchClassNames } from './mapStyles';
import type { MapMarker, MapPoint, MapPopup } from './types';

// Ported from the shipper frontend's features/tracking/components/TrackingMap.tsx — same split
// between MapFrame (Leaflet + floating UI) and TrackingMap (converts domain data to lat/lng).

// Leaflet touches `window`, so it must only load in the browser.
const LeafletMap = dynamic(() => import('./LeafletMap'), {
  ssr: false,
  loading: () => <MapSpinner />,
});

export interface MapLegendItem {
  label: string;
  swatch: keyof typeof swatchClassNames;
}

/* ------------------------------------------------------------------ */
/* MapFrame: Leaflet + the floating UI (zoom, overlay, legend)         */
/* ------------------------------------------------------------------ */

export interface MapFrameProps extends Omit<LeafletMapProps, 'onReady'> {
  /** Floating panel, top-left */
  overlay?: ReactNode;
  legend?: MapLegendItem[];
  showZoom?: boolean;
  className?: string;
  children?: ReactNode;
}

export function MapFrame({
  overlay,
  legend,
  showZoom = true,
  className = '',
  children,
  ...mapProps
}: MapFrameProps) {
  const mapRef = useRef<LeafletInstance | null>(null);
  const onReady = useCallback((m: LeafletInstance) => {
    mapRef.current = m;
  }, []);

  return (
    <div className={cn(t.mapFrame, className)}>
      {/* isolate keeps Leaflet's internal z-indexes below our floating UI */}
      <div className="absolute inset-0 isolate z-0">
        <LeafletMap {...mapProps} onReady={onReady} />
      </div>

      {children}

      {overlay && <div className={t.mapOverlay}>{overlay}</div>}

      {showZoom && (
        <div className={t.mapZoom}>
          <CommonButton
            type="button"
            variant="ghost"
            label="+"
            aria-label="Zoom in"
            onClick={() => mapRef.current?.fire(USER_MOVE_EVENT).zoomIn()}
            className={t.mapZoomBtn}
          />
          <CommonButton
            type="button"
            variant="ghost"
            label="−"
            aria-label="Zoom out"
            onClick={() => mapRef.current?.fire(USER_MOVE_EVENT).zoomOut()}
            className={cn(t.mapZoomBtn, 'border-t border-border')}
          />
        </div>
      )}

      {legend && legend.length > 0 && (
        <div className={cn(t.mapLegend, 'flex')}>
          {legend.map((item) => (
            <span key={item.label} className="flex items-center gap-1.5">
              <i className={swatchClassNames[item.swatch]} />
              {item.label}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* TrackingMap: converts MapPoint ({lat, lng}) data to Leaflet LatLng   */
/* ------------------------------------------------------------------ */

interface TrackingMapProps {
  gpsRoute?: MapPoint[];
  markers?: MapMarker[];
  vehiclePosition?: MapPoint;
  popup?: MapPopup;
  legend?: MapLegendItem[];
  /** Floating panel, top-left (e.g. the "Show on map" layer toggles) */
  overlay?: ReactNode;
  showZoom?: boolean;
  className?: string;
  children?: ReactNode;
  /** "truck" centres on the vehicle, "route" fits the whole route */
  view?: 'route' | 'truck';
  /** Identity of what is shown (trip id): the map re-fits when it changes, not on live updates. */
  fitId?: string;
}

const esc = (s: string) =>
  s.replace(
    /[&<>"]/g,
    (c) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] as string
  );

const TONE_DOT = {
  danger: '#ef4444',
  warning: '#fbbf24',
  info: '#3b82f6',
} as const;

/** Hover / popup card: coloured dot + title, then detail lines. */
function cardHtml(tone: keyof typeof TONE_DOT, title: string, lines: string[]) {
  return (
    `<div style="display:flex;align-items:center;gap:6px;font-size:11px;font-weight:600;color:#0f172a">` +
    `<span style="width:8px;height:8px;border-radius:9999px;background:${TONE_DOT[tone]}"></span>${esc(title)}</div>` +
    lines
      .map(
        (l, i) =>
          `<div style="margin-top:2px;font-size:10px;color:${i === 0 ? '#334155' : '#94a3b8'}">${esc(l)}</div>`
      )
      .join('')
  );
}

export function TrackingMap({
  gpsRoute,
  markers,
  vehiclePosition,
  popup,
  legend,
  overlay,
  showZoom,
  className,
  children,
  view = 'route',
  fitId,
}: TrackingMapProps) {
  const gps = useMemo(() => gpsRoute?.map(toLatLng), [gpsRoute]);
  const mk = useMemo(
    () =>
      (markers ?? []).map((m) => ({
        id: m.id,
        kind: m.kind,
        position: toLatLng(m.position),
        tooltip:
          m.kind !== 'pickup' && m.kind !== 'drop' && m.tooltip
            ? cardHtml(m.tooltip.tone, m.tooltip.title, m.tooltip.lines)
            : undefined,
        label:
          m.kind === 'pickup' || m.kind === 'drop'
            ? m.tooltip?.title
            : undefined,
      })),
    [markers]
  );
  // Which trip ends are known: the map re-fits once source / destination arrive.
  const endsKey = mk
    .filter(
      (m) => m.kind === 'pickup' || m.kind === 'drop' || m.kind === 'origin'
    )
    .map((m) => m.kind[0])
    .join('');
  const vehicle = useMemo(
    () => (vehiclePosition ? toLatLng(vehiclePosition) : undefined),
    [vehiclePosition]
  );
  const pop = useMemo(() => {
    if (!popup) return undefined;
    const html = cardHtml(popup.tone, popup.title, popup.lines);
    return { position: toLatLng(popup.position), html };
  }, [popup]);

  return (
    <MapFrame
      className={className}
      legend={legend}
      overlay={overlay}
      showZoom={showZoom}
      gpsRoute={gps}
      markers={mk}
      vehiclePosition={vehicle}
      popup={pop}
      focus={view === 'truck' ? 'vehicle' : 'route'}
      fitKey={`${view}:${fitId ?? ''}:${gps?.length ?? 0}:${endsKey}:${vehicle ? 1 : 0}`}
    >
      {children}
    </MapFrame>
  );
}
