'use client';

import { run, send } from '@/components/receivables/model/api';
import { arApi } from '@/store/api/arApi';

import { TK } from '@/components/receivables/data/records';
import { L, SHP } from '@/components/receivables/model/rules';
import { S } from '@/components/receivables/model/store';
import { TODAY, add, iso, pdate } from '@/components/receivables/model/util';
import { Drawer, Foot, MUT, Note, SM } from '@/components/receivables/ui';
import { cn } from '@/lib/utils';
import { useCourier } from '@/components/receivables/drawers/pod/useCourier';

export function PodSendDrawer({ ids }: { ids: string[] }) {
  const tickets = ids.map((id) => TK[id]),
    shipper = SHP(tickets[0]);
  const courier = useCourier({
    via: 'DTDC',
    other: '',
    awb: '',
    hand: '',
    sent: iso(TODAY),
    exp: iso(add(TODAY, 3)),
  });
  const save = () => {
    const sentOn = pdate(courier.form.v.sent),
      expOn = pdate(courier.form.v.exp);
    const isValid = courier.form.check({
      ...courier.errors(
        'Enter the AWB or docket number (6 to 20 letters or digits)'
      ),
      sent: !sentOn
        ? 'Enter the date sent'
        : sentOn > TODAY
          ? 'Cannot be in the future'
          : '',
      exp: !expOn
        ? 'Enter the expected date'
        : sentOn && expOn < sentOn
          ? 'Before the date sent'
          : '',
    });
    if (!isValid || !sentOn || !expOn) return;
    const courierValue = courier.value();
    const isHand = courier.form.v.via === 'By hand';
    run(
      () =>
        send(
          arApi.endpoints.sendArOriginalPods.initiate({
            ticketIds: ids,
            sentVia: isHand ? 'hand' : 'courier',
            courierName: isHand ? undefined : courierValue.via,
            awb: isHand ? undefined : courierValue.awb,
            sentOn: courier.form.v.sent,
            expectedOn: courier.form.v.exp,
          })
        ),
      `${ids.length} original POD${ids.length > 1 ? 's' : ''} marked sent`,
      () => {
        S.podSel = [];
      }
    );
  };
  return (
    <Drawer
      title={
        ids.length > 1
          ? `Send ${ids.length} original PODs to ${shipper.name}`
          : 'Send original POD to shipper'
      }
      foot={<Foot label="Mark sent" onClick={save} />}
    >
      <Note kind="ctx">
        {tickets.map((ticket) => (
          <div key={ticket.id}>
            {ticket.lid} · LR {L(ticket).lr}
          </div>
        ))}
        <span className={cn(SM, MUT)}>{shipper.sbi || shipper.addr}</span>
      </Note>
      {courier.fields(true)}
      {ids.length > 1 && (
        <Note className="text-[13px]">
          One envelope, one AWB for all selected loads.
        </Note>
      )}
    </Drawer>
  );
}
