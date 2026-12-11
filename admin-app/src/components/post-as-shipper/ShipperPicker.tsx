import { Pip } from '@/components/admin/ui/Pip';
import { CommonSearchInput } from '@/components/admin/ui/CommonSearchInput';
import { AnalyticsPanel } from '@/components/analytics/AnalyticsPanel';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import {
  POST_AS_SHIPPER_PAGE,
  SHIPPER_STATUS_DISPLAY,
} from '@/data/post-as-shipper-content';
import type { ShipperPickerProps } from '@/types/components/post-as-shipper';

export function ShipperPicker({
  shippers,
  isLoading,
  isError,
  search,
  onSearchChange,
  selectedId,
  onSelect,
}: ShipperPickerProps) {
  return (
    <AnalyticsPanel>
      <div className="flex flex-col gap-4 px-6 pb-6">
        <CommonSearchInput
          value={search}
          onChange={onSearchChange}
          placeholder={POST_AS_SHIPPER_PAGE.searchPlaceholder}
          className="ml-0 w-full"
        />
        {shippers.length ? (
          <RadioGroup
            value={selectedId ?? ''}
            onValueChange={onSelect}
            className="gap-1"
            aria-label={POST_AS_SHIPPER_PAGE.shipperTitle}
          >
            {shippers.map((shipper) => {
              const status = SHIPPER_STATUS_DISPLAY[shipper.status];
              const inputId = `shipper-${shipper.id}`;
              const blocked = shipper.status !== 'approved';
              return (
                <label
                  key={shipper.id}
                  htmlFor={inputId}
                  title={
                    blocked ? POST_AS_SHIPPER_PAGE.notApprovedNote : undefined
                  }
                  className={
                    blocked
                      ? 'flex cursor-not-allowed items-center gap-3 rounded-xl px-2 py-3 opacity-60'
                      : 'flex cursor-pointer items-center gap-3 rounded-xl px-2 py-3 transition-colors hover:bg-muted/40'
                  }
                >
                  <RadioGroupItem
                    id={inputId}
                    value={shipper.id}
                    disabled={blocked}
                    className="size-5 shrink-0 border-2"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13.5px] font-semibold text-foreground">
                      {shipper.name}
                    </span>
                    <span className="mt-0.5 block text-[11.5px] text-muted-foreground">
                      {shipper.detail}
                    </span>
                  </span>
                  <Pip
                    label={status.label}
                    tone={status.tone}
                    dot={false}
                    className="px-3 py-1.5 text-[11.5px]"
                  />
                </label>
              );
            })}
          </RadioGroup>
        ) : (
          <p className="py-6 text-center text-[13px] text-muted-foreground">
            {isLoading
              ? POST_AS_SHIPPER_PAGE.loadingShippers
              : isError
                ? POST_AS_SHIPPER_PAGE.shippersError
                : POST_AS_SHIPPER_PAGE.noShippers}
          </p>
        )}
      </div>
    </AnalyticsPanel>
  );
}
