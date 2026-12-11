'use client';

import * as React from 'react';
import { run, send, upload } from '@/components/receivables/model/api';
import { arApi } from '@/store/api/arApi';
import { Paperclip } from 'lucide-react';

import { SHP, chase, tlabel } from '@/components/receivables/model/rules';
import type { Ticket } from '@/components/receivables/model/types';
import {
  TODAY,
  add,
  clock,
  fds,
  iso,
  pdate,
} from '@/components/receivables/model/util';
import {
  Cancel,
  Check,
  Drawer,
  G2,
  HSTACK,
  MUT,
  Note,
  STACK,
  SM,
  useForm,
} from '@/components/receivables/ui';
import { cn } from '@/lib/utils';

import { Button } from '@/components/receivables/ui-button';
import { CommonFormField } from '@/components/admin/ui/CommonFormField';
import { Input } from '@/components/admin/ui/Input';
import { CommonTextarea } from '@/components/admin/ui/CommonTextarea';
import { CommonDropdown } from '@/components/admin/ui/CommonDropdown';
import { opts } from '@/components/receivables/ui';
// Logs a call, email or message. Used in the Follow-ups tab and in its drawer.
export function FollowUpForm({
  t: ticket,
  preset,
}: {
  t: Ticket;
  preset: '' | 'adv';
}) {
  const form = useForm({
    m: preset === 'adv' ? 'Email' : 'Call',
    dt: iso(TODAY),
    tm: clock(),
    to: chase(ticket).name,
    note: preset === 'adv' ? 'Advance request sent from Gmail.' : '',
  });
  const [confirmedReceipt, setConfirmedReceipt] = React.useState(false);
  // Remounts the form once saved, so it is blank for the next one.
  const clear = () => {
    form.set('note')('');
    setConfirmedReceipt(false);
    setAttachment(null);
  };
  const [attachment, setAttachment] = React.useState<File | null>(null);
  const fileEl = React.useRef<HTMLInputElement>(null);
  const askReceipt = ticket.kind === 'B' && !!ticket.inv && !ticket.recv;

  const save = () => {
    const date = pdate(form.v.dt);
    const ok = form.check({
      to: form.v.to ? '' : 'Who did you speak to or email?',
      note: form.v.note ? '' : 'Write what was said or sent',
      dt: !date
        ? 'Enter the date'
        : date > TODAY
          ? 'Cannot be in the future'
          : '',
      tm:
        date && +date === +TODAY && form.v.tm > clock()
          ? 'Cannot be in the future'
          : '',
    });
    if (!ok || !date) return;
    const { m: method, to, note } = form.v;
    run(
      async () => {
        const attachmentFileKey = attachment
          ? await upload(attachment, 'loads/document')
          : undefined;
        if (preset === 'adv')
          await send(
            arApi.endpoints.logArAdvanceRequest.initiate({
              ticketId: ticket.id,
              body: { withWhom: to, note, attachmentFileKey },
            })
          );
        else
          await send(
            arApi.endpoints.addArFollowUp.initiate({
              ticketId: ticket.id,
              body: {
                mode: method === 'Call' ? 'call' : 'email',
                withWhom: to,
                note,
                attachmentFileKey,
                happenedAt: `${form.v.dt}T${form.v.tm || clock()}:00+05:30`,
              },
            })
          );
        if (confirmedReceipt)
          await send(
            arApi.endpoints.recordArInvoiceReceipt.initiate({
              ticketId: ticket.id,
              receiptDate: form.v.dt,
            })
          );
      },
      'Follow-up logged',
      clear
    );
  };

  return (
    <div className={STACK}>
      <div className="grid grid-cols-[1.1fr_1fr_0.9fr] gap-[14px]">
        <CommonFormField label="Method" required>
          <CommonDropdown
            options={opts(['Email', 'Call'])}
            {...form.select('m')}
          />
        </CommonFormField>
        <CommonFormField label="Date" required error={form.err.dt}>
          <Input type="date" max={iso(TODAY)} {...form.input('dt')} />
        </CommonFormField>
        <CommonFormField label="Time" error={form.err.tm}>
          <Input type="time" {...form.input('tm')} />
        </CommonFormField>
      </div>
      <CommonFormField label="Spoke to or sent to" required error={form.err.to}>
        <Input {...form.input('to')} />
      </CommonFormField>
      <CommonFormField
        label="What was said or sent"
        required
        error={form.err.note}
      >
        <CommonTextarea {...form.input('note')} />
      </CommonFormField>
      {askReceipt && (
        <Check checked={confirmedReceipt} onChange={setConfirmedReceipt}>
          Shipper confirmed they have received the invoice
        </Check>
      )}
      <div className={HSTACK}>
        <Button size="sm" onClick={save}>
          Log follow-up
        </Button>
        <Button
          variant="outline"
          size="xs"
          aria-label="Attach email or screenshot"
          onClick={() => fileEl.current?.click()}
        >
          <Paperclip /> Attach
        </Button>
        <input
          ref={fileEl}
          type="file"
          hidden
          accept=".pdf,.png,.jpg,.jpeg"
          onChange={(event) => setAttachment(event.target.files?.[0] ?? null)}
        />
        {attachment && (
          <span className={cn(SM, MUT)}>{attachment.name} attached</span>
        )}
      </div>
    </div>
  );
}

export function FollowUpDrawer({
  t: ticket,
  preset = '',
}: {
  t: Ticket;
  preset?: '' | 'adv';
}) {
  return (
    <Drawer
      title={preset === 'adv' ? 'Log advance request' : 'Log a follow-up'}
      foot={<Cancel />}
    >
      <Note kind="ctx">
        {tlabel(ticket)} · {SHP(ticket).name}
      </Note>
      <FollowUpForm t={ticket} preset={preset} />
    </Drawer>
  );
}

export function ReminderForm({ t: ticket }: { t: Ticket }) {
  const form = useForm({
    type: 'Call',
    on: iso(add(TODAY, 1)),
    tm: '11:00',
    to: chase(ticket).name,
    note: '',
  });
  const save = () => {
    const date = pdate(form.v.on);
    const ok = form.check({
      on: !date
        ? 'Pick a date'
        : date < TODAY
          ? 'Pick today or a later date'
          : '',
      to: form.v.to ? '' : 'Who should you contact?',
    });
    if (!ok || !date) return;
    const { type, tm, to, note } = form.v;
    run(
      () =>
        send(
          arApi.endpoints.addArReminder.initiate({
            ticketId: ticket.id,
            body: {
              remindOn: form.v.on,
              remindTime: tm,
              mode: type === 'Call' ? 'call' : 'email',
              toWhom: to,
              note: note || undefined,
            },
          })
        ),
      `Reminder set for ${fds(date)}, ${tm}`
    );
  };
  return (
    <>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(130px,1fr))] gap-[14px]">
        <CommonFormField label="Remind me to" required>
          <CommonDropdown
            options={opts(['Call', 'Email'])}
            {...form.select('type')}
          />
        </CommonFormField>
        <CommonFormField label="On" required error={form.err.on}>
          <Input type="date" {...form.input('on')} />
        </CommonFormField>
        <CommonFormField label="At">
          <Input type="time" step={300} {...form.input('tm')} />
        </CommonFormField>
      </div>
      <div className={cn(G2, 'mt-[12px]')}>
        <CommonFormField label="Person" required error={form.err.to}>
          <Input {...form.input('to')} />
        </CommonFormField>
        <CommonFormField label="Note (optional)">
          <Input placeholder="e.g. Ask for the UTR" {...form.input('note')} />
        </CommonFormField>
      </div>
      <div className="mt-[12px]">
        <Button size="xs" onClick={save}>
          Set reminder
        </Button>
      </div>
    </>
  );
}
