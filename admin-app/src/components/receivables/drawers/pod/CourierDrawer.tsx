'use client';

import { run, send } from '@/components/receivables/model/api';
import { arApi } from '@/store/api/arApi';

import { L, SHP } from '@/components/receivables/model/rules';
import type { Ticket } from '@/components/receivables/model/types';
import {
  COURIERS,
  TODAY,
  add,
  fd,
  iso,
  pdate,
} from '@/components/receivables/model/util';
import {
  CALC,
  Drawer,
  Foot,
  G2,
  MUT,
  Note,
  SM,
  useForm,
} from '@/components/receivables/ui';
import { cn } from '@/lib/utils';

import { CommonFormField } from '@/components/admin/ui/CommonFormField';
import { Input } from '@/components/admin/ui/Input';
import { useCourier } from '@/components/receivables/drawers/pod/useCourier';

export function CourierDrawer({ t: ticket }: { t: Ticket }) {
  const pod = L(ticket).pod!,
    known = COURIERS.includes(pod.via || '');
  const courier = useCourier({
    via: known ? pod.via! : 'Other courier',
    other: known ? '' : pod.via || '',
    awb: pod.awb || '',
    hand: pod.hand || '',
    sent: iso(pod.sentOn),
    exp: iso(pod.expOn),
  });
  const save = () => {
    const expOn = pdate(courier.form.v.exp);
    const isValid = courier.form.check({
      ...courier.errors('Enter the AWB or docket number'),
      exp: !expOn
        ? 'Enter the expected date'
        : pod.sentOn && expOn < pod.sentOn
          ? 'Before the date sent'
          : '',
    });
    if (!isValid || !expOn) return;
    const courierValue = courier.value();
    run(
      () =>
        send(
          arApi.endpoints.updateArPodDispatch.initiate({
            ticketId: ticket.id,
            body: {
              courierName: courierValue.via,
              awb: courierValue.awb || undefined,
              expectedOn: courier.form.v.exp,
            },
          })
        ),
      'Courier details saved'
    );
  };
  return (
    <Drawer title="Edit courier details" foot={<Foot onClick={save} />}>
      <Note kind="ctx">
        {ticket.lid} · sent {fd(pod.sentOn)}
      </Note>
      {courier.fields(false)}
    </Drawer>
  );
}

export function PodReceivedDrawer({ t: ticket }: { t: Ticket }) {
  const pod = L(ticket).pod!,
    shipper = SHP(ticket);
  const form = useForm({ recv: iso(TODAY) });
  const receivedOn = pdate(form.v.recv) || TODAY;
  const save = () => {
    const parsedReceivedOn = pdate(form.v.recv);
    const isValid = form.check({
      recv: !parsedReceivedOn
        ? 'Enter the date'
        : pod.sentOn && parsedReceivedOn < pod.sentOn
          ? 'Before the date sent'
          : parsedReceivedOn > TODAY
            ? 'Cannot be in the future'
            : '',
    });
    if (!isValid) return;
    run(
      () =>
        send(
          arApi.endpoints.receiveArPod.initiate({
            ticketId: ticket.id,
            receivedOn: form.v.recv,
          })
        ),
      'Marked received. Due date set'
    );
  };
  return (
    <Drawer
      title="Mark received by shipper"
      foot={<Foot label="Mark received" onClick={save} />}
    >
      <Note kind="ctx">
        {ticket.lid} · {pod.via}
        {pod.awb ? ' ' + pod.awb : ''} · sent {fd(pod.sentOn)}
      </Note>
      <CommonFormField
        label="Received by shipper on"
        required
        error={form.err.recv}
      >
        <Input type="date" max={iso(TODAY)} {...form.input('recv')} />
      </CommonFormField>
      <div className={cn(SM, MUT)}>
        Missed updating it on the day? Pick the actual dates. The due date
        counts from the received date.
      </div>
      <div className={G2}>
        <CommonFormField label={`Due date · ${shipper.credit} credit days`}>
          <div className={CALC}>{fd(add(receivedOn, shipper.credit))}</div>
        </CommonFormField>
        <CommonFormField label="Follow-up date">
          <div className={CALC}>
            {fd(
              shipper.credit <= 6
                ? add(receivedOn, 1)
                : add(receivedOn, shipper.credit - 6)
            )}
          </div>
        </CommonFormField>
      </div>
    </Drawer>
  );
}
