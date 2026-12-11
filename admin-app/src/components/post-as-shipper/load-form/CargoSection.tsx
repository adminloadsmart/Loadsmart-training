import { CommonDropdown } from '@/components/admin/ui/CommonDropdown';
import { CommonSearchableSelect } from '@/components/admin/ui/CommonSearchableSelect';
import { FieldLabel } from '@/components/post-as-shipper/load-form/FieldLabel';
import { StageSection } from '@/components/post-as-shipper/load-form/StageSection';
import { StepperInput } from '@/components/post-as-shipper/load-form/StepperInput';
import { TruckStepper } from '@/components/post-as-shipper/load-form/TruckStepper';
import {
  PACKAGING_OPTIONS,
  POST_LOAD_COPY,
} from '@/data/post-load-form-content';
import { usePostLoadLookups } from '@/hooks/usePostLoadLookups';
import { isStageDone, missingItems, newTruckLine } from '@/lib/post-load-form';
import type {
  FormSectionProps,
  PostPackaging,
  TruckLine,
} from '@/types/components/post-load-form';

export function CargoSection({ form, onChange }: FormSectionProps) {
  const { commodities } = usePostLoadLookups();

  const updateLine = (id: string, patch: Partial<TruckLine>) =>
    onChange({
      trucks: form.trucks.map((line) =>
        line.id === id ? { ...line, ...patch } : line
      ),
    });

  const [mainLine, ...extraLines] = form.trucks;

  return (
    <StageSection
      stage={2}
      label={POST_LOAD_COPY.cargoSection}
      done={isStageDone(missingItems(form), 'cargo')}
    >
      <div className="grid items-end gap-3 sm:grid-cols-[1.6fr_1.4fr_1fr_1fr]">
        <div className="flex flex-col gap-2.5">
          <FieldLabel required>{POST_LOAD_COPY.commodityLabel}</FieldLabel>
          <CommonSearchableSelect
            value={form.commodity}
            onValueChange={(commodity) => {
              // The commodity's usual packaging fills in when none is picked yet.
              const usual = commodities.find(
                (entry) => entry.name === commodity
              )?.packaging;
              const known = PACKAGING_OPTIONS.some(
                (option) => option.value === usual
              );
              onChange({
                commodity,
                ...(!form.packaging && known
                  ? { packaging: usual as PostPackaging }
                  : {}),
              });
            }}
            options={commodities.map(({ name }) => ({
              value: name,
              label: name,
            }))}
            placeholder={POST_LOAD_COPY.commodityPlaceholder}
            searchPlaceholder={POST_LOAD_COPY.commodityPlaceholder}
            ariaLabel={POST_LOAD_COPY.commodityLabel}
            triggerClassName="h-11"
          />
        </div>
        <div className="flex flex-col gap-2.5">
          <FieldLabel required>{POST_LOAD_COPY.packagingLabel}</FieldLabel>
          <CommonDropdown
            value={form.packaging}
            onValueChange={(packaging) =>
              onChange({ packaging: packaging as PostPackaging })
            }
            options={[...PACKAGING_OPTIONS]}
            placeholder={POST_LOAD_COPY.packagingPlaceholder}
            ariaLabel={POST_LOAD_COPY.packagingLabel}
            triggerClassName="h-11"
          />
        </div>
        <StepperInput
          id="goods-weight"
          label={<FieldLabel>{POST_LOAD_COPY.weightLabel}</FieldLabel>}
          value={form.weightTonnes}
          placeholder={POST_LOAD_COPY.weightAdd}
          onChange={(weightTonnes) => onChange({ weightTonnes })}
        />
        <StepperInput
          id="truck-count"
          label={
            <FieldLabel required>{POST_LOAD_COPY.truckCountLabel}</FieldLabel>
          }
          value={String(form.truckCount)}
          min={1}
          onChange={(value) =>
            onChange({
              truckCount: Math.max(1, Math.floor(Number(value)) || 1),
            })
          }
        />
      </div>

      <div className="flex flex-col gap-2.5">
        <FieldLabel required>{POST_LOAD_COPY.truckTypeLabel}</FieldLabel>
        <TruckStepper
          line={mainLine}
          onChange={(patch) => updateLine(mainLine.id, patch)}
        />
      </div>

      <div className="flex flex-col gap-3">
        <FieldLabel>{POST_LOAD_COPY.alsoAcceptLabel}</FieldLabel>
        {extraLines.map((line) => (
          <div key={line.id} className="flex flex-col gap-2">
            <TruckStepper
              line={line}
              onChange={(patch) => updateLine(line.id, patch)}
            />
            <button
              type="button"
              className="w-fit text-[12.5px] font-medium text-[#566881] hover:underline"
              onClick={() =>
                onChange({
                  trucks: form.trucks.filter((item) => item.id !== line.id),
                })
              }
            >
              {POST_LOAD_COPY.removeTruckType}
            </button>
          </div>
        ))}
        <button
          type="button"
          className="w-fit text-[13px] font-semibold text-[#1E46B8] hover:underline"
          onClick={() => onChange({ trucks: [...form.trucks, newTruckLine()] })}
        >
          {POST_LOAD_COPY.addTruckType}
        </button>
      </div>
    </StageSection>
  );
}
