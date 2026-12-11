import { CommonDateTimePicker } from '@/components/admin/ui/CommonDateTimePicker';
import { CommonSearchableSelect } from '@/components/admin/ui/CommonSearchableSelect';
import { Chip } from '@/components/post-as-shipper/load-form/Chip';
import { FieldLabel } from '@/components/post-as-shipper/load-form/FieldLabel';
import { StageSection } from '@/components/post-as-shipper/load-form/StageSection';
import {
  MARKET_FLEET_LEAD_HOURS,
  POST_LOAD_COPY,
} from '@/data/post-load-form-content';
import { useNow } from '@/hooks/useNow';
import { usePostLoadLookups } from '@/hooks/usePostLoadLookups';
import {
  earliestDeliverBy,
  earliestPickup,
  formatDateTime,
  isStageDone,
  missingItems,
} from '@/lib/post-load-form';
import { cn } from '@/lib/utils';
import type {
  FormSectionProps,
  PostPlace,
} from '@/types/components/post-load-form';

type PlaceFieldProps = {
  label: string;
  marker: string;
  hollow?: boolean;
  placeholder: string;
  chipsLabel: string;
  places: PostPlace[];
  value: PostPlace | null;
  onPick: (place: PostPlace | null) => void;
};

const QUICK_PICK_LIMIT = 2;

function PlaceField({
  label,
  marker,
  hollow,
  placeholder,
  chipsLabel,
  places,
  value,
  onPick,
}: PlaceFieldProps) {
  return (
    <div className="flex flex-col gap-2.5">
      <FieldLabel required>{label}</FieldLabel>
      <div className="relative">
        <span
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute left-3.5 top-1/2 z-10 flex size-6 -translate-y-1/2 items-center justify-center rounded-full text-[11px] font-bold',
            hollow
              ? 'border-2 border-[#0B1B3F] bg-white text-[#0B1B3F]'
              : 'bg-[#0B1B3F] text-white'
          )}
        >
          {marker}
        </span>
        <CommonSearchableSelect
          value={value?.id ?? ''}
          onValueChange={(id) =>
            onPick(places.find((place) => place.id === id) ?? null)
          }
          options={places.map((place) => ({
            value: place.id,
            label: `${place.label} · ${place.city}`,
          }))}
          placeholder={placeholder}
          searchPlaceholder={placeholder}
          emptyMessage={POST_LOAD_COPY.placeEmpty}
          ariaLabel={label}
          triggerClassName="h-12 pl-12"
        />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[12px] font-semibold text-muted-foreground">
          {chipsLabel}
        </span>
        {places.slice(0, QUICK_PICK_LIMIT).map((place) => (
          <Chip
            key={place.id}
            label={place.label}
            selected={value?.id === place.id}
            onClick={() => onPick(place)}
          />
        ))}
      </div>
    </div>
  );
}

export function RouteSection({ form, onChange }: FormSectionProps) {
  const { loadingPoints, deliveryPoints } = usePostLoadLookups({
    customerId: form.customer?.id,
  });
  const now = useNow();
  const earliest = earliestPickup(now);
  const pickupExpired =
    Boolean(form.pickupAt) &&
    new Date(form.pickupAt).getTime() < earliest.getTime();

  return (
    <StageSection
      stage={1}
      label={POST_LOAD_COPY.routeSection}
      done={isStageDone(missingItems(form), 'route')}
    >
      <PlaceField
        label={POST_LOAD_COPY.pickupLabel}
        marker="A"
        placeholder={POST_LOAD_COPY.pickupPlaceholder}
        chipsLabel={POST_LOAD_COPY.loadingPointMaster}
        places={loadingPoints}
        value={form.pickup}
        onPick={(pickup) => onChange({ pickup })}
      />
      <PlaceField
        label={POST_LOAD_COPY.dropLabel}
        marker="B"
        hollow
        placeholder={POST_LOAD_COPY.dropPlaceholder}
        chipsLabel={POST_LOAD_COPY.yourLocations}
        places={deliveryPoints}
        value={form.drop}
        onPick={(drop) => onChange({ drop })}
      />
      <div className="flex flex-col gap-6">
        <div className="max-w-[300px]">
          <CommonDateTimePicker
            id="pickup-at"
            label={
              <FieldLabel required>{POST_LOAD_COPY.pickupAtLabel}</FieldLabel>
            }
            hint={
              pickupExpired
                ? `This time is no longer ${MARKET_FLEET_LEAD_HOURS} hours away. Pick a later time.`
                : POST_LOAD_COPY.pickupHint
            }
            placeholder={POST_LOAD_COPY.pickerPlaceholder}
            value={form.pickupAt}
            earliest={earliest}
            now={now}
            invalid={pickupExpired}
            onChange={(pickupAt) => {
              const deliverStillValid =
                !form.deliverByAt || !pickupAt || form.deliverByAt > pickupAt;
              onChange({
                pickupAt,
                deliverByAt: deliverStillValid ? form.deliverByAt : '',
              });
            }}
            footer={`Times less than ${MARKET_FLEET_LEAD_HOURS} hours from now are not shown.`}
          />
        </div>
        <div className="max-w-[300px]">
          <CommonDateTimePicker
            id="deliver-by"
            label={<FieldLabel>{POST_LOAD_COPY.deliverByLabel}</FieldLabel>}
            hint={POST_LOAD_COPY.deliverByHint}
            placeholder={POST_LOAD_COPY.deliverByPlaceholder}
            value={form.deliverByAt}
            earliest={
              form.pickupAt ? earliestDeliverBy(form.pickupAt) : earliest
            }
            now={now}
            clearable
            onChange={(deliverByAt) => onChange({ deliverByAt })}
            footer={
              form.pickupAt
                ? `Starts after pickup, ${formatDateTime(form.pickupAt)}.`
                : 'Pick a pickup time first.'
            }
          />
        </div>
      </div>
    </StageSection>
  );
}
