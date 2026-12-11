'use client';

import * as React from 'react';
import { toast } from 'sonner';

import {
  TrackingCancelButton,
  TrackingDrawer,
  TrackingField,
  TrackingPrimaryButton,
  TrackingRadioCards,
} from '@/components/tracking/ui/TrackingDrawer';
import { CALL_NOTES_MAX } from '@/data/tracking-detail';
import { getApiErrorMessage } from '@/lib/api/getApiErrorMessage';
import { useLogLoadCallMutation } from '@/store/api/loadsmartOpsApi';
import type { LogCallBody } from '@/types/loadsmart-ops';
import type { TrackingDrawerProps } from '@/types/components/tracking';
import { INPUT_CLASSES, LAYOUT, PHONE_INPUT } from '@/data/console-ui';
import { cn } from '@/lib/utils';

type Outcome = 'connected' | 'no_answer' | 'switched_off';

const sanitizePhone = (value: string) => value.replace(/\D/g, '').slice(0, 10);

const OUTCOMES: ReadonlyArray<{ value: Outcome; label: string }> = [
  { value: 'connected', label: 'Picked up' },
  { value: 'no_answer', label: 'Did not pick up' },
  { value: 'switched_off', label: 'Switched off' },
];

/** Log a call — who you spoke to, how it went and what was said; it goes into the load's call log. */
export function LogCallDrawer({ detail, open, onClose }: TrackingDrawerProps) {
  // Everyone Tracking calls, in the design's order — each option is always offered; the name and
  // number fill in when the load has them.
  const people = React.useMemo(() => {
    const byId = (id: string) =>
      detail.contacts.find((contact) => contact.id === id);
    const person = (
      value: string,
      label: string,
      api: LogCallBody['contact'],
      name?: string | null,
      phone?: string | null
    ) => ({
      value,
      label,
      name: name && name !== '—' ? name : '',
      phone: phone ?? '',
      api,
    });
    return [
      person(
        'driver',
        'Driver',
        'driver',
        byId('driver')?.name,
        byId('driver')?.phone
      ),
      person(
        'broker',
        'Broker',
        'broker',
        detail.load.broker !== '—' ? detail.load.broker : byId('broker')?.name,
        byId('broker')?.phone
      ),
      person(
        'shipper',
        'Shipper',
        'other',
        detail.shipperContact,
        detail.shipperPhone
      ),
      person(
        'loading-point',
        'Loading point',
        'other',
        byId('loading-point')?.name,
        byId('loading-point')?.phone
      ),
      person(
        'unloading-point',
        'Unloading point',
        'other',
        byId('unloading-point')?.name,
        byId('unloading-point')?.phone
      ),
      person(
        'shipper-sales',
        'Shipper sales',
        'other',
        byId('shipper-sales')?.name,
        byId('shipper-sales')?.phone
      ),
      person(
        'trucker-sales',
        'Trucker sales',
        'other',
        byId('trucker-sales')?.name,
        byId('trucker-sales')?.phone
      ),
    ];
  }, [detail]);

  const first = people[0];
  const [who, setWho] = React.useState(first?.value ?? 'driver');
  const [name, setName] = React.useState(first?.name ?? '');
  const [phone, setPhone] = React.useState(sanitizePhone(first?.phone ?? ''));
  const [outcome, setOutcome] = React.useState<Outcome | ''>('');
  const [note, setNote] = React.useState('');
  const [submitted, setSubmitted] = React.useState(false);
  const [logCall, { isLoading: isSaving }] = useLogLoadCallMutation();

  const phoneError = !submitted
    ? undefined
    : !phone
      ? 'Enter the number you called.'
      : phone.length !== 10
        ? 'Enter a 10 digit number.'
        : undefined;
  const outcomeError =
    submitted && !outcome ? 'Choose how the call went.' : undefined;

  const pick = (value: string) => {
    setWho(value);
    const person = people.find((item) => item.value === value);
    setName(person?.name ?? '');
    setPhone(sanitizePhone(person?.phone ?? ''));
  };

  const handleSave = async () => {
    setSubmitted(true);
    if (!outcome || phone.length !== 10) return;
    const person = people.find((item) => item.value === who);
    const label = person?.label ?? 'Contact';
    try {
      await logCall({
        loadId: detail.load.id,
        body: {
          contact: person?.api ?? 'other',
          outcome,
          phone,
          // Who it was goes in the note, since the API only knows driver / broker / other.
          note:
            [
              person?.api === 'other'
                ? `${label}${name ? ` · ${name}` : ''}`
                : '',
              note.trim(),
            ]
              .filter(Boolean)
              .join(': ')
              .slice(0, CALL_NOTES_MAX) || undefined,
        },
      }).unwrap();
      toast.success('Call logged');
      onClose();
    } catch (error) {
      toast.error('Could not log the call', {
        description: getApiErrorMessage(error),
      });
    }
  };

  return (
    <TrackingDrawer
      open={open}
      onClose={onClose}
      title="Log a call"
      subtitle={`${detail.elrNumber ?? detail.load.loadNo} · goes into the load's call log`}
      footer={
        <>
          <TrackingCancelButton onClick={onClose} />
          <TrackingPrimaryButton onClick={handleSave} disabled={isSaving}>
            {isSaving ? 'Saving…' : 'Save call'}
          </TrackingPrimaryButton>
        </>
      }
    >
      <TrackingField label="Spoke to" required>
        <TrackingRadioCards
          name="call-who"
          label="Spoke to"
          options={people.map(({ value, label }) => ({ value, label }))}
          value={who}
          onChange={pick}
        />
      </TrackingField>
      <div className={LAYOUT.twoColumns}>
        <TrackingField id="call-name" label="Name">
          <input
            id="call-name"
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            className={INPUT_CLASSES}
          />
        </TrackingField>
        <TrackingField
          id="call-phone"
          label="Phone"
          required
          error={phoneError}
        >
          <div className={PHONE_INPUT.wrap}>
            <span className={PHONE_INPUT.prefix}>+91</span>
            <input
              id="call-phone"
              type="tel"
              inputMode="numeric"
              maxLength={10}
              value={phone}
              onChange={(event) => setPhone(sanitizePhone(event.target.value))}
              aria-invalid={Boolean(phoneError)}
              className={cn(INPUT_CLASSES, 'min-w-0 flex-1')}
            />
          </div>
        </TrackingField>
      </div>
      <TrackingField label="Outcome" required error={outcomeError}>
        <TrackingRadioCards
          name="call-outcome"
          label="Outcome"
          options={OUTCOMES}
          value={outcome}
          onChange={setOutcome}
        />
      </TrackingField>
      <TrackingField
        id="call-note"
        label="What was discussed"
        hint="To change the truck's location or ETA, use Update location."
      >
        <textarea
          id="call-note"
          value={note}
          maxLength={CALL_NOTES_MAX}
          onChange={(event) => setNote(event.target.value)}
          placeholder="Location, ETA, documents, charges"
          className={INPUT_CLASSES}
        />
      </TrackingField>
    </TrackingDrawer>
  );
}
