'use client';

import {
  AlertTriangle,
  Check,
  Clock,
  FileText,
  Inbox,
  IndianRupee,
  Phone,
  Send,
  Truck,
  User,
} from 'lucide-react';
import { claim, downloadSheet } from '@/components/receivables/model/actions';
import { FollowUpDrawer } from '@/components/receivables/drawers/FollowUpDrawer';
import { PaymentDrawer } from '@/components/receivables/drawers/payment/balance/PaymentDrawer';
import { ChequeDrawer } from '@/components/receivables/drawers/payment/PaymentDetailDrawers';
import {
  CourierDrawer,
  PodReceivedDrawer,
} from '@/components/receivables/drawers/pod/CourierDrawer';
import { PodSendDrawer } from '@/components/receivables/drawers/pod/PodSendDrawer';
import { PdfDrawer } from '@/components/receivables/drawers/ticket/PdfDrawer';
import { WriteOffDrawer } from '@/components/receivables/drawers/CloseDrawers';
import { SH } from '@/components/receivables/data/records';
import {
  advRecv,
  bounced,
  chargeable,
  chase,
  clearing,
  dueDate,
  fuDate,
  isOrig,
  L,
  outstanding,
  overdue,
  settled,
} from '@/components/receivables/model/rules';
import { open } from '@/components/receivables/model/store';
import type { Ticket } from '@/components/receivables/model/types';
import {
  add,
  days,
  fd,
  fds,
  INR,
  TODAY,
} from '@/components/receivables/model/util';
import { Button } from '@/components/receivables/ui-button';
import {
  AdvanceNextStep,
  Box,
  dayWord,
} from '@/components/receivables/ticket/NextStepBox';

export function NextStep({ t: ticket }: { t: Ticket }) {
  const load = L(ticket),
    shipper = SH[load.sh],
    outstandingAmount = outstanding(ticket),
    contact = chase(ticket);
  const fuBtn = (
    <Button
      variant="outline"
      size="sm"
      onClick={open(<FollowUpDrawer t={ticket} />)}
    >
      <Phone />
      Log follow-up
    </Button>
  );
  const payBtn = (
    <Button size="sm" onClick={open(<PaymentDrawer t={ticket} />)}>
      Record payment
    </Button>
  );
  if (ticket.closed) {
    const how = ticket.closed.how;
    const headline =
      ticket.kind === 'A'
        ? how === 'withBalance'
          ? 'Advance collected with the balance'
          : 'Advance received'
        : {
            paid: 'Paid in full',
            excess: 'Closed with excess',
            writeoff: 'Closed, shortfall written off',
            short: 'Closed short',
          }[how as 'paid'] || 'Closed';
    return (
      <Box
        tone={how === 'paid' || how === 'withBalance' ? 'green' : 'amber'}
        Icon={Check}
        h={headline}
        p={`Closed by ${ticket.closed.by} on ${fd(ticket.closed.on)}.${ticket.closed.remark ? ' ' + ticket.closed.remark : ''}`}
      />
    );
  }
  if (!ticket.owner)
    return (
      <Box
        Icon={Inbox}
        h="Claim this ticket to work on it"
        p={`In the unclaimed queue since ${fd(ticket.created.on)}.`}
      >
        <Button size="sm" onClick={() => claim(ticket)}>
          Claim ticket
        </Button>
      </Box>
    );
  if (!ticket.srv.canAct)
    return (
      <Box
        Icon={User}
        h={`${ticket.owner} is working this ticket`}
        p="You can view it but not change it."
      />
    );

  if (ticket.kind === 'A') return <AdvanceNextStep t={ticket} />;

  if (!ticket.inv) {
    const step = !ticket.draft.sheet ? 0 : !ticket.draft.pdf ? 1 : 2;
    const missingConsigneeContact =
      load.paidBy === 'consignee' && !load.conContact;
    const headline = [
      'Download the invoice sheet for accounts',
      'Upload the Zoho invoice PDF',
      'Send the invoice to the shipper',
    ][step];
    const body = [
      `Balance ${INR(chargeable(load) - advRecv(load))}. Accounts creates the invoice in Zoho from this sheet.`,
      'Attach the PDF accounts sent back and type its invoice number.',
      `Due ${shipper.pod === 'original' ? 'starts when the shipper receives the original POD' : fd(add(TODAY, shipper.credit)) + ' if sent today'}.`,
    ][step];
    const actionBtn = [
      <Button size="sm" key="0" onClick={() => downloadSheet(ticket)}>
        Download Excel
      </Button>,
      <Button size="sm" key="1" onClick={open(<PdfDrawer t={ticket} />)}>
        Upload Zoho PDF
      </Button>,
      <Button
        size="sm"
        key="2"
        onClick={() => {
          document
            .getElementById('s3')
            ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          setTimeout(
            () => document.getElementById('invoice-send-to')?.focus(),
            400
          );
        }}
      >
        Review and send
      </Button>,
    ][step];
    return (
      <Box
        tone={missingConsigneeContact ? 'amber' : ''}
        Icon={FileText}
        h={`Step ${step + 1} of 3 · ${headline}`}
        p={
          body +
          (missingConsigneeContact
            ? ' The consignee pays this balance and has no contact yet.'
            : '')
        }
      >
        {actionBtn}
      </Box>
    );
  }
  if (bounced(ticket))
    return (
      <Box
        tone="red"
        Icon={AlertTriangle}
        h="Cheque bounced"
        p={`The ticket stays open and the overdue clock keeps running. ${INR(outstandingAmount)} to collect from ${contact.name}.`}
      >
        {fuBtn}
        {payBtn}
      </Box>
    );
  if (clearing(ticket)) {
    const payment = ticket.pays.find((x) => x.chq?.status === 'clearing')!;
    return (
      <Box
        tone="amber"
        Icon={Clock}
        h={`Cheque ${payment.chq!.no} is clearing`}
        p={`${INR(payment.amt)} counts once it clears.`}
      >
        <Button
          variant="destructive-outline"
          size="sm"
          onClick={open(<ChequeDrawer t={ticket} p={payment} />)}
        >
          Mark bounced
        </Button>
        <Button
          variant="success"
          size="sm"
          onClick={open(<ChequeDrawer t={ticket} p={payment} clear />)}
        >
          Mark cleared
        </Button>
      </Box>
    );
  }
  if (
    isOrig(ticket) &&
    load.pod!.status !== 'shipper' &&
    settled(ticket) === 0
  ) {
    const pod = load.pod!;
    if (pod.status === 'broker')
      return (
        <Box
          tone="amber"
          Icon={Truck}
          h="Waiting for the original POD from the broker"
          p={`Accounts Payable collects it. ${load.delivered ? days(load.delivered, TODAY) + ' days since delivery.' : ''} The due date starts once the shipper receives it.`}
        />
      );
    if (pod.status === 'ap')
      return (
        <Box
          Icon={Send}
          h="Send the original POD to the shipper"
          p="Accounts Payable has it."
        >
          <Button size="sm" onClick={open(<PodSendDrawer ids={[ticket.id]} />)}>
            Send to shipper
          </Button>
        </Box>
      );
    const isLate = !!pod.expOn && TODAY > pod.expOn;
    return (
      <Box
        tone={isLate ? 'red' : ''}
        Icon={Truck}
        h={
          isLate
            ? `Original POD past its expected date (${fds(pod.expOn)})`
            : `Original POD with ${pod.via}, expected ${fds(pod.expOn)}`
        }
        p={`${pod.awb ? 'AWB ' + pod.awb + '. ' : ''}Sent ${fd(pod.sentOn)}.`}
      >
        <Button
          variant="outline"
          size="sm"
          onClick={open(<CourierDrawer t={ticket} />)}
        >
          Edit courier
        </Button>
        <Button size="sm" onClick={open(<PodReceivedDrawer t={ticket} />)}>
          Mark received by shipper
        </Button>
      </Box>
    );
  }
  if (settled(ticket) > 0 && outstandingAmount > 0)
    return (
      <Box
        tone="amber"
        Icon={IndianRupee}
        h={`${INR(outstandingAmount)} still to collect`}
        p="Partly paid. Chase the rest or close it and write it off."
      >
        <Button
          variant="destructive-outline"
          size="sm"
          onClick={open(<WriteOffDrawer t={ticket} />)}
        >
          Write off {INR(outstandingAmount)}
        </Button>
        {fuBtn}
        {payBtn}
      </Box>
    );
  const daysOverdue = overdue(ticket),
    followUpOn = fuDate(ticket),
    due = dueDate(ticket);
  if (daysOverdue)
    return (
      <Box
        tone="red"
        Icon={AlertTriangle}
        h={`Overdue by ${dayWord(daysOverdue)}`}
        p={`${INR(outstandingAmount)} from ${contact.name}, ${contact.role.toLowerCase()}. Due was ${fd(due)}.`}
      >
        {fuBtn}
        {payBtn}
      </Box>
    );
  if (followUpOn && followUpOn <= TODAY)
    return (
      <Box
        tone="amber"
        Icon={Phone}
        h="Follow up before the due date"
        p={`${INR(outstandingAmount)} due ${fd(due)}. Call or email ${contact.name}.`}
      >
        {fuBtn}
        {payBtn}
      </Box>
    );
  return (
    <Box
      Icon={IndianRupee}
      h={due ? `Invoice sent. Due ${fd(due)}` : 'Invoice sent'}
      p={`${INR(outstandingAmount)} to collect.${followUpOn ? ' Follow up on ' + fd(followUpOn) + '.' : ''}`}
    >
      {payBtn}
    </Box>
  );
}
