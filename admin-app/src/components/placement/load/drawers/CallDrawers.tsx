'use client';

import * as React from 'react';
import { MessageCircle } from 'lucide-react';
import { toast } from 'sonner';

import { useLoadPage } from '@/components/placement/load/LoadPageContext';
import { pct } from '@/components/placement/load/LoadHeaderCard';
import {
  Field,
  Margin,
  PlAlert,
  PlButton,
  PlDrawer,
  Select,
  TextArea,
  TextInput,
  PL_MUTED,
} from '@/components/placement/ui/pl';
import {
  CALL_OUTCOMES,
  NOT_PICKED_UP_OUTCOMES,
} from '@/data/placement-v2-content';
import { getApiErrorMessage } from '@/lib/api/getApiErrorMessage';
import { rupees } from '@/lib/placement/clocks';
import { floorBlockOf } from '@/lib/placement/floor';
import {
  isBelowFloor,
  lowestPriceAllowed,
  marginPercent,
  marginTone,
} from '@/lib/placement/pricing';
import {
  useGetBrokersTableQuery,
  useLogPlacementCallMutation,
  useLogShipperCallMutation,
} from '@/store/api/placementApi';
import {
  formatTruckNumber,
  normalizeVehicleNumber,
  vehicleNumberError,
} from '@/lib/vehicle-number';
import type { CallParty, ShipperCallOutcome } from '@/types/placement-v2';

const CALL_BACK = [
  { value: '', label: 'No' },
  { value: '15', label: '15 min' },
  { value: '30', label: '30 min' },
  { value: '60', label: '1 h' },
];

const digits = (value: string) => value.replace(/[^\d]/g, '');

/** Up to ₹99,99,999: digits only, no leading zeros. */
const RATE_MAX_DIGITS = 7;
const NOTES_MAX = 1000;
const rateDigits = (value: string) =>
  digits(value).replace(/^0+/, '').slice(0, RATE_MAX_DIGITS);
/** "37800" → "37,800" (Indian grouping) for the input; empty stays empty. */
const groupRate = (value: string) =>
  value ? Number(value).toLocaleString('en-IN') : '';

/** Outcomes where the broker didn't talk rates, so the rate and truck fields are hidden. */
const NO_RATE_OUTCOMES = [...NOT_PICKED_UP_OUTCOMES, 'not_interested'];

/**
 * "Log a call" (ADM-PLC-021 / 022): who you spoke with, the broker, the outcome, the rate and truck
 * a broker gave (both required when he picked up and talked rates; saved as his bid, Vahan checks
 * the truck), what was discussed (optional) and a call back. The live line shows his previous rate, the margin at
 * the shipper's price and his new rank. "Shipper" switches to Log shipper call.
 */
export function LogCallDrawer({ partnerId }: { partnerId?: string }) {
  const { header, close, open } = useLoadPage();
  const { data: table } = useGetBrokersTableQuery(header.sourcingId);
  const accepted = header.status === 'memo_accepted';
  const [party, setParty] = React.useState<CallParty>('broker');
  const [broker, setBroker] = React.useState(partnerId ?? '');
  const [outcome, setOutcome] = React.useState('picked_up');
  const [rate, setRate] = React.useState('');
  const [truck, setTruck] = React.useState('');
  const [notes, setNotes] = React.useState('');
  const [callBack, setCallBack] = React.useState('');
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [logCall, { isLoading }] = useLogPlacementCallMutation();

  const rows = table?.rows ?? [];
  const row = rows.find((item) => item.partnerId === broker) ?? null;
  const value = Number(rate);
  const parties: { value: CallParty; label: string }[] = [
    { value: 'broker', label: 'Broker' },
    { value: 'shipper', label: 'Shipper' },
    { value: 'shipper_sales', label: 'Shipper sales' },
    { value: 'trucker_sales', label: 'Trucker sales' },
    ...(accepted ? [{ value: 'driver' as CallParty, label: 'Driver' }] : []),
  ];
  const outcomes = CALL_OUTCOMES[party] ?? CALL_OUTCOMES.broker;
  const isBroker = party === 'broker';
  const takesRate = isBroker && !NO_RATE_OUTCOMES.includes(outcome);

  const clearErrors = (...keys: string[]) =>
    setErrors((current) =>
      keys.some((key) => key in current)
        ? Object.fromEntries(
            Object.entries(current).filter(([key]) => !keys.includes(key))
          )
        : current
    );

  const live =
    takesRate && row && value > 0 && table
      ? {
          previous: row.bid?.rate ?? null,
          margin:
            table.shipperPrice !== null
              ? {
                  percent: marginPercent(table.shipperPrice, value),
                  tone: marginTone(table.shipperPrice, value, table.settings),
                }
              : null,
          rank:
            1 +
            rows.filter(
              (other) =>
                other.partnerId !== row.partnerId &&
                other.bid &&
                other.bid.rate < value
            ).length,
        }
      : null;

  const changeParty = (next: string) => {
    if (next === 'shipper') {
      open({ kind: 'shipper_call' });
      return;
    }
    setParty(next as CallParty);
    setOutcome(CALL_OUTCOMES[next as CallParty]?.[0]?.id ?? 'picked_up');
    setErrors({});
  };

  const changeOutcome = (next: string) => {
    setOutcome(next);
    clearErrors('rate', 'truck', 'notes');
  };

  const submit = async () => {
    const next: Record<string, string> = {};
    const trimmedNotes = notes.trim();
    const truckNumber = takesRate ? truck.trim() : '';
    if (isBroker && !broker) next.broker = 'Choose the broker';
    if (takesRate) {
      if (!rate) next.rate = 'Enter the rate he gave';
      else if (!(value > 0)) next.rate = 'Enter a rate above ₹0';
      const truckError = vehicleNumberError(truckNumber);
      if (truckError) next.truck = truckError;
    }
    if (trimmedNotes.length > NOTES_MAX)
      next.notes = `Keep it under ${NOTES_MAX.toLocaleString('en-IN')} characters`;
    setErrors(next);
    if (Object.keys(next).length) return;
    try {
      await logCall({
        sourcingId: header.sourcingId,
        body: {
          party,
          outcome,
          ...(isBroker ? { partnerId: broker } : {}),
          ...(takesRate && value > 0 ? { rate: value } : {}),
          ...(truckNumber
            ? { truckNumber: normalizeVehicleNumber(truckNumber) }
            : {}),
          ...(trimmedNotes ? { notes: trimmedNotes } : {}),
          ...(callBack ? { callBackMinutes: Number(callBack) } : {}),
        },
      }).unwrap();
      toast.success('Call logged');
      close();
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  };

  return (
    <PlDrawer
      open
      onClose={close}
      title="Log a call"
      sub={`ADM-PLC-021 · ${header.loadCode} · no dialler, call from your phone`}
      footer={
        <>
          <PlButton kind="ghost" onClick={close}>
            Cancel
          </PlButton>
          <PlButton
            kind="pri"
            isLoading={isLoading}
            onClick={() => void submit()}
          >
            Save call
          </PlButton>
        </>
      }
    >
      <Field label="Spoke with" required>
        <Select value={party} onChange={changeParty} options={parties} />
      </Field>
      {isBroker ? (
        <Field label="Broker" error={errors.broker}>
          <Select
            value={broker}
            onChange={(next) => {
              setBroker(next);
              clearErrors('broker', 'truck');
            }}
            placeholder="Choose broker"
            options={rows.map((item) => ({
              value: item.partnerId,
              label: item.name,
            }))}
          />
        </Field>
      ) : null}
      <Field label="Outcome" required>
        <Select
          value={outcome}
          onChange={changeOutcome}
          options={outcomes.map((item) => ({
            value: item.id,
            label: item.label,
          }))}
        />
      </Field>
      {takesRate ? (
        <div className="mt-4 grid grid-cols-2 items-start gap-3">
          <Field
            label="Rate (₹)"
            htmlFor="lc-r"
            className="mt-0"
            required
            error={errors.rate}
            hint="Saved as his bid. No WhatsApp goes to him; he gave it on the call."
          >
            <TextInput
              id="lc-r"
              inputMode="numeric"
              placeholder="e.g. 37,800"
              value={groupRate(rate)}
              onChange={(event) => {
                setRate(rateDigits(event.target.value));
                clearErrors('rate');
              }}
            />
          </Field>
          <Field
            label="Truck number"
            htmlFor="lc-t"
            className="mt-0"
            required
            error={errors.truck}
            hint="Vahan checks it on save."
          >
            <TextInput
              id="lc-t"
              placeholder="e.g. PB11 AB 1234"
              autoCapitalize="characters"
              autoComplete="off"
              spellCheck={false}
              value={truck}
              onChange={(event) => {
                setTruck(formatTruckNumber(event.target.value));
                clearErrors('truck');
              }}
              onBlur={() => {
                if (truck && vehicleNumberError(truck))
                  setErrors((current) => ({
                    ...current,
                    truck: vehicleNumberError(truck) as string,
                  }));
              }}
            />
          </Field>
        </div>
      ) : null}
      {live ? (
        <div className={`${PL_MUTED} mt-2`}>
          Previous {live.previous !== null ? rupees(live.previous) : 'none'} ·
          margin at shipper price{' '}
          {live.margin ? (
            <Margin percent={live.margin.percent} tone={live.margin.tone} />
          ) : (
            '—'
          )}{' '}
          · new rank P{live.rank}
        </div>
      ) : null}
      <Field label="What was discussed" error={errors.notes}>
        <TextArea
          placeholder="Truck position, rate, driver, timing"
          value={notes}
          maxLength={NOTES_MAX}
          onChange={(event) => {
            setNotes(event.target.value);
            clearErrors('notes');
          }}
        />
        <div className={`${PL_MUTED} mt-1 text-right text-[12px]`}>
          {notes.length.toLocaleString('en-IN')}/
          {NOTES_MAX.toLocaleString('en-IN')}
        </div>
      </Field>
      <Field label="Call back">
        <Select value={callBack} onChange={setCallBack} options={CALL_BACK} />
      </Field>
    </PlDrawer>
  );
}

const SHIPPER_OUTCOMES: { value: ShipperCallOutcome; label: string }[] = [
  { value: 'revised_rate', label: 'Accepted at a revised rate' },
  { value: 'accepted_our_bid', label: 'Accepted our bid' },
  { value: 'rejected_our_bid', label: 'Rejected our bid' },
  { value: 'no_change', label: 'No change' },
  { value: 'no_answer', label: 'No answer' },
];

/**
 * "Log shipper call" (ADM-PLC-021, shipper): the outcome, the agreed rate for "Accepted at a revised
 * rate" (checked against the floor as you type — below it goes to Super Admin first), and what was
 * said. Recording his acceptance sends LS_N_0068 to him and LS_N_0107 to the broker.
 */
export function ShipperCallDrawer() {
  const { header, close, open, openTab } = useLoadPage();
  const [outcome, setOutcome] = React.useState<ShipperCallOutcome | ''>('');
  const [rate, setRate] = React.useState('');
  const [notes, setNotes] = React.useState('');
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [logCall, { isLoading }] = useLogShipperCallMutation();
  const pricing =
    header.pricing.stage === 'with_shipper' ? header.pricing : null;
  const brokerRate = pricing?.brokerRate ?? null;
  const value = Number(rate);
  const below =
    brokerRate !== null && value > 0
      ? isBelowFloor(value, brokerRate, header.settings)
      : false;
  const contact = header.shipper.contact;

  const submit = async () => {
    const next: Record<string, string> = {};
    if (!outcome) next.outcome = 'Choose the outcome';
    if (outcome === 'revised_rate' && !(value > 0))
      next.rate = 'Enter the agreed rate';
    if (outcome !== 'no_answer' && !notes.trim())
      next.notes = 'Say what was said';
    setErrors(next);
    if (Object.keys(next).length || !outcome) return;
    if (outcome === 'revised_rate' && below && brokerRate !== null) {
      open({
        kind: 'floor',
        price: value,
        brokerRate,
        floorKind: 'call_rate',
      });
      return;
    }
    try {
      await logCall({
        sourcingId: header.sourcingId,
        body: {
          outcome,
          ...(outcome === 'revised_rate' ? { rate: value } : {}),
          ...(notes.trim() ? { notes: notes.trim() } : {}),
          ...(contact?.name ? { contactName: contact.name } : {}),
          ...(contact?.phone ? { phone: contact.phone } : {}),
        },
      }).unwrap();
      toast.success('Shipper call logged');
      close();
      if (outcome === 'revised_rate' || outcome === 'accepted_our_bid') {
        openTab('truck_and_driver');
      } else if (outcome === 'rejected_our_bid') {
        openTab('brokers_and_bids');
      }
    } catch (error) {
      const block = floorBlockOf(error);
      if (block && brokerRate !== null && value > 0) {
        open({
          kind: 'floor',
          price: value,
          brokerRate,
          floorKind: 'call_rate',
        });
      } else {
        toast.error(getApiErrorMessage(error));
      }
    }
  };

  return (
    <PlDrawer
      open
      onClose={close}
      title="Log shipper call"
      sub={`ADM-PLC-021 · ${[contact?.name, contact?.phone].filter(Boolean).join(' · ') || header.shipper.name}`}
      footer={
        <>
          <PlButton kind="ghost" onClick={close}>
            Cancel
          </PlButton>
          <PlButton
            kind="pri"
            isLoading={isLoading}
            onClick={() => void submit()}
          >
            Save call
          </PlButton>
        </>
      }
    >
      <Field label="Outcome" required error={errors.outcome}>
        <Select
          value={outcome}
          onChange={(next) => setOutcome(next as ShipperCallOutcome)}
          placeholder="Choose the outcome"
          options={SHIPPER_OUTCOMES}
        />
      </Field>
      <Field
        label="Agreed rate (₹)"
        htmlFor="sc-r"
        error={errors.rate}
        hint="Only for Accepted at a revised rate. Checked against the floor as you type."
      >
        <TextInput
          id="sc-r"
          inputMode="numeric"
          placeholder={
            pricing?.loadsmartBid ? String(pricing.loadsmartBid) : ''
          }
          value={rate}
          onChange={(event) => setRate(digits(event.target.value))}
        />
      </Field>
      {brokerRate !== null && value > 0 ? (
        <div className={`${PL_MUTED} mt-2`}>
          Margin at {rupees(value)}:{' '}
          <Margin
            percent={marginPercent(value, brokerRate)}
            tone={marginTone(value, brokerRate, header.settings)}
          />
          {below
            ? ` · below the floor; this goes to Super Admin. Lowest allowed ${rupees(
                lowestPriceAllowed(brokerRate, header.settings)
              )}`
            : ` · floor ${pct(header.settings.marginFloorPercent)}`}
        </div>
      ) : null}
      <Field label="What was said" required error={errors.notes}>
        <TextArea
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
        />
      </Field>
      <PlAlert tone="blue" icon={<MessageCircle />} className="mt-4">
        Recording his acceptance sends LS_N_0068 to him in app (Bid accepted,
        load memo next) and LS_N_0107 to the broker. A revised rate also sends
        LS_N_0137 with Not confirmed by me. If he wants it in writing first, use
        Send revised bid instead: that goes as a new LS_N_0067.
      </PlAlert>
    </PlDrawer>
  );
}
