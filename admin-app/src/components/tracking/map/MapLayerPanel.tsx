import { Checkbox } from '@/components/ui/checkbox';
import { cn } from '@/lib/utils';
import { mapClassNames as t, swatchClassNames as swatch } from './mapStyles';
import type { MapLayerToggle } from './types';

// Ported from the shipper frontend's features/tracking/components/MapLayerPanel.tsx — trimmed to
// always-open (this screen has no narrow phone layout to collapse it behind a "Layers" chip for).

interface MapLayerPanelProps {
  layers: MapLayerToggle[];
  state: Record<string, boolean>;
  onToggle: (id: MapLayerToggle['id']) => void;
}

const SWATCH_BY_LAYER: Record<MapLayerToggle['id'], keyof typeof swatch> = {
  fastag: 'green',
  halts: 'amber',
  sim: 'sim',
};

export function MapLayerPanel({ layers, state, onToggle }: MapLayerPanelProps) {
  if (!layers.length) return null;
  return (
    <div className={t.layerPanel}>
      <div className="text-[9px] font-semibold tracking-wider text-muted-foreground uppercase">
        Show on map
      </div>
      <ul className="mt-2 space-y-1.5">
        {layers.map((l) => (
          <li key={l.id}>
            <label className={t.layerRow}>
              <Checkbox
                checked={state[l.id] ?? l.defaultOn}
                onCheckedChange={() => onToggle(l.id)}
                className="size-3"
              />
              <i className={swatch[SWATCH_BY_LAYER[l.id]]} />
              {l.label}
              {l.count !== undefined && (
                <span
                  className={cn('ml-auto text-[10px] text-muted-foreground')}
                >
                  {l.count}
                </span>
              )}
            </label>
          </li>
        ))}
      </ul>
    </div>
  );
}
