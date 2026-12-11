'use client';

import * as React from 'react';
import {
  AlertTriangle,
  Clock,
  IndianRupee,
  Phone,
  Send,
  type LucideIcon,
} from 'lucide-react';

import { Button, buttonVariants } from '@/components/receivables/ui-button';
import { FollowUpDrawer } from '@/components/receivables/drawers/FollowUpDrawer';
import { AdvanceDrawer } from '@/components/receivables/drawers/payment/AdvanceDrawer';
import {
  L,
  advExpected,
  balT,
  chase,
  collectingWithBal,
  dueDate,
  overdue,
} from '@/components/receivables/model/rules';
import { open } from '@/components/receivables/model/store';
import type { Ticket } from '@/components/receivables/model/types';
import { INR, fd, fds } from '@/components/receivables/model/util';
import { HSTACK } from '@/components/receivables/ui';
import { cn } from '@/lib/utils';

export const dayWord = (n: number) => `${n} ${n === 1 ? 'day' : 'days'}`;

/* ---------- next step ---------- */
export const NEXT = {
  '': [
    'border-[#dbeafe] bg-gradient-to-b from-[#f5f9ff] to-white',
    'bg-[#dbeafe] text-[#1d4fd8]',
  ],
  amber: [
    'border-[#fed7aa] bg-gradient-to-b from-[#fffaf3] to-white',
    'bg-[#ffedd5] text-[#b45309]',
  ],
  red: [
    'border-[#fecaca] bg-gradient-to-b from-[#fff6f6] to-white',
    'bg-[#fee2e2] text-[#b91c1c]',
  ],
  green: [
    'border-[#bbf7d0] bg-gradient-to-b from-[#f4fdf7] to-white',
    'bg-[#dcfce7] text-[#15803d]',
  ],
};

export function Box({
  tone = '',
  Icon,
  h,
  p,
  children,
}: {
  tone?: keyof typeof NEXT;
  Icon: LucideIcon;
  h: string;
  p?: string;
  children?: React.ReactNode;
}) {
  const [box, ico] = NEXT[tone];
  return (
    <section
      aria-label="Next step"
      className={cn(
        'mt-[16px] flex flex-wrap items-center gap-[16px] rounded-[15px] border px-[22px] py-[18px]',
        box
      )}
    >
      <div
        className={cn(
          'flex size-9 flex-none items-center justify-center rounded-[12px]',
          ico
        )}
      >
        <Icon className="size-[20px]" />
      </div>
      <div className="min-w-[240px] flex-1">
        <h2 className="font-poppins text-[16px] font-semibold leading-[1.2]">
          {h}
        </h2>
        {p && (
          <p className="mt-[3px] max-w-[70ch] text-[13.5px] text-[#5c6779]">
            {p}
          </p>
        )}
      </div>
      <div className={HSTACK}>{children}</div>
    </section>
  );
}

// Next step on an advance ticket: request it, chase it, or record it.
export function AdvanceNextStep({ t: ticket }: { t: Ticket }) {
  const load = L(ticket),
    balanceTicket = balT(load),
    daysOverdue = overdue(ticket);
  if (collectingWithBal(ticket) && balanceTicket?.inv)
    return (
      <Box
        Icon={IndianRupee}
        h="Collecting this advance with the balance"
        p={`Invoice ${balanceTicket.inv.no} includes it (${INR(balanceTicket.inv.includesAdv)}). It moves to Advance paid when the balance payment is recorded.`}
      >
        <a
          className={buttonVariants({ variant: 'outline', size: 'sm' })}
          href={'#t-' + balanceTicket.id}
        >
          Open balance ticket
        </a>
      </Box>
    );
  const recordBtn = (
    <Button size="sm" onClick={open(<AdvanceDrawer t={ticket} />)}>
      Record advance
    </Button>
  );
  if (!ticket.requested)
    return (
      <Box
        tone={daysOverdue ? 'red' : 'amber'}
        Icon={Send}
        h={
          daysOverdue
            ? `Advance overdue by ${dayWord(daysOverdue)}, not requested yet`
            : 'Request the advance from the shipper'
        }
        p={`${INR(advExpected(load))} (${load.adv}% of ${INR(load.transport)}) due ${fd(dueDate(ticket))}. Send the request from Gmail, then log it here.`}
      >
        <Button
          variant="outline"
          size="sm"
          onClick={open(<FollowUpDrawer t={ticket} preset="adv" />)}
        >
          Log advance request
        </Button>
        {recordBtn}
      </Box>
    );
  const contact = chase(ticket);
  return (
    <Box
      tone={daysOverdue ? 'red' : ''}
      Icon={daysOverdue ? AlertTriangle : Clock}
      h={
        daysOverdue
          ? `Advance overdue by ${dayWord(daysOverdue)}`
          : `Advance requested ${fds(ticket.requested.on)}, due ${fds(dueDate(ticket))}`
      }
      p={`${INR(advExpected(load))} from ${contact.name}, ${contact.role.toLowerCase()}.`}
    >
      <Button
        variant="outline"
        size="sm"
        onClick={open(<FollowUpDrawer t={ticket} />)}
      >
        <Phone />
        Log follow-up
      </Button>
      {recordBtn}
    </Box>
  );
}
