/** Ported from the shipper frontend's config/styles/trackingConfig.ts (map-related subset only). */

export const mapClassNames = {
  mapFrame:
    'relative w-full overflow-hidden rounded-lg border border-border bg-[#eef1f6]',
  mapOverlay: 'absolute left-3 top-3 z-10',
  mapZoom:
    'absolute right-3 top-3 z-10 flex flex-col overflow-hidden rounded-md border border-border bg-surface shadow-sm',
  mapZoomBtn: 'h-6 w-6 rounded-none p-0 text-sm text-muted-foreground',
  mapLegend:
    'absolute bottom-7 right-3 z-10 max-w-[calc(100%-1.5rem)] flex-wrap items-center gap-x-3 gap-y-1 rounded-md border border-border bg-surface px-2.5 py-1.5 text-[10px] text-muted-foreground shadow-sm',
  mapChip:
    'inline-flex items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 py-1.5 text-[11px] font-medium text-foreground shadow-sm',
  layerPanel:
    'w-36 rounded-md sm:w-40 border border-border bg-surface p-2.5 shadow-sm',
  layerRow:
    'flex cursor-pointer items-center gap-2 text-[11px] font-normal text-foreground',
} as const;

export const swatchClassNames = {
  blue: 'h-0.5 w-3.5 rounded bg-primary',
  travelled: 'h-[3px] w-4 rounded bg-[#4285F4] ring-1 ring-[#1A56B8]',
  start: 'h-2.5 w-2.5 rounded-full bg-[#16A34A] ring-2 ring-white',
  sim: 'h-2 w-2 rounded-full bg-[#0891B2] ring-1 ring-[#0E7490]',
  tollRing: 'h-2.5 w-2.5 rounded-full border-2 border-[#22C55E] bg-white',
  amber: 'h-2 w-2 rounded-full bg-[#FBBF24]',
  red: 'h-2 w-2 rounded-full bg-[#EF4444]',
  orange: 'h-2 w-2 rounded-full bg-[#EA580C]',
  purple: 'h-2 w-2 rounded-full bg-[#7C3AED]',
  indigo: 'h-2 w-2 rounded-full bg-[#4F46E5]',
  // FASTag's layer-panel row swatch: a green diamond, distinct from the toll marker's ring.
  green: 'h-2 w-2 rotate-45 bg-[#10B981]',
} as const;

// Leaflet builds its own DOM (container, popups, tooltips, div icons) and ships an unlayered
// stylesheet, which beats Tailwind's layered utilities whatever their specificity — so every
// property that leaflet.css also sets carries the `!` (important) modifier.
export const leafletClassNames = {
  container:
    'bg-[#eef1f6]! [font-family:inherit]! [&_.leaflet-control-attribution]:text-[9px]!',
  divIcon: 'border-0! bg-transparent!',
  popup:
    '[&_.leaflet-popup-content]:m-2.5! [&_.leaflet-popup-content]:w-[200px]! [&_.leaflet-popup-content-wrapper]:rounded-md! [&_.leaflet-popup-content-wrapper]:border [&_.leaflet-popup-content-wrapper]:border-[#e2e8f0] [&_.leaflet-popup-content-wrapper]:p-0! [&_.leaflet-popup-content-wrapper]:shadow-[0_10px_15px_-3px_rgb(0_0_0/0.1)]! [&_.leaflet-popup-tip]:shadow-none!',
  radiusLabel:
    'rounded-[4px]! border-[#bfdbfe]! bg-white! px-1.5! py-0.5! text-[11px]! font-medium text-[#1d4ed8]! shadow-none! before:hidden!',
  placeLabel:
    'rounded-[4px]! border-0! bg-white! px-2! py-1! text-[11px]! font-normal text-[#1f2937]! shadow-[0_1px_5px_rgb(0_0_0/0.35)]! before:hidden!',
  nameLabel:
    'border-0! bg-transparent! text-xs! font-semibold text-white! shadow-none! [text-shadow:0_0_3px_rgb(37_99_235/0.9)] before:hidden!',
};
