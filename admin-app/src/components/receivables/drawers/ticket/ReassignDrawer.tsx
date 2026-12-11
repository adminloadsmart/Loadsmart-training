'use client';

import { run, send } from '@/components/receivables/model/api';
import { arApi } from '@/store/api/arApi';
import { SHP, tlabel } from '@/components/receivables/model/rules';
import { session } from '@/components/receivables/model/session';
import type { Ticket } from '@/components/receivables/model/types';
import {
  Cancel,
  Drawer,
  Note,
  opts,
  useForm,
} from '@/components/receivables/ui';
import { CommonFormField } from '@/components/admin/ui/CommonFormField';
import { CommonDropdown } from '@/components/admin/ui/CommonDropdown';
import { Save } from '@/components/receivables/drawers/ticket/Save';

export function ReassignDrawer({ t: ticket }: { t: Ticket }) {
  const others = session.members.filter(
    (member) => member.id !== ticket.ownerId
  );
  const form = useForm({ to: others[0]?.id ?? '' });
  const save = () => {
    if (!form.check({ to: form.v.to ? '' : 'Pick who takes it' })) return;
    const args = { ticketId: ticket.id, ownerId: form.v.to };
    run(
      () =>
        send(
          // Super Admin can also hand over a ticket nobody has claimed.
          session.isSA
            ? arApi.endpoints.moveArTicket.initiate(args)
            : arApi.endpoints.reassignArTicket.initiate(args)
        ),
      'Ticket reassigned'
    );
  };
  return (
    <Drawer
      title="Reassign ticket"
      foot={
        <>
          <Save onClick={save}>Reassign</Save>
          <Cancel />
        </>
      }
    >
      <Note kind="ctx">
        {tlabel(ticket)} · {SHP(ticket).name}
      </Note>
      <CommonFormField label="Assign to" required error={form.err.to}>
        <CommonDropdown
          options={opts(others.map((member) => [member.id, member.name]))}
          {...form.select('to')}
        />
      </CommonFormField>
    </Drawer>
  );
}
