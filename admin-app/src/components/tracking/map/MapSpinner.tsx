import { CommonLoader } from '@/components/admin/ui/CommonLoader';

/** Shown over the map area until Leaflet has loaded and rendered. */
export function MapSpinner() {
  return (
    <div className="absolute inset-0 flex items-center justify-center bg-[#eef1f6]">
      <CommonLoader className="size-8" label="Loading map" />
    </div>
  );
}
