import { Label } from '@/components/admin/ui/Label';
import { CommonInputText } from '@/components/admin/ui/CommonInputText';
import { FieldLabel } from '@/components/post-as-shipper/load-form/FieldLabel';
import { Segmented } from '@/components/post-as-shipper/load-form/Segmented';
import { StageSection } from '@/components/post-as-shipper/load-form/StageSection';
import {
  ADVANCE_OPTIONS,
  BALANCE_PAYERS,
  HAS_ADVANCE_OPTIONS,
  MIN_CUSTOM_ADVANCE,
  POST_LOAD_COPY,
  PRICE_BASES,
  PRICE_MODES,
} from '@/data/post-load-form-content';
import { isStageDone, missingItems } from '@/lib/post-load-form';
import { cn } from '@/lib/utils';
import type { FormSectionProps } from '@/types/components/post-load-form';

export function PriceSection({ form, onChange }: FormSectionProps) {
  return (
    <StageSection
      stage={4}
      label={POST_LOAD_COPY.priceSection}
      done={isStageDone(missingItems(form), 'price')}
    >
      <div className="flex flex-col gap-2.5">
        <FieldLabel required>{POST_LOAD_COPY.priceModeLabel}</FieldLabel>
        <Segmented
          options={PRICE_MODES}
          value={form.priceMode}
          onChange={(priceMode) => onChange({ priceMode })}
          ariaLabel={POST_LOAD_COPY.priceModeLabel}
        />
      </div>

      {form.priceMode === 'set_target' ? (
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex h-12 w-full max-w-[420px] items-center gap-2 rounded-[10px] border border-[#CBD5E1] bg-white px-3.5 sm:w-[420px]">
              <span className="text-[16px] font-semibold">₹</span>
              <input
                type="number"
                min={0}
                aria-label="Target price"
                value={form.rate}
                onChange={(event) => onChange({ rate: event.target.value })}
                className="w-full bg-transparent text-[14px] outline-none"
              />
              <span className="whitespace-nowrap text-[13px] text-muted-foreground">
                {form.priceBasis === 'per_trip' ? 'a trip' : 'a tonne'}
              </span>
            </div>
            <Segmented
              options={PRICE_BASES}
              value={form.priceBasis}
              onChange={(priceBasis) => onChange({ priceBasis })}
              ariaLabel="Price basis"
            />
          </div>
          <p className="text-[11.5px] text-muted-foreground">
            {POST_LOAD_COPY.rateNote}
          </p>
        </div>
      ) : null}

      <div className="flex flex-col gap-2.5">
        <div className="flex flex-wrap items-center gap-4">
          <FieldLabel required>{POST_LOAD_COPY.advanceLabel}</FieldLabel>
          <Segmented
            options={HAS_ADVANCE_OPTIONS}
            value={form.hasAdvance ? 'yes' : 'no'}
            onChange={(value) => onChange({ hasAdvance: value === 'yes' })}
            ariaLabel={POST_LOAD_COPY.advanceLabel}
          />
        </div>
        <div
          className={cn(
            'grid grid-cols-2 gap-2 sm:grid-cols-5',
            !form.hasAdvance && 'pointer-events-none opacity-40'
          )}
        >
          {ADVANCE_OPTIONS.map((option) => (
            <button
              key={option.id}
              type="button"
              aria-pressed={form.advance === option.id}
              onClick={() => onChange({ advance: option.id })}
              className={cn(
                'rounded-[10px] border px-3.5 py-3 text-left transition-colors',
                form.advance === option.id
                  ? 'border-[#2B5CE6] bg-[#EEF3FE]'
                  : 'border-[#CBD5E1] bg-white hover:bg-[#F8FAFC]'
              )}
            >
              <span className="block text-[14px] font-semibold">
                {option.label}
              </span>
              <span className="mt-0.5 block text-[11.5px] text-muted-foreground">
                {option.meta}
              </span>
            </button>
          ))}
        </div>
        {form.hasAdvance && form.advance === 'other' ? (
          <CommonInputText
            id="custom-advance"
            type="number"
            min={MIN_CUSTOM_ADVANCE}
            max={100}
            label={POST_LOAD_COPY.customAdvanceLabel}
            wrapperClassName="max-w-[200px]"
            value={form.customAdvance}
            onChange={(event) =>
              onChange({ customAdvance: event.target.value })
            }
          />
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <Label className="flex items-center gap-1">
          {POST_LOAD_COPY.balanceLabel}
          <span className="font-bold text-destructive" aria-hidden="true">
            *
          </span>
        </Label>
        <Segmented
          options={BALANCE_PAYERS}
          value={form.balancePaidBy}
          onChange={(balancePaidBy) => onChange({ balancePaidBy })}
          ariaLabel={POST_LOAD_COPY.balanceLabel}
        />
      </div>
    </StageSection>
  );
}
