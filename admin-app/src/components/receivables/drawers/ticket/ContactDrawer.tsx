'use client';

import { run, send } from '@/components/receivables/model/api';
import { arApi } from '@/store/api/arApi';
import { L } from '@/components/receivables/model/rules';
import type { Ticket } from '@/components/receivables/model/types';
import { EMAIL_RE } from '@/components/receivables/model/util';
import {
  Cancel,
  Drawer,
  G2,
  MUT,
  Note,
  SM,
  useForm,
} from '@/components/receivables/ui';
import { cn } from '@/lib/utils';
import { CommonFormField } from '@/components/admin/ui/CommonFormField';
import { Input } from '@/components/admin/ui/Input';
import { Save } from '@/components/receivables/drawers/ticket/Save';

export function ContactDrawer({ t: ticket }: { t: Ticket }) {
  const load = L(ticket),
    contact = load.conContact;
  const form = useForm({
    name: contact?.name || '',
    phone: contact?.phone || '',
    email: contact?.email || '',
  });
  const save = () => {
    const phone = form.v.phone.replace(/\s/g, '');
    const isValid = form.check({
      name: form.v.name ? '' : 'Enter the person to call',
      phone: /^[6-9]\d{9}$/.test(phone) ? '' : 'Enter a 10-digit mobile number',
      email:
        form.v.email && !EMAIL_RE.test(form.v.email) ? 'Not a valid email' : '',
    });
    if (!isValid) return;
    run(
      () =>
        send(
          arApi.endpoints.saveArConsignee.initiate({
            ticketId: ticket.id,
            body: {
              name: form.v.name,
              phone,
              email: form.v.email || undefined,
            },
          })
        ),
      'Consignee contact saved'
    );
  };
  return (
    <Drawer
      title="Consignee payment contact"
      foot={
        <>
          <Save onClick={save}>Save contact</Save>
          <Cancel />
        </>
      }
    >
      <Note kind="ctx">
        {load.consignee.name}, {load.consignee.addr}
        <br />
        <span className={cn(SM, MUT)}>
          Entered by AR for now. Later this comes from the consignee master.
        </span>
      </Note>
      <CommonFormField label="Person to call" required error={form.err.name}>
        <Input {...form.input('name')} />
      </CommonFormField>
      <div className={G2}>
        <CommonFormField label="Mobile" required error={form.err.phone}>
          <Input inputMode="tel" {...form.input('phone')} />
        </CommonFormField>
        <CommonFormField label="Email" error={form.err.email}>
          <Input {...form.input('email')} />
        </CommonFormField>
      </div>
    </Drawer>
  );
}
