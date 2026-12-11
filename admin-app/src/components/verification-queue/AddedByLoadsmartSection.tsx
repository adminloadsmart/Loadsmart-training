'use client';

import * as React from 'react';

import { CommonDropdown } from '@/components/admin/ui/CommonDropdown';
import { CommonInputText } from '@/components/admin/ui/CommonInputText';
import { CommonTabs } from '@/components/admin/ui/CommonTabs';
import { Label } from '@/components/admin/ui/Label';
import { Pip } from '@/components/admin/ui/Pip';
import { Textarea } from '@/components/ui/textarea';
import {
  ADDED_BY_LOADSMART_COPY as COPY,
  ADDED_BY_LOADSMART_DEFAULTS,
  BALANCE_DUE_OPTIONS,
  PHYSICAL_LR_OPTIONS,
  SHIPPER_ADVANCE_OPTIONS,
} from '@/data/verification-queue-ui';
import type {
  AddedByLoadsmartValues,
  PhysicalLrChoice,
} from '@/types/components/verification-queue';

const HINT_CLASS = 'text-[11.5px] text-muted-foreground';
const FIELD_CLASS = 'flex flex-col gap-1.5';

// Shipper terms Approval adds on top of onboarding. UI-first: the backend's
// /loadsmart/terms only stores margin and trucker advance today, so values
// stay local until it grows these fields.
export function AddedByLoadsmartSection() {
  const [values, setValues] = React.useState<AddedByLoadsmartValues>(
    ADDED_BY_LOADSMART_DEFAULTS
  );

  const set = <K extends keyof AddedByLoadsmartValues>(
    key: K,
    value: AddedByLoadsmartValues[K]
  ) => setValues((current) => ({ ...current, [key]: value }));

  return (
    <div className="rounded-xl border border-border bg-card p-4 shadow-sm sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-poppins text-[14px] font-bold leading-5 sm:text-[15px]">
          {COPY.title}
        </h3>
        <Pip label={COPY.badge} tone="blue" dot={false} highContrast />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className={FIELD_CLASS}>
          <Label htmlFor="abl-shipper-advance">{COPY.shipperAdvance}</Label>
          <CommonDropdown
            value={values.shipperAdvance}
            onValueChange={(value) => set('shipperAdvance', value)}
            options={SHIPPER_ADVANCE_OPTIONS}
            ariaLabel={COPY.shipperAdvance}
          />
          <span className={HINT_CLASS}>{COPY.shipperAdvanceHint}</span>
        </div>

        <div className={FIELD_CLASS}>
          <Label htmlFor="abl-balance-due">{COPY.balanceDue}</Label>
          <CommonDropdown
            value={values.balanceDue}
            onValueChange={(value) => set('balanceDue', value)}
            options={BALANCE_DUE_OPTIONS}
            ariaLabel={COPY.balanceDue}
          />
        </div>

        <div className={FIELD_CLASS}>
          <Label>{COPY.physicalLr}</Label>
          <CommonTabs
            items={PHYSICAL_LR_OPTIONS}
            activeId={values.physicalLr}
            onSelect={(id: PhysicalLrChoice) => set('physicalLr', id)}
            className="w-fit max-w-full overflow-x-auto"
          />
        </div>

        {values.physicalLr === 'yes' ? (
          <CommonInputText
            id="abl-lr-books"
            label={COPY.lrBooks}
            placeholder={COPY.lrBooksPlaceholder}
            value={values.lrBooks}
            onChange={(event) => set('lrBooks', event.target.value)}
            wrapperClassName="self-end"
          />
        ) : (
          <div className="hidden sm:block" aria-hidden="true" />
        )}

        <div className={FIELD_CLASS}>
          <CommonInputText
            id="abl-loading-charges"
            label={COPY.loadingCharges}
            placeholder={COPY.loadingChargesPlaceholder}
            value={values.loadingCharges}
            onChange={(event) => set('loadingCharges', event.target.value)}
          />
          <span className={HINT_CLASS}>{COPY.loadingChargesHint}</span>
        </div>

        <CommonInputText
          id="abl-unloading-charges"
          label={COPY.unloadingCharges}
          placeholder={COPY.unloadingChargesPlaceholder}
          value={values.unloadingCharges}
          onChange={(event) => set('unloadingCharges', event.target.value)}
          wrapperClassName="self-start"
        />

        <div className={`${FIELD_CLASS} sm:col-span-2`}>
          <Label htmlFor="abl-billing">{COPY.billingInstructions}</Label>
          <Textarea
            id="abl-billing"
            rows={3}
            placeholder={COPY.billingInstructionsPlaceholder}
            value={values.billingInstructions}
            onChange={(event) => set('billingInstructions', event.target.value)}
            className="bg-background"
          />
        </div>
      </div>
    </div>
  );
}
