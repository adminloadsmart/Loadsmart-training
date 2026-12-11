'use client';

import Link from 'next/link';
import { ArrowLeft, Satellite } from 'lucide-react';
import { useMemo, useState } from 'react';

import { CommonButton } from '@/components/admin/ui/CommonButton';
import { CommonEmptyState } from '@/components/admin/ui/CommonDataTable';
import { CommonLoader } from '@/components/admin/ui/CommonLoader';
import { CommonLoadingState } from '@/components/admin/ui/CommonLoadingState';
import { EDIT_LOAD_COPY } from '@/data/tracking-detail';
import { getApiErrorMessage } from '@/lib/api/getApiErrorMessage';
import { formatDateTime } from '@/lib/loadsmart-ops/format';
import { useGetAllLoadQuery } from '@/store/api/loadsmartOpsApi';
import {
  filterByLayers,
  legendFor,
  mapLayersFor,
  toggleMapLayer,
} from './eventMarkers';
import { MapLayerPanel } from './MapLayerPanel';
import { TrackingMap } from './TrackingMap';
import type { MapLayerToggle } from './types';
import { useTrackingMapData } from './useTrackingMapData';

export function TrackingMapScreen({ loadId }: { loadId: string }) {
  const { data: panel, isLoading, isError, error } = useGetAllLoadQuery(loadId);
  const detailHref = `/tracking/${loadId}`;
  const {
    vehiclePosition,
    gpsRoute,
    markers,
    position,
    hasPosition,
    hasMapData,
    isLoading: mapLoading,
  } = useTrackingMapData(loadId);
  const [layerState, setLayerState] = useState<Record<string, boolean>>({});
  const toggleLayer = (id: MapLayerToggle['id']) =>
    setLayerState((s) => toggleMapLayer(s, id));
  const mapLayers = useMemo(() => mapLayersFor(markers), [markers]);
  const visibleMarkers = useMemo(
    () => filterByLayers(markers, layerState),
    [markers, layerState]
  );
  const legend = legendFor(visibleMarkers, !!gpsRoute?.length);

  if (!panel) {
    return (
      <CommonLoadingState isLoading={isLoading} label="Loading load">
        <CommonEmptyState
          title="Load not found"
          description={
            isError
              ? getApiErrorMessage(error)
              : 'It may have been closed or moved off the tracking desk.'
          }
        />
      </CommonLoadingState>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <CommonButton
          asChild
          variant="ghost"
          size="sm"
          className="px-2 text-primary hover:text-primary"
          label={
            <Link href={detailHref}>
              <ArrowLeft className="size-4" />
              {EDIT_LOAD_COPY.back}
            </Link>
          }
        />
        <span aria-hidden="true" className="h-4 w-px bg-border" />
        <h3 className="font-poppins text-[17px] font-bold">
          Live location · {panel.load.code}
        </h3>
      </div>

      <p className="text-[12.5px] text-muted-foreground">
        {hasPosition
          ? `Last ping ${formatDateTime(position?.recordedAt)}${position?.address ? ` · ${position.address}` : ''}`
          : 'Waiting for the first tracking ping from the truck.'}
      </p>

      <div className="relative h-[calc(100vh-260px)] min-h-[420px] overflow-hidden rounded-lg border border-border">
        {mapLoading ? (
          <div className="flex h-full items-center justify-center bg-[#eef1f6]">
            <CommonLoader className="size-8" label="Loading map" />
          </div>
        ) : !hasMapData ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 bg-[#eef1f6] text-center">
            <Satellite className="size-6 text-muted-foreground" />
            <p className="text-[13px] font-semibold text-foreground">
              Trip not started yet
            </p>
            <p className="max-w-[260px] text-[11.5px] text-muted-foreground">
              The map will show the truck as soon as it sends its first
              position.
            </p>
          </div>
        ) : (
          // Shows the origin / destination pins (and the whole route, once it has one) even
          // before the truck has a live position — same as the shipper app's untracked state.
          <TrackingMap
            className="h-full"
            view={hasPosition ? 'truck' : 'route'}
            fitId={loadId}
            vehiclePosition={vehiclePosition}
            gpsRoute={gpsRoute}
            markers={visibleMarkers}
            legend={legend.length ? legend : undefined}
            overlay={
              <MapLayerPanel
                layers={mapLayers}
                state={layerState}
                onToggle={toggleLayer}
              />
            }
          />
        )}
      </div>
    </div>
  );
}
