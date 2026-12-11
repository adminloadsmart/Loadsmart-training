'use client';

import * as React from 'react';
import { Hand, TriangleAlert } from 'lucide-react';
import { toast } from 'sonner';

import { useLoadPage } from '@/components/placement/load/LoadPageContext';
import {
  Field,
  KvGrid,
  Plate,
  PlAlert,
  PlButton,
  PlDrawer,
  RadioBoxes,
  Select,
  TextArea,
  TextInput,
  PL_MUTED,
} from '@/components/placement/ui/pl';
import { acceptForPurpose } from '@/data/upload-policies';
import { usePlacementLoadDetail } from '@/hooks/usePlacementLoadDetail';
import { usePresignedUpload } from '@/hooks/usePresignedUpload';
import { getApiErrorMessage } from '@/lib/api/getApiErrorMessage';
import { istDayOf } from '@/lib/date';
import { istTime, rupees } from '@/lib/placement/clocks';
import { useChangeTruckMutation } from '@/store/api/placementApi';
import type { TruckPapers } from '@/types/loadsmart-ops';
import type { ChangeTruckReason } from '@/types/placement-v2';

const MOBILE = /^[6-9]\d{9}$/;
const DL_NUMBER = /^[A-Z]{2}\d{13}$/;
const MIN_DRIVER_AGE = 18;
const SARATHI_PICKS = [
  { value: 'valid', label: 'DL valid' },
  { value: 'expired', label: 'DL expired' },
  { value: 'class', label: "Class doesn't fit" },
  { value: 'down', label: 'Sarathi down' },
] as const;
const VAHAN_PICKS = [
  { value: 'cleared', label: 'Cleared' },
  { value: 'insurance', label: 'Insurance expired' },
  { value: 'down', label: 'Vahan down' },
] as const;
/** Prototype-only result picks: three compact boxes a row. */
const PICKS =
  'grid-cols-3 [&>label]:min-h-0 [&>label]:gap-2 [&>label]:rounded-[10px] [&>label]:px-2.5 [&>label]:py-1.5 [&>label]:text-[13px] [&>label]:leading-tight';

// --- Enter / Edit driver ------------------------------------------------------------------------

/** "Enter driver" / "Edit driver": typed by Placement; Sarathi runs once the DL and date of birth
 *  are in. DL front and back photos are needed for a new driver and stay with Placement. */
export function DriverDrawer() {
  const { header, close, open } = useLoadPage();
  const { load, actions } = usePlacementLoadDetail(header.sourcingId);
  const { upload, isUploading } = usePresignedUpload();
  const existing = load?.truckDriver;
  const photosOnFile = Boolean(
    load?.memoDetail.licencePhotos.front && load?.memoDetail.licencePhotos.back
  );
  const [name, setName] = React.useState(existing?.driverName ?? '');
  const [mobile, setMobile] = React.useState(
    (existing?.driverPhone ?? '').replace(/\D/g, '').slice(-10)
  );
  const [licence, setLicence] = React.useState(existing?.licenceNumber ?? '');
  const [dob, setDob] = React.useState(existing?.dateOfBirth ?? '');
  const [front, setFront] = React.useState<File | null>(null);
  const [back, setBack] = React.useState<File | null>(null);
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [saving, setSaving] = React.useState(false);
  // Display only, as in the prototype; the real Sarathi answer comes from the API.
  const [sarathiPick, setSarathiPick] =
    React.useState<(typeof SARATHI_PICKS)[number]['value']>('valid');
  const editing = Boolean(existing?.driverName);

  const submit = async () => {
    const next: Record<string, string> = {};
    if (!name.trim()) next.name = 'Enter the driver name';
    if (!MOBILE.test(mobile)) next.mobile = 'Mobile should be 10 digits';
    if (!DL_NUMBER.test(licence.replace(/\s+/g, '').toUpperCase()))
      next.licence = 'Enter a valid DL number (e.g. KA0119850034761)';
    if (!dob) {
      next.dob = 'Enter the date of birth';
    } else {
      const birth = new Date(dob);
      const today = new Date();
      const minAge = new Date(
        today.getFullYear() - MIN_DRIVER_AGE,
        today.getMonth(),
        today.getDate()
      );
      if (birth > today) next.dob = 'Date of birth cannot be in the future';
      else if (birth > minAge)
        next.dob = `Driver must be at least ${MIN_DRIVER_AGE} years old`;
    }
    if (!photosOnFile && !front) next.front = 'Add the DL front photo';
    if (!photosOnFile && !back) next.back = 'Add the DL back photo';
    setErrors(next);
    if (Object.keys(next).length) return;
    setSaving(true);
    try {
      const [frontKey, backKey] = await Promise.all([
        front ? upload(front, 'masters/driver').then((file) => file.key) : null,
        back ? upload(back, 'masters/driver').then((file) => file.key) : null,
      ]);
      const result = await actions.nameDriver({
        driverName: name.trim(),
        driverMobile: mobile,
        licenceNumber: licence.replace(/\s+/g, '').toUpperCase(),
        dateOfBirth: dob,
        ...(frontKey ? { licenceFrontFileKey: frontKey } : {}),
        ...(backKey ? { licenceBackFileKey: backKey } : {}),
      });
      if (result.checks?.driver?.status === 'unavailable') {
        open({ kind: 'verify_dl_hand' });
      } else {
        close();
      }
    } catch (error) {
      if (error instanceof Error && !('data' in error))
        toast.error(error.message);
      // API errors are toasted by the hook.
    } finally {
      setSaving(false);
    }
  };

  return (
    <PlDrawer
      open
      onClose={close}
      title={editing ? 'Edit driver' : 'Enter driver'}
      sub="Typed by Placement · Sarathi runs once DL and date of birth are in"
      footer={
        <>
          <PlButton kind="ghost" onClick={close}>
            Cancel
          </PlButton>
          <PlButton
            kind="pri"
            isLoading={saving || isUploading}
            onClick={() => void submit()}
          >
            Verify on Sarathi
          </PlButton>
        </>
      }
    >
      <Field label="Driver name" required htmlFor="dr-n" error={errors.name}>
        <TextInput
          id="dr-n"
          value={name}
          maxLength={150}
          onChange={(event) => setName(event.target.value)}
        />
      </Field>
      <Field label="Mobile" required htmlFor="dr-m" error={errors.mobile}>
        <TextInput
          id="dr-m"
          type="tel"
          inputMode="numeric"
          placeholder="10 digits"
          value={mobile}
          onChange={(event) =>
            setMobile(event.target.value.replace(/\D/g, '').slice(0, 10))
          }
        />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field
          label="DL number"
          required
          htmlFor="dr-dl"
          error={errors.licence}
          className="mt-4 first:mt-4"
        >
          <TextInput
            id="dr-dl"
            value={licence}
            maxLength={15}
            placeholder="e.g. KA0119850034761"
            onChange={(event) =>
              setLicence(event.target.value.toUpperCase().replace(/\s+/g, ''))
            }
          />
        </Field>
        <Field
          label="Date of birth"
          required
          htmlFor="dr-dob"
          error={errors.dob}
          className="mt-4 first:mt-4"
        >
          <TextInput
            id="dr-dob"
            type="date"
            max={new Date().toISOString().slice(0, 10)}
            value={dob}
            onChange={(event) => setDob(event.target.value)}
          />
        </Field>
      </div>
      {photosOnFile ? (
        <p className={`${PL_MUTED} mt-3`}>
          DL front and back photos are on file. Upload new ones only for a
          different driver.
        </p>
      ) : null}
      <div className="grid grid-cols-2 gap-3">
        <Field
          label="DL front photo"
          required={!photosOnFile}
          htmlFor="dr-pf"
          error={errors.front}
          className="mt-4 first:mt-4"
        >
          <input
            id="dr-pf"
            type="file"
            accept={acceptForPurpose('masters/driver')}
            className="w-full text-[13px]"
            onChange={(event) => setFront(event.target.files?.[0] ?? null)}
          />
        </Field>
        <Field
          label="DL back photo"
          required={!photosOnFile}
          htmlFor="dr-pb"
          error={errors.back}
          className="mt-4"
        >
          <input
            id="dr-pb"
            type="file"
            accept={acceptForPurpose('masters/driver')}
            className="w-full text-[13px]"
            onChange={(event) => setBack(event.target.files?.[0] ?? null)}
          />
        </Field>
      </div>
      <p className={`${PL_MUTED} mt-1.5 text-[12.5px]`}>
        Both photos go on page 2 of the load memo. The memo can&apos;t go
        without them.
      </p>
      <div className="mt-4">
        <RadioBoxes
          name="dr-sarathi"
          className={PICKS}
          value={sarathiPick}
          onChange={setSarathiPick}
          options={SARATHI_PICKS}
        />
        <p className={`${PL_MUTED} mt-1.5 text-[12.5px]`}>
          Prototype only: picks what the government system returns.
        </p>
      </div>
    </PlDrawer>
  );
}

// --- Change truck ---------------------------------------------------------------------------------

const CHANGE_REASONS: { value: ChangeTruckReason; label: string }[] = [
  {
    value: 'broker_sending_different_truck',
    label: 'Broker is sending a different truck',
  },
  { value: 'wrong_number_entered', label: 'Wrong number was entered' },
  { value: 'truck_broke_down', label: 'Truck broke down before loading' },
  { value: 'truck_failed_vahan', label: 'Truck failed a Vahan check' },
  { value: 'other', label: 'Other' },
];

/** "Change truck": same broker, same rate. Vahan checks the new truck on save; a genuine failure
 *  blocks it; when Vahan is down, what you checked by hand clears it. With a memo out, a new version
 *  goes with the same expiry. */
export function ChangeTruckDrawer() {
  const { header, close, open } = useLoadPage();
  const { load } = usePlacementLoadDetail(header.sourcingId);
  const [reason, setReason] = React.useState<ChangeTruckReason | ''>('');
  const [note, setNote] = React.useState('');
  const [truck, setTruck] = React.useState('');
  const [driver, setDriver] = React.useState<'same' | 'new'>('same');
  const [vahanPick, setVahanPick] =
    React.useState<(typeof VAHAN_PICKS)[number]['value']>('cleared');
  const [byHand, setByHand] = React.useState('');
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [change, { isLoading }] = useChangeTruckMutation();
  const broker =
    header.partner?.name ?? load?.rateHandoff.broker?.name ?? 'The broker';
  const rate =
    header.pricing.stage === 'with_shipper' ? header.pricing.brokerRate : null;
  const memo = load?.memoDetail.document ?? null;
  const memoOut = memo?.status === 'sent';

  const submit = async () => {
    const next: Record<string, string> = {};
    if (!reason) next.reason = 'Choose a reason';
    if (reason === 'other' && !note.trim()) next.reason = 'Say why in the note';
    const number = truck.replace(/\s+/g, '').toUpperCase();
    if (!/^[A-Z0-9]{6,12}$/.test(number))
      next.truck = 'Enter the new truck number';
    setErrors(next);
    if (Object.keys(next).length || !reason) return;
    const fullNote = [note.trim(), byHand.trim()].filter(Boolean).join(' · ');
    try {
      const result = await change({
        sourcingId: header.sourcingId,
        reason,
        vehicleNumber: number,
        keepDriver: driver === 'same',
        ...(fullNote ? { note: fullNote } : {}),
      }).unwrap();
      const status = result.checks.truck?.status;
      if (status === 'failed') {
        setErrors({
          truck: `Vahan: ${result.checks.truck?.failures?.join('; ') || 'the truck failed'}. A genuine failure blocks this truck; ask the broker for another one.`,
        });
        return;
      }
      toast.success('Truck changed');
      // Vahan down: verifying by hand needs every paper's date, so it gets its own drawer.
      if (status === 'unavailable') {
        toast.warning(
          'Vahan is not responding. Verify the truck by hand to continue.'
        );
        open({ kind: 'verify_truck_hand' });
        return;
      }
      close();
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  };

  return (
    <PlDrawer
      open
      onClose={close}
      title="Change truck"
      sub={`Same broker, same rate · ${broker}${rate !== null ? ` · ${rupees(rate)}` : ''}`}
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
            Change truck
          </PlButton>
        </>
      }
    >
      <KvGrid
        columns={2}
        items={[
          {
            label: 'Current truck',
            value: load?.truckDriver.truckNumber ? (
              <Plate>{load.truckDriver.truckNumber}</Plate>
            ) : (
              '—'
            ),
          },
          { label: 'Rate', value: rupees(rate) },
        ]}
      />
      <Field label="Reason" required error={errors.reason} className="mt-4">
        <Select
          value={reason}
          onChange={(value) => setReason(value as ChangeTruckReason)}
          placeholder="Choose a reason"
          options={CHANGE_REASONS}
        />
      </Field>
      {reason === 'other' ? (
        <Field label="Note" required>
          <TextArea
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
        </Field>
      ) : null}
      <Field
        label="New truck number"
        required
        htmlFor="ct-n"
        error={errors.truck}
        hint="Vahan checks it on save; body type must match the load."
      >
        <TextInput
          id="ct-n"
          placeholder="e.g. PB10 KX 4410"
          value={truck}
          maxLength={15}
          onChange={(event) => setTruck(event.target.value.toUpperCase())}
        />
      </Field>
      <Field label="Driver" required>
        <Select
          value={driver}
          onChange={(value) => setDriver(value as 'same' | 'new')}
          options={[
            { value: 'same', label: 'Same driver' },
            { value: 'new', label: 'New driver with this truck' },
          ]}
        />
      </Field>
      <Field label="Vahan result (prototype)">
        <RadioBoxes
          name="ct-vahan"
          className={PICKS}
          value={vahanPick}
          onChange={setVahanPick}
          options={VAHAN_PICKS}
        />
      </Field>
      <Field label="If Vahan is down: what you checked by hand" htmlFor="ct-h">
        <TextArea
          id="ct-h"
          value={byHand}
          onChange={(event) => setByHand(event.target.value)}
        />
      </Field>
      {memoOut && memo ? (
        <PlAlert tone="amber" icon={<TriangleAlert />} className="mt-4">
          A memo is out. A new version goes to the shipper and the old one stops
          working. Expiry stays at {istTime(memo.expiresAt)}.
        </PlAlert>
      ) : null}
    </PlDrawer>
  );
}

// --- Verified by hand -----------------------------------------------------------------------------

/** The papers Vahan dates; verifying a truck by hand needs every one (any date, past or future). */
const TRUCK_PAPERS: { key: keyof TruckPapers; label: string }[] = [
  { key: 'rcValidTo', label: 'RC' },
  { key: 'fitnessValidTo', label: 'Fitness' },
  { key: 'insuranceValidTo', label: 'Insurance' },
  { key: 'pucValidTo', label: 'PUCC' },
  { key: 'permitValidTo', label: 'National permit' },
];

/** "Vahan / Sarathi is not responding — verify by hand to continue": the dates read off the papers
 *  (every truck paper, or the licence's validity) and a required note of what was checked. A
 *  genuine failure can't be cleared this way. */
export function VerifyByHandDrawer({
  subject,
}: {
  subject: 'truck' | 'licence';
}) {
  const { header, close } = useLoadPage();
  const { load, actions } = usePlacementLoadDetail(header.sourcingId);
  const truck = subject === 'truck';
  const checks = load?.memoDetail.checks;
  // Dates start from what Vahan / Sarathi last returned, read as IST days.
  const [papers, setPapers] = React.useState<TruckPapers>(() => {
    const initial: TruckPapers = {};
    for (const { key } of TRUCK_PAPERS) {
      const day = istDayOf(checks?.truck?.papers?.[key]);
      if (day) initial[key] = day;
    }
    return initial;
  });
  const [validUntil, setValidUntil] = React.useState(
    () => istDayOf(checks?.driver?.licence?.validUntil) ?? ''
  );
  const [note, setNote] = React.useState('');
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [saving, setSaving] = React.useState(false);

  const submit = async () => {
    const next: Record<string, string> = {};
    if (!note.trim()) next.note = 'Note what you checked';
    if (truck) {
      for (const { key } of TRUCK_PAPERS) {
        if (!papers[key]) next[key] = 'Enter the date';
      }
    } else if (!validUntil) {
      next.validUntil = 'Enter the date the licence is valid until';
    }
    setErrors(next);
    if (Object.keys(next).length) return;
    setSaving(true);
    try {
      if (truck) {
        await actions.verifyTruckManually({
          rcChecked: true,
          papers: papers as Required<TruckPapers>,
          note: note.trim(),
        });
      } else {
        await actions.verifyDriverManually({
          licenceChecked: true,
          validUntil,
          note: note.trim(),
        });
      }
      close();
    } catch {
      // Toasted by the hook.
    } finally {
      setSaving(false);
    }
  };

  return (
    <PlDrawer
      open
      onClose={close}
      title={truck ? 'Vahan is not responding' : 'Sarathi is not responding'}
      sub="Verify by hand to continue"
      footer={
        <>
          <PlButton kind="ghost" onClick={close}>
            Later
          </PlButton>
          <PlButton kind="pri" isLoading={saving} onClick={() => void submit()}>
            <Hand />
            Verified by hand
          </PlButton>
        </>
      }
    >
      <PlAlert tone="amber" icon={<TriangleAlert />}>
        The government system did not return a record.{' '}
        {truck
          ? 'Check the RC and the papers yourself, then note what you checked.'
          : 'Check the DL photo and licence class yourself, then note what you checked.'}
      </PlAlert>
      {truck ? (
        <div className="mt-4 grid grid-cols-1 gap-x-3 sm:grid-cols-2">
          {TRUCK_PAPERS.map(({ key, label }) => (
            <Field
              key={key}
              label={`${label} valid to`}
              required
              htmlFor={`vbh-${key}`}
              error={errors[key]}
              className="mt-4 first:mt-4"
            >
              <TextInput
                id={`vbh-${key}`}
                type="date"
                value={papers[key] ?? ''}
                onChange={(event) =>
                  setPapers((prev) => ({ ...prev, [key]: event.target.value }))
                }
              />
            </Field>
          ))}
        </div>
      ) : (
        <Field
          label="Licence valid until"
          required
          htmlFor="vbh-dl"
          error={errors.validUntil}
          className="mt-4"
        >
          <TextInput
            id="vbh-dl"
            type="date"
            value={validUntil}
            onChange={(event) => setValidUntil(event.target.value)}
          />
        </Field>
      )}
      <Field
        label="What you checked"
        required
        error={errors.note}
        className="mt-4"
      >
        <TextArea
          value={note}
          onChange={(event) => setNote(event.target.value)}
        />
      </Field>
    </PlDrawer>
  );
}
