'use client';

import * as React from 'react';
import { run, send, upload } from '@/components/receivables/model/api';
import { arApi } from '@/store/api/arApi';
import type { ArCancelReason } from '@/types/ar-api';
import { invNoErr } from '@/components/receivables/model/ops';
import {
  outstanding,
  tlabel,
  mine,
} from '@/components/receivables/model/rules';
import { openFile } from '@/components/receivables/model/api';
import type { FollowUp, Ticket } from '@/components/receivables/model/types';
import { fd, INR, num } from '@/components/receivables/model/util';
import {
  Cancel,
  Drawer,
  FileInput,
  G2,
  Note,
  opts,
  useForm,
} from '@/components/receivables/ui';
import { Button } from '@/components/receivables/ui-button';
import { CommonFormField } from '@/components/admin/ui/CommonFormField';
import { Input } from '@/components/admin/ui/Input';
import { CommonTextarea } from '@/components/admin/ui/CommonTextarea';
import { CommonDropdown } from '@/components/admin/ui/CommonDropdown';
import { Save } from '@/components/receivables/drawers/ticket/Save';

export function WriteOffDrawer({ t: ticket }: { t: Ticket }) {
  const outstandingAmount = outstanding(ticket);
  const form = useForm({ r: '' });
  const save = () => {
    if (!form.check({ r: form.v.r ? '' : 'Give a reason' })) return;
    run(
      () =>
        send(
          arApi.endpoints.writeOffArTicket.initiate({
            ticketId: ticket.id,
            reason: form.v.r,
          })
        ),
      'Closed and written off'
    );
  };
  return (
    <Drawer
      title="Close and write off"
      foot={
        <>
          <Save onClick={save}>
            Close and write off {INR(outstandingAmount)}
          </Save>
          <Cancel />
        </>
      }
    >
      <Note kind="warn">
        This closes {tlabel(ticket)} as short. {INR(outstandingAmount)} will not
        be collected. It goes on the record with your name.
      </Note>
      <CommonFormField label="Reason" required error={form.err.r}>
        <CommonTextarea {...form.input('r')} />
      </CommonFormField>
    </Drawer>
  );
}

const CANCEL_REASONS: [string, string][] = [
  ['wrong_gstin', 'Wrong GSTIN'],
  ['shipper_disputes_charge', 'Shipper disputes a charge'],
  ['wrong_amount', 'Wrong amount'],
  ['wrong_bill_to', 'Wrong bill-to address'],
  ['other', 'Other'],
];

export function ReissueDrawer({ t: ticket }: { t: Ticket }) {
  const inv = ticket.inv!;
  const form = useForm({
    r: 'wrong_gstin',
    rm: '',
    no: '',
    amt: String(inv.amount),
  });
  const [file, setFile] = React.useState<File | null>(null);
  const save = () => {
    const invoiceNo = form.v.no.toUpperCase(),
      amount = num(form.v.amt);
    const ok = form.check({
      no: invNoErr(invoiceNo),
      rm: form.v.rm ? '' : 'Explain what was wrong',
      file: file ? '' : 'Choose the corrected PDF',
      amt: amount > 0 ? '' : 'Enter the balance to collect',
    });
    if (!ok) return;
    run(async () => {
      await send(
        arApi.endpoints.reissueArInvoice.initiate({
          ticketId: ticket.id,
          body: {
            reason: form.v.r as ArCancelReason,
            remark: form.v.rm,
            invoiceNumber: invoiceNo,
            amount,
            pdfFileKey: await upload(file!, 'loads/invoice'),
          },
        })
      );
      // The replacement is a draft until it is sent.
      await send(
        arApi.endpoints.sendArInvoice.initiate({ ticketId: ticket.id })
      );
    }, `${inv.no} cancelled, ${invoiceNo} sent`);
  };
  return (
    <Drawer
      title="Cancel and reissue invoice"
      foot={
        <>
          <Save onClick={save}>Cancel old and send corrected invoice</Save>
          <Cancel label="Keep current invoice" />
        </>
      }
    >
      <Note kind="ctx">
        {inv.no} · {INR(inv.amount)} · sent {fd(inv.sentOn)}
      </Note>
      <CommonFormField label="Reason" required>
        <CommonDropdown options={opts(CANCEL_REASONS)} {...form.select('r')} />
      </CommonFormField>
      <CommonFormField label="Remark" required error={form.err.rm}>
        <CommonTextarea {...form.input('rm')} />
      </CommonFormField>
      <CommonFormField
        label="Corrected Zoho invoice PDF"
        required
        error={form.err.file}
      >
        <FileInput accept=".pdf" onFile={setFile} bad={!!form.err.file} />
      </CommonFormField>
      <div className={G2}>
        <CommonFormField
          label="New invoice number"
          required
          error={form.err.no}
        >
          <Input
            placeholder="e.g. INV-000452"
            {...form.input('no')}
            className="uppercase"
          />
        </CommonFormField>
        <CommonFormField
          label="Balance to collect (₹)"
          required
          error={form.err.amt}
        >
          <Input inputMode="numeric" {...form.input('amt')} />
        </CommonFormField>
      </div>
      <Note className="text-[13px]">
        The old invoice stays in Documents marked Cancelled. The receipt date
        restarts on send, so the due and follow-up dates move. Follow-ups carry
        over.
      </Note>
    </Drawer>
  );
}

export function ReopenDrawer({ t: ticket }: { t: Ticket }) {
  const form = useForm({ r: '' });
  const closed = ticket.closed!;
  const save = () => {
    if (!form.check({ r: form.v.r ? '' : 'Give a reason' })) return;
    run(
      () =>
        send(
          arApi.endpoints.reopenArTicket.initiate({
            ticketId: ticket.id,
            reason: form.v.r,
          })
        ),
      'Ticket reopened'
    );
  };
  return (
    <Drawer
      title="Reopen ticket"
      foot={
        <>
          <Save onClick={save}>Reopen</Save>
          <Cancel />
        </>
      }
    >
      <Note kind="warn">
        {tlabel(ticket)} was closed by {closed.by} on {fd(closed.on)}. Reopening
        puts it back in{' '}
        {mine(ticket) ? 'your' : (ticket.owner ?? 'the unclaimed') + '’s'}{' '}
        queue.
      </Note>
      <CommonFormField label="Reason" required error={form.err.r}>
        <CommonTextarea
          placeholder="e.g. Shipper says the payment was for another invoice"
          {...form.input('r')}
        />
      </CommonFormField>
    </Drawer>
  );
}

export function AttachmentDrawer({ f: followUp }: { f: FollowUp }) {
  return (
    <Drawer
      title={followUp.att!.name}
      foot={
        <>
          <Button
            variant="outline"
            size="sm"
            onClick={() => openFile(followUp.att!.key!)}
          >
            Open attachment
          </Button>
          <Cancel label="Close" />
        </>
      }
    >
      <Note kind="ctx">
        {followUp.m} with {followUp.to} · {fd(followUp.on)}
      </Note>
    </Drawer>
  );
}
