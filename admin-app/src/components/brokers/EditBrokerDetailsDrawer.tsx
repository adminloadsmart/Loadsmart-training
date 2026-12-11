'use client';

import * as React from 'react';
import { Plus, X } from 'lucide-react';
import { toast } from 'sonner';

import { CommonButton } from '@/components/admin/ui/CommonButton';
import { CommonDropdown } from '@/components/admin/ui/CommonDropdown';
import { CommonFormField } from '@/components/admin/ui/CommonFormField';
import { CommonInputText } from '@/components/admin/ui/CommonInputText';
import { CommonSideDrawer } from '@/components/admin/ui/CommonSideDrawer';
import { CommonTextarea } from '@/components/admin/ui/CommonTextarea';
import { TruckStepper } from '@/components/post-as-shipper/load-form/TruckStepper';
import { TRUCK_BODY_LABELS } from '@/data/post-load-form-content';
import { getApiErrorMessage } from '@/lib/api/getApiErrorMessage';
import { useUpdateBrokerMutation } from '@/store/api/loadsmartOpsApi';
import type { TruckLine } from '@/types/components/post-load-form';
import type {
  BrokerDetail,
  BrokerLanePair,
  BrokerTruckType,
  UpdateBrokerBody,
} from '@/types/loadsmart-ops';

type Props = {
  broker: BrokerDetail;
  open: boolean;
  onClose: () => void;
};

type Form = {
  contactName: string;
  phone: string;
  isOnWhatsapp: boolean;
  aadhaarLinkedToPan: boolean;
  laneOrigin: string;
  laneDestinations: string;
  truckerSalesName: string;
  truckerSalesPhone: string;
  advance: string;
  noteForPlacement: string;
  preferredLanes: BrokerLanePair[];
  /** Truck types picked like a transporter's; a line still being picked has empty steps. */
  truckTypes: TruckLine[];
};

const DEFAULT_ADVANCE = 'default';
const SELECT_CLASS =
  'rounded-xl border border-border bg-card px-3 py-2.5 text-[13px] outline-none';

const toForm = (b: BrokerDetail): Form => ({
  contactName: b.contactName,
  phone: b.phone,
  isOnWhatsapp: b.isOnWhatsapp,
  aadhaarLinkedToPan: b.aadhaarLinkedToPan,
  laneOrigin: b.lane.origin,
  laneDestinations: b.lane.destinations.join(', '),
  truckerSalesName: b.added.truckerSalesName ?? '',
  truckerSalesPhone: b.added.truckerSalesPhone ?? '',
  advance:
    b.added.advancePercent === null
      ? DEFAULT_ADVANCE
      : String(b.added.advancePercent),
  noteForPlacement: b.added.noteForPlacement ?? '',
  preferredLanes: b.added.preferredLanes,
  truckTypes: (b.truckTypes ?? []).map((t, index) => ({
    id: `saved-${index}`,
    body: t.bodyType,
    capacityTons: String(t.capacityTons),
    lengthFt: t.lengthFt,
  })),
});

const newTruckLine = (): TruckLine => ({
  id: `new-${Date.now()}`,
  body: '',
  capacityTons: '',
  lengthFt: '',
});
const complete = (line: TruckLine) =>
  Boolean(line.body && line.capacityTons && line.lengthFt);
/** The common format used everywhere: "Open · 6 T · 24 ft". */
const truckLabel = (line: TruckLine) =>
  line.body
    ? `${TRUCK_BODY_LABELS[line.body]} · ${Number(line.capacityTons)} T · ${line.lengthFt} ft`
    : '';
const toPicks = (lines: TruckLine[]): BrokerTruckType[] =>
  lines.filter(complete).map((line) => ({
    bodyType: line.body as BrokerTruckType['bodyType'],
    capacityTons: Number(line.capacityTons),
    lengthFt: line.lengthFt,
  }));

const splitList = (text: string) =>
  text
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
const digits = (text: string) => text.replace(/\D/g, '');
const same = (a: unknown, b: unknown) =>
  JSON.stringify(a) === JSON.stringify(b);

function validate(form: Form) {
  const errors: Partial<Record<keyof Form, string>> = {};
  if (!form.contactName.trim()) errors.contactName = 'Enter the contact name.';
  if (!/^\d{10}$/.test(digits(form.phone)))
    errors.phone = 'Enter a 10-digit mobile number.';
  if (!form.laneOrigin.trim())
    errors.laneOrigin = 'Enter where the lane starts.';
  if (splitList(form.laneDestinations).length === 0)
    errors.laneDestinations = 'Add at least one destination.';
  if (
    form.truckerSalesPhone.trim() &&
    !/^\d{10}$/.test(digits(form.truckerSalesPhone))
  )
    errors.truckerSalesPhone = 'Enter a 10-digit mobile number.';
  if (form.preferredLanes.some((l) => !l.fromCity.trim() || !l.toCity.trim()))
    errors.preferredLanes = 'Fill both cities, or remove the lane.';
  if (form.truckTypes.some((line) => !complete(line)))
    errors.truckTypes = 'Finish the truck type, or remove it.';
  const keys = toPicks(form.truckTypes).map(
    (t) => `${t.bodyType}|${t.capacityTons}|${t.lengthFt}`
  );
  if (new Set(keys).size !== keys.length)
    errors.truckTypes = 'The same truck type is listed twice.';
  return errors;
}

/** Only what changed, so an unchanged advance % doesn't need Super Admin. */
function changes(form: Form, b: BrokerDetail): UpdateBrokerBody {
  const body: UpdateBrokerBody = {};
  const contactName = form.contactName.trim();
  if (contactName !== b.contactName) body.contactName = contactName;
  const phone = digits(form.phone);
  if (phone !== digits(b.phone)) body.phone = phone;
  if (form.isOnWhatsapp !== b.isOnWhatsapp)
    body.isOnWhatsapp = form.isOnWhatsapp;
  if (form.aadhaarLinkedToPan !== b.aadhaarLinkedToPan)
    body.aadhaarLinkedToPan = form.aadhaarLinkedToPan;

  const claimedLane = {
    origin: form.laneOrigin.trim(),
    destinations: splitList(form.laneDestinations),
  };
  if (
    !same(claimedLane, {
      origin: b.lane.origin,
      destinations: b.lane.destinations,
    })
  )
    body.claimedLane = claimedLane;

  const salesName = form.truckerSalesName.trim() || null;
  if (salesName !== b.added.truckerSalesName) body.truckerSalesName = salesName;
  const salesPhone = digits(form.truckerSalesPhone) || null;
  if (salesPhone !== b.added.truckerSalesPhone)
    body.truckerSalesPhone = salesPhone;

  const advance =
    form.advance === DEFAULT_ADVANCE ? null : Number(form.advance);
  if (advance !== b.added.advancePercent) body.advancePercent = advance;

  const note = form.noteForPlacement.trim() || null;
  if (note !== b.added.noteForPlacement) body.noteForPlacement = note;

  const lanes = form.preferredLanes.map((l) => ({
    fromCity: l.fromCity.trim(),
    toCity: l.toCity.trim(),
  }));
  if (!same(lanes, b.added.preferredLanes)) body.preferredLanes = lanes;

  const truckTypes = toPicks(form.truckTypes);
  if (!same(truckTypes, b.truckTypes ?? [])) body.truckTypes = truckTypes;
  return body;
}

export function EditBrokerDetailsDrawer({ broker, open, onClose }: Props) {
  const [updateBroker, { isLoading }] = useUpdateBrokerMutation();
  const [form, setForm] = React.useState<Form>(() => toForm(broker));
  const [errors, setErrors] = React.useState<
    Partial<Record<keyof Form, string>>
  >({});

  // Start from what is saved each time the drawer opens.
  const [wasOpen, setWasOpen] = React.useState(false);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setForm(toForm(broker));
      setErrors({});
    }
  }

  const set = <K extends keyof Form>(key: K, value: Form[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const setLane = (index: number, patch: Partial<BrokerLanePair>) =>
    set(
      'preferredLanes',
      form.preferredLanes.map((l, i) => (i === index ? { ...l, ...patch } : l))
    );

  const setTruck = (index: number, patch: Partial<TruckLine>) =>
    set(
      'truckTypes',
      form.truckTypes.map((l, i) => (i === index ? { ...l, ...patch } : l))
    );

  const submit = async () => {
    const nextErrors = validate(form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const body = changes(form, broker);
    if (Object.keys(body).length === 0) {
      onClose();
      return;
    }
    try {
      await updateBroker({ brokerId: broker.id, body }).unwrap();
      toast.success('Broker details saved');
      onClose();
    } catch (error) {
      toast.error('Could not save the broker', {
        description: getApiErrorMessage(error),
      });
    }
  };

  const advanceOptions = [
    {
      value: DEFAULT_ADVANCE,
      label: `${broker.added.defaultAdvancePercent}% (Default)`,
    },
    ...['85', '80']
      .concat(
        broker.added.advancePercent !== null &&
          !['85', '80'].includes(String(broker.added.advancePercent))
          ? [String(broker.added.advancePercent)]
          : []
      )
      .map((v) => ({ value: v, label: `${v}%` })),
  ];

  const sectionTitle =
    'text-[12.5px] font-semibold uppercase tracking-[0.08em] text-muted-foreground';

  return (
    <CommonSideDrawer
      open={open}
      onClose={onClose}
      title="Edit broker details"
      description="Identity and bank details stay as verified at onboarding."
      footer={
        <div className="flex w-full justify-end gap-2">
          <CommonButton label="Cancel" variant="outline" onClick={onClose} />
          <CommonButton
            label={isLoading ? 'Saving…' : 'Save details'}
            onClick={submit}
            disabled={isLoading}
          />
        </div>
      }
    >
      <div className="flex flex-col gap-5 px-5 pb-5">
        <div className={sectionTitle}>Contact</div>
        <CommonInputText
          id="broker-contact"
          label="Contact name"
          required
          maxLength={150}
          value={form.contactName}
          error={errors.contactName}
          onChange={(e) => set('contactName', e.target.value)}
        />
        <CommonInputText
          id="broker-phone"
          label="Phone"
          required
          inputMode="numeric"
          value={form.phone}
          error={errors.phone}
          onChange={(e) => set('phone', e.target.value)}
        />
        <label className="flex items-center gap-2 text-[13px]">
          <input
            type="checkbox"
            checked={form.isOnWhatsapp}
            onChange={(e) => set('isOnWhatsapp', e.target.checked)}
          />
          On WhatsApp
        </label>

        <label className="flex items-center gap-2 text-[13px]">
          <input
            type="checkbox"
            checked={form.aadhaarLinkedToPan}
            onChange={(e) => set('aadhaarLinkedToPan', e.target.checked)}
          />
          PAN linked to Aadhaar (20% TDS when it is not)
        </label>

        <div className={`${sectionTitle} border-t border-border pt-5`}>
          Claimed lane
        </div>
        <CommonInputText
          id="broker-lane-origin"
          label="From"
          required
          maxLength={100}
          value={form.laneOrigin}
          error={errors.laneOrigin}
          onChange={(e) => set('laneOrigin', e.target.value)}
        />
        <CommonInputText
          id="broker-lane-destinations"
          label="To (comma-separated)"
          required
          placeholder="Punjab, Delhi NCR"
          value={form.laneDestinations}
          error={errors.laneDestinations}
          onChange={(e) => set('laneDestinations', e.target.value)}
        />

        <div className={`${sectionTitle} border-t border-border pt-5`}>
          Truck types they source
        </div>
        <CommonFormField
          label="Body · tonnes · length"
          error={errors.truckTypes}
        >
          <div className="flex flex-col gap-3">
            {form.truckTypes.map((line, index) => (
              <div key={line.id} className="flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  {complete(line) && line.id.startsWith('saved-') ? (
                    <span className="inline-flex rounded-lg bg-muted px-3 py-2 text-[13px]">
                      {truckLabel(line)}
                    </span>
                  ) : (
                    <TruckStepper
                      line={line}
                      optionsSource="broker"
                      onChange={(patch) => setTruck(index, patch)}
                    />
                  )}
                </div>
                <button
                  type="button"
                  aria-label="Remove truck type"
                  onClick={() =>
                    set(
                      'truckTypes',
                      form.truckTypes.filter((_, i) => i !== index)
                    )
                  }
                  className="rounded-lg p-2 text-muted-foreground hover:bg-muted"
                >
                  <X className="size-4" />
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() =>
                set('truckTypes', [...form.truckTypes, newTruckLine()])
              }
              className="inline-flex w-fit items-center gap-1.5 text-[13px] font-medium text-primary"
            >
              <Plus className="size-4" />
              Add truck type
            </button>
          </div>
        </CommonFormField>

        <div className={`${sectionTitle} border-t border-border pt-5`}>
          Added by Loadsmart
        </div>
        <div className="grid grid-cols-2 gap-3">
          <CommonInputText
            id="broker-sales-name"
            label="Trucker salesperson"
            maxLength={150}
            value={form.truckerSalesName}
            onChange={(e) => set('truckerSalesName', e.target.value)}
          />
          <CommonInputText
            id="broker-sales-phone"
            label="Salesperson phone"
            inputMode="numeric"
            value={form.truckerSalesPhone}
            error={errors.truckerSalesPhone}
            onChange={(e) => set('truckerSalesPhone', e.target.value)}
          />
        </div>
        <CommonFormField
          label="Carrier advance terms"
          hint="85% or 80% requires Super Admin approval"
        >
          <CommonDropdown
            value={form.advance}
            onValueChange={(v) => set('advance', v)}
            options={advanceOptions}
            ariaLabel="Carrier advance terms"
          />
        </CommonFormField>
        <CommonFormField label="Preferred lanes" error={errors.preferredLanes}>
          <div className="flex flex-col gap-2">
            {form.preferredLanes.map((lane, index) => (
              <div key={index} className="flex items-center gap-2">
                <input
                  value={lane.fromCity}
                  placeholder="From"
                  aria-label="From"
                  maxLength={100}
                  onChange={(e) => setLane(index, { fromCity: e.target.value })}
                  className={`${SELECT_CLASS} w-full`}
                />
                <span className="text-muted-foreground">→</span>
                <input
                  value={lane.toCity}
                  placeholder="To"
                  aria-label="To"
                  maxLength={100}
                  onChange={(e) => setLane(index, { toCity: e.target.value })}
                  className={`${SELECT_CLASS} w-full`}
                />
                <button
                  type="button"
                  aria-label="Remove lane"
                  onClick={() =>
                    set(
                      'preferredLanes',
                      form.preferredLanes.filter((_, i) => i !== index)
                    )
                  }
                  className="rounded-lg p-2 text-muted-foreground hover:bg-muted"
                >
                  <X className="size-4" />
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() =>
                set('preferredLanes', [
                  ...form.preferredLanes,
                  { fromCity: '', toCity: '' },
                ])
              }
              className="inline-flex w-fit items-center gap-1.5 text-[13px] font-medium text-primary"
            >
              <Plus className="size-4" />
              Add lane
            </button>
          </div>
        </CommonFormField>
        <CommonFormField label="Placement note" htmlFor="broker-note">
          <CommonTextarea
            id="broker-note"
            rows={4}
            maxLength={1000}
            value={form.noteForPlacement}
            onChange={(e) => set('noteForPlacement', e.target.value)}
          />
        </CommonFormField>
      </div>
    </CommonSideDrawer>
  );
}
