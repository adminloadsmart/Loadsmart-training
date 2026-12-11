'use client';

import * as React from 'react';
import { TODAY, type ApLoad } from '@/lib/payables/ap-data';
import { useSaveApCallMutation } from '@/store/api/payablesApi';
import type { ApApiCallContact } from '@/types/ap-api';
import { ApDrawer, DatePick, Fld, Radios } from '@/components/payables/ui/ApUi';
import { useAp, useApRun } from '@/components/payables/ApStore';
import { LAYOUT } from '@/data/console-ui';
import { Cancel, Errs, hasErr } from '@/components/payables/drawers/shared';
import { CommonInputText } from '@/components/admin/ui/CommonInputText';
import { CommonButton } from '@/components/admin/ui/CommonButton';
import { CommonTextarea } from '@/components/admin/ui/CommonTextarea';

/* ---------- call log ---------- */
const OUTCOMES = ['Picked up', 'Did not pick up', 'Switched off'] as const;

type Outcome = (typeof OUTCOMES)[number];

export function CallForm({
  load,
  callId,
  isOpen,
}: {
  load: ApLoad;
  callId?: string;
  isOpen: boolean;
}) {
  const { closeAll, toast, setDetailTab } = useAp();
  const [saveCall] = useSaveApCallMutation();
  const { run, busy } = useApRun();
  const call = load.calls.find((c) => c.id === callId);
  const contactOptions: [string, string, string][] = [
    ['Driver', load.driver.name, load.driver.phone],
    ['Carrier', load.carrier.name, load.carrier.phone],
    ['Courier', '', ''],
    ['Shipper', load.shipper, ''],
    ['Other', '', ''],
  ];
  const [who, setWho] = React.useState(call ? call.who : 'Driver');
  const [name, setName] = React.useState(call ? call.name : load.driver.name);
  const [phone, setPhone] = React.useState(
    call ? call.phone : load.driver.phone
  );
  const [outcome, setOutcome] = React.useState<Outcome | ''>(
    (call?.outcome as Outcome) ?? ''
  );
  const [note, setNote] = React.useState(call?.note ?? '');
  const [follow, setFollow] = React.useState(call?.follow ?? '');
  const [fieldErrors, setFieldErrors] = React.useState<Errs>({});

  const save = () => {
    const trimmedPhone = phone.trim();
    const errors: Errs = {
      cout: outcome ? undefined : 'Choose how the call went.',
      cphone: !trimmedPhone
        ? 'Enter the number you called.'
        : trimmedPhone.replace(/\D/g, '').length < 10
          ? 'Enter a 10 digit number.'
          : undefined,
    };
    setFieldErrors(errors);
    if (hasErr(errors) || !outcome) return;
    void run(
      () =>
        saveCall({
          loadId: load.id,
          callId: call?.id,
          body: {
            contact: who.toLowerCase() as ApApiCallContact,
            outcome,
            phone: trimmedPhone,
            ...(name.trim() ? { name: name.trim() } : {}),
            ...(note.trim() ? { note: note.trim() } : {}),
            ...(follow ? { followUpOn: follow } : {}),
          },
        }).unwrap(),
      () => {
        setDetailTab('calls');
        closeAll();
        toast(call ? 'Call updated' : 'Call logged');
      }
    );
  };

  return (
    <ApDrawer
      open={isOpen}
      onClose={closeAll}
      title={call ? 'Edit call' : 'Log a call'}
      sub={load.lr}
      foot={
        <>
          <Cancel />
          <CommonButton
            size="lg"
            label={call ? 'Save changes' : 'Save call'}
            isLoading={busy}
            onClick={save}
          />
        </>
      }
    >
      <Fld id="cw" group req label="Spoke to">
        <Radios
          name="cwho"
          labelledBy="cw-lab"
          value={who}
          options={contactOptions.map(
            (option) => [option[0], option[0]] as const
          )}
          onChange={(value) => {
            const option = contactOptions.find((o) => o[0] === value);
            setWho(value);
            setName(option?.[1] ?? '');
            setPhone(option?.[2] ?? '');
          }}
        />
      </Fld>
      <div className={LAYOUT.twoColumns}>
        <CommonInputText
          id="cname"
          label="Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <CommonInputText
          id="cphone"
          label="Phone"
          required
          error={fieldErrors.cphone}
          type="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
        />
      </div>
      <Fld id="co" group req label="Outcome" err={fieldErrors.cout}>
        <Radios
          name="cout"
          labelledBy="co-lab"
          value={outcome}
          options={OUTCOMES.map((o) => [o, o] as const)}
          onChange={setOutcome}
        />
      </Fld>
      <Fld id="cnote" label="What was discussed">
        <CommonTextarea
          id="cnote"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </Fld>
      <Fld id="cfollow" label="Follow up on">
        <DatePick
          id="cfollow"
          label="Follow up on"
          value={follow}
          min={TODAY}
          clearable
          onChange={setFollow}
        />
      </Fld>
    </ApDrawer>
  );
}
