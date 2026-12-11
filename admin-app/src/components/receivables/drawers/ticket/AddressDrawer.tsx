'use client';

import { run, send } from '@/components/receivables/model/api';
import { arApi } from '@/store/api/arApi';
import { L } from '@/components/receivables/model/rules';
import type { Ticket } from '@/components/receivables/model/types';
import { GSTIN_RE } from '@/components/receivables/model/util';
import { Cancel, Drawer, Note, useForm } from '@/components/receivables/ui';
import { CommonFormField } from '@/components/admin/ui/CommonFormField';
import { Input } from '@/components/admin/ui/Input';
import { CommonTextarea } from '@/components/admin/ui/CommonTextarea';
import { Save } from '@/components/receivables/drawers/ticket/Save';

export function AddressDrawer({
  t: ticket,
  which,
}: {
  t: Ticket;
  which: 'billTo' | 'shipTo';
}) {
  const load = L(ticket),
    address = load[which];
  const form = useForm({
    name: address.name,
    addr: address.addr,
    gstin: address.gstin,
  });
  const save = () => {
    const normalizedGstin = form.v.gstin.toUpperCase();
    const isValid = form.check({
      name: form.v.name ? '' : 'Enter the name',
      addr: form.v.addr ? '' : 'Enter the address',
      gstin: GSTIN_RE.test(normalizedGstin)
        ? ''
        : 'Not a valid GSTIN (15 characters, e.g. 03AAACT4821M1Z6)',
    });
    if (!isValid) return;
    run(
      () =>
        send(
          arApi.endpoints.saveArAddresses.initiate({
            ticketId: ticket.id,
            body: {
              [which]: {
                name: form.v.name,
                address: form.v.addr,
                gstin: normalizedGstin,
              },
            },
          })
        ),
      'Saved'
    );
  };
  return (
    <Drawer
      title={
        which === 'billTo' ? 'Edit bill-to address' : 'Edit ship-to address'
      }
      foot={
        <>
          <Save onClick={save} />
          <Cancel />
        </>
      }
    >
      <Note kind="ctx">
        From the shipper master. Changes apply to this invoice only. To change
        the master, edit it on the shipper page.
      </Note>
      <CommonFormField label="Name" required error={form.err.name}>
        <Input {...form.input('name')} />
      </CommonFormField>
      <CommonFormField label="Address" required error={form.err.addr}>
        <CommonTextarea {...form.input('addr')} />
      </CommonFormField>
      <CommonFormField label="GSTIN" required error={form.err.gstin}>
        <Input maxLength={15} {...form.input('gstin')} className="uppercase" />
      </CommonFormField>
    </Drawer>
  );
}
