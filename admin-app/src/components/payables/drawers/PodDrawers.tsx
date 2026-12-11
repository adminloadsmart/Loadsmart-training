'use client';

import * as React from 'react';
import { TODAY, type ApLoad } from '@/lib/payables/ap-data';
import {
  useClearApPodLostMutation,
  useMarkApPodLostMutation,
  useMarkApPodReceivedMutation,
  useSetApPodMethodMutation,
} from '@/store/api/payablesApi';
import { days, fmtD } from '@/lib/payables/ap-model';
import {
  ApDrawer,
  DatePick,
  Fld,
  Ic,
  Radios,
} from '@/components/payables/ui/ApUi';
import { useAp, useApRun } from '@/components/payables/ApStore';
import { ALERT, CARD, LAYOUT, STATEMENT } from '@/data/console-ui';
import { cn } from '@/lib/utils';
import { Cancel, Errs, hasErr } from '@/components/payables/drawers/shared';
import { CommonInputText } from '@/components/admin/ui/CommonInputText';
import { CommonButton } from '@/components/admin/ui/CommonButton';
import { CommonTextarea } from '@/components/admin/ui/CommonTextarea';

/* ---------- POD details ---------- */
export function PodForm({ load, isOpen }: { load: ApLoad; isOpen: boolean }) {
  const { closeAll, toast } = useAp();
  const [setPodMethod] = useSetApPodMethodMutation();
  const { run, busy } = useApRun();
  const pod = load.pod;
  const isEdit = !!pod.method;
  const [method, setMethod] = React.useState<'driver' | 'courier' | ''>(
    pod.method ?? ''
  );
  const [courier, setCourier] = React.useState(pod.courier);
  const [awb, setAwb] = React.useState(pod.awb);
  const [expected, setExpected] = React.useState(pod.expected);
  const [note, setNote] = React.useState(pod.note);
  const [fieldErrors, setFieldErrors] = React.useState<Errs>({});

  const save = () => {
    const errors: Errs = {};
    if (!method) errors.method = 'Choose how the POD is coming.';
    if (method === 'courier') {
      if (!courier.trim()) errors.courier = 'Enter the courier name.';
      const trimmedAwb = awb.trim();
      errors.awb = !trimmedAwb
        ? 'Enter the AWB number.'
        : !/^[A-Za-z0-9]{5,20}$/.test(trimmedAwb)
          ? 'AWB should be 5 to 20 letters or digits.'
          : undefined;
    }
    const expectedDate = expected;
    errors.expected = !expectedDate
      ? 'Enter the expected date.'
      : !isEdit && expectedDate < TODAY
        ? "Expected date can't be in the past."
        : expectedDate < load.podAt
          ? "Expected date can't be before the POD image date (" +
            fmtD(load.podAt) +
            ').'
          : undefined;
    setFieldErrors(errors);
    if (hasErr(errors) || !method) return;
    void run(
      () =>
        setPodMethod({
          loadId: load.id,
          body: {
            method,
            ...(method === 'courier'
              ? { courierName: courier.trim(), awb: awb.trim() }
              : {}),
            expectedOn: expectedDate,
            ...(note.trim() ? { note: note.trim() } : {}),
          },
        }).unwrap(),
      () => {
        closeAll();
        toast(
          isEdit ? 'POD details updated' : 'Moved to Original POD in transit'
        );
      }
    );
  };

  return (
    <ApDrawer
      open={isOpen}
      onClose={closeAll}
      title={isEdit ? 'Edit POD details' : 'Record POD details'}
      sub={`${load.lr} · driver ${load.driver.name}, ${load.driver.phone}`}
      foot={
        <>
          <Cancel />
          <CommonButton
            size="lg"
            label={isEdit ? 'Save changes' : 'Save POD details'}
            isLoading={busy}
            onClick={save}
          />
        </>
      }
    >
      <Fld
        id="lm"
        group
        req
        label="How is the original POD coming?"
        err={fieldErrors.method}
      >
        <Radios
          name="method"
          labelledBy="lm-lab"
          value={method}
          options={[
            ['driver', 'Driver bringing it'],
            ['courier', 'Courier'],
          ]}
          onChange={(value) => {
            setMethod(value);
            setFieldErrors((prev) => ({ ...prev, method: undefined }));
          }}
        />
      </Fld>
      {method === 'courier' ? (
        <div className={LAYOUT.twoColumns}>
          <div>
            <CommonInputText
              id="courier"
              label="Courier name"
              required
              error={fieldErrors.courier}
              list="couriers"
              autoComplete="off"
              value={courier}
              onChange={(e) => setCourier(e.target.value)}
            />
            <datalist id="couriers">
              <option>DTDC</option>
              <option>Blue Dart</option>
              <option>Professional Couriers</option>
              <option>Delhivery</option>
              <option>India Post</option>
            </datalist>
          </div>
          <CommonInputText
            id="awb"
            label="AWB or docket number"
            required
            error={fieldErrors.awb}
            autoComplete="off"
            value={awb}
            onChange={(e) => setAwb(e.target.value)}
          />
        </div>
      ) : null}
      <Fld
        id="expected"
        label="Expected at the Loadsmart office"
        req
        err={fieldErrors.expected}
      >
        <DatePick
          id="expected"
          label="Expected at the Loadsmart office"
          value={expected}
          min={isEdit ? load.podAt : TODAY}
          onChange={setExpected}
        />
      </Fld>
      <Fld id="podnote" label="Note">
        <CommonTextarea
          id="podnote"
          placeholder="What the driver said"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </Fld>
    </ApDrawer>
  );
}

/* ---------- received ---------- */
export function ReceivedForm({
  load,
  isOpen,
}: {
  load: ApLoad;
  isOpen: boolean;
}) {
  const { closeAll, toast } = useAp();
  const [markReceived] = useMarkApPodReceivedMutation();
  const { run, busy } = useApRun();
  const editing = !!load.pod.receivedOn;
  const [receivedOn, setReceivedOn] = React.useState(
    load.pod.receivedOn || TODAY
  );
  const [error, setError] = React.useState<string>();
  const daysInBucket = receivedOn
    ? Math.max(0, days(load.podAt, receivedOn))
    : 0;

  const save = () => {
    const nextError = !receivedOn
      ? 'Enter the date.'
      : receivedOn > TODAY
        ? "Date can't be in the future."
        : receivedOn < load.podAt
          ? "Date can't be before the POD image (" + fmtD(load.podAt) + ').'
          : undefined;
    setError(nextError);
    if (nextError) return;
    void run(
      () => markReceived({ loadId: load.id, receivedOn }).unwrap(),
      () => {
        closeAll();
        toast(
          editing ? 'Received date updated' : 'Moved to Original POD received'
        );
      }
    );
  };

  return (
    <ApDrawer
      open={isOpen}
      onClose={closeAll}
      title={editing ? 'Edit received date' : 'Mark original POD received'}
      sub={`${load.lr} · POD image ${fmtD(load.podAt)}`}
      foot={
        <>
          <Cancel />
          <CommonButton
            size="lg"
            label={editing ? 'Save date' : 'Mark received'}
            isLoading={busy}
            onClick={save}
          />
        </>
      }
    >
      {load.pod.lost ? (
        <div className={cn(ALERT.base, ALERT.blue)}>
          <Ic n="info" />
          <div>This clears the lost mark.</div>
        </div>
      ) : null}
      <Fld
        id="recv"
        label="Received at the office on"
        req
        hint="Back-date it if it was not updated on the day."
        err={error}
      >
        <DatePick
          id="recv"
          label="Received at the office on"
          value={receivedOn}
          max={TODAY}
          min={load.podAt}
          onChange={setReceivedOn}
        />
      </Fld>
      <div className={cn(CARD.summary, '!mt-[14.4px]')}>
        {receivedOn ? (
          <div className={STATEMENT.base}>
            <div className={STATEMENT.row}>
              <div className={LAYOUT.fill}>In bucket</div>
              <div className={STATEMENT.amount}>{daysInBucket} days</div>
            </div>
          </div>
        ) : null}
      </div>
      {load.originalPodShipper ? (
        <div className={cn(ALERT.base, ALERT.blue, '!mt-[12.6px] !mb-0')}>
          <Ic n="info" />
          <div>
            This shipper works on original POD. Receivables sends it on to the
            shipper.
          </div>
        </div>
      ) : null}
    </ApDrawer>
  );
}

/* ---------- lost ---------- */
export function LostForm({ load, isOpen }: { load: ApLoad; isOpen: boolean }) {
  const { closeAll, toast } = useAp();
  const [markLost] = useMarkApPodLostMutation();
  const [clearLost] = useClearApPodLostMutation();
  const { run, busy } = useApRun();
  const lost = load.pod.lost;
  const [lostBy, setLostBy] = React.useState<'Courier' | 'Driver' | ''>(
    (lost?.by as 'Courier' | 'Driver') ?? ''
  );
  const [lostOn, setLostOn] = React.useState(lost?.on || TODAY);
  const [note, setNote] = React.useState(lost?.note ?? '');
  const [fieldErrors, setFieldErrors] = React.useState<Errs>({});

  const save = () => {
    const errors: Errs = {
      lostby: lostBy ? undefined : 'Choose who lost it.',
      loston: !lostOn
        ? 'Enter the date.'
        : lostOn > TODAY
          ? "Date can't be in the future."
          : lostOn < load.podAt
            ? "Date can't be before the POD image."
            : undefined,
    };
    setFieldErrors(errors);
    if (hasErr(errors) || !lostBy) return;
    const editing = !!load.pod.lost;
    void run(
      () =>
        markLost({
          loadId: load.id,
          body: {
            lostBy: lostBy === 'Courier' ? 'courier' : 'driver',
            lostOn,
            ...(note.trim() ? { note: note.trim() } : {}),
          },
        }).unwrap(),
      () => {
        closeAll();
        toast(editing ? 'Lost POD details updated' : 'Moved to POD lost');
      }
    );
  };
  const unlost = () =>
    void run(
      () => clearLost({ loadId: load.id }).unwrap(),
      () => {
        closeAll();
        toast('Lost mark removed');
      }
    );

  return (
    <ApDrawer
      open={isOpen}
      onClose={closeAll}
      title={lost ? 'Edit lost POD' : 'Mark original POD lost'}
      sub={load.lr}
      foot={
        <>
          {lost ? (
            <CommonButton
              variant="ghost"
              size="lg"
              className="mr-auto"
              label="Remove lost mark"
              isLoading={busy}
              onClick={unlost}
            />
          ) : null}
          <Cancel />
          <CommonButton
            variant="destructive"
            size="lg"
            label={lost ? 'Save changes' : 'Mark lost'}
            isLoading={busy}
            onClick={save}
          />
        </>
      }
    >
      <Fld id="lb" group req label="Lost by" err={fieldErrors.lostby}>
        <Radios
          name="lostby"
          labelledBy="lb-lab"
          value={lostBy}
          options={[
            ['Courier', 'Courier'],
            ['Driver', 'Driver'],
          ]}
          onChange={setLostBy}
        />
      </Fld>
      <Fld id="loston" label="Found out on" req err={fieldErrors.loston}>
        <DatePick
          id="loston"
          label="Found out on"
          value={lostOn}
          max={TODAY}
          min={load.podAt}
          onChange={setLostOn}
        />
      </Fld>
      <Fld id="lostnote" label="Note">
        <CommonTextarea
          id="lostnote"
          placeholder="What the courier or driver said"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </Fld>
      <div className={cn(ALERT.base, ALERT.blue, '!mt-[14.4px] !mb-0')}>
        <Ic n="info" />
        <div>
          The balance can still be requested. Penalty and proof rules for lost
          PODs are on hold.
        </div>
      </div>
    </ApDrawer>
  );
}
