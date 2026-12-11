'use client';

import * as React from 'react';
import { ArrowLeftRight, ChevronLeft, Inbox } from 'lucide-react';
import { release } from '@/components/receivables/model/actions';
import { ReassignDrawer } from '@/components/receivables/drawers/ticket/ReassignDrawer';
import { TrailStep } from '@/components/receivables/ticket/PodCards';
import { advT, isOrig, L, stage } from '@/components/receivables/model/rules';
import { session } from '@/components/receivables/model/session';
import { openDrawer } from '@/components/receivables/model/store';
import type { Ticket } from '@/components/receivables/model/types';
import { Avatar, CARD } from '@/components/receivables/ui';
import { cn } from '@/lib/utils';
import { Button } from '@/components/receivables/ui-button';

/* ---------- progress trail ---------- */
export function Trail({ t: ticket }: { t: Ticket }) {
  const load = L(ticket);
  let steps: string[], current: number;
  if (ticket.kind === 'A') {
    steps = ['Advance due', 'Advance paid'];
    current = ticket.closed ? 2 : 0;
  } else {
    steps = [
      ...(load.adv > 0 ? ['Advance paid'] : []),
      'POD image received',
      'Invoice generated',
      ...(isOrig(ticket)
        ? [
            'Awaiting original POD',
            'Original POD in transit',
            'Original POD received by shipper',
          ]
        : []),
      'Short or excess',
      'Paid or closed',
    ];
    const name: Record<number, string> = {
      3: 'POD image received',
      4: 'Invoice generated',
      5: 'Awaiting original POD',
      6: 'Original POD in transit',
      7: 'Original POD received by shipper',
      9: 'Short or excess',
    };
    current = ticket.closed ? steps.length : steps.indexOf(name[stage(ticket)]);
  }
  const advanceTicket = advT(load);
  return (
    <div className={cn(CARD, 'mt-[16px] px-[20px] py-[16px]')}>
      <div className="flex items-start overflow-x-auto pb-[2px]">
        {steps.map((title, index) => {
          const advStep = title === 'Advance paid' && ticket.kind === 'B';
          const advDone = advStep && !!advanceTicket?.closed;
          return (
            <TrailStep
              key={title}
              n={index + 1}
              title={title}
              done={advStep ? advDone : index < current}
              cur={!advStep && index === current}
              warn={advStep && !advDone}
              sub={advStep && !advDone ? 'Collecting with balance' : undefined}
              last={index === steps.length - 1}
            />
          );
        })}
      </div>
    </div>
  );
}

/* ---------- owner menu ---------- */
export function OwnerMenu({ t: ticket }: { t: Ticket }) {
  const [isOpen, setIsOpen] = React.useState(false);
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    if (!isOpen) return;
    const close = (event: MouseEvent) =>
      !ref.current?.contains(event.target as Node) && setIsOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [isOpen]);
  const item =
    'flex w-full items-center gap-[10px] rounded-[10px] px-[10px] py-[9px] text-left text-[13.5px] font-medium hover:bg-[#f1f5f9] [&_svg]:size-[16px]';
  return (
    <div ref={ref} className="relative">
      <Button
        variant="ghost"
        size="xs"
        aria-haspopup="true"
        aria-expanded={isOpen}
        onClick={() => setIsOpen(!isOpen)}
      >
        Change
      </Button>
      {isOpen && (
        <div
          role="menu"
          className="absolute right-0 top-[calc(100%+6px)] z-[60] w-[260px] rounded-[14px] border border-[#e8edf4] bg-white p-[6px] shadow-[0_16.2px_45px_-14px_rgba(11,30,75,0.35)]"
        >
          <div className="px-[10px] pb-[4px] pt-[8px] text-[11px] font-bold uppercase tracking-[0.09em] text-[#64748b]">
            This ticket
          </div>
          <button
            type="button"
            className={item}
            onClick={() => (
              setIsOpen(false),
              openDrawer(<ReassignDrawer t={ticket} />)
            )}
          >
            <ArrowLeftRight />
            Reassign to someone else
          </button>
          <div className="mx-[6px] my-[4px] h-px bg-[#e8edf4]" />
          <button
            type="button"
            className={cn(item, 'text-[#b91c1c]')}
            onClick={() => (setIsOpen(false), release(ticket))}
          >
            <Inbox />
            Release to unclaimed
          </button>
        </div>
      )}
    </div>
  );
}

export function Owner({
  label,
  name,
  children,
}: {
  label: string;
  name: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-[10px] rounded-[11px] border-[1.5px] border-[#e8edf4] bg-white py-[6px] pl-[10px] pr-[6px]">
      <Avatar name={name} />
      <div>
        <div className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[#64748b]">
          {label}
        </div>
        <div className="text-[13.5px] font-semibold">
          {label === 'Claimed by' && name === session.userName ? 'You' : name}
        </div>
      </div>
      {children}
    </div>
  );
}

/* ---------- page ---------- */
export const BACK: Record<string, string> = {
  '#tracker': 'Back to the invoice tracker',
  '#pod': 'Back to the original POD tracker',
};

export function Crumb({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  return (
    <a
      href={href}
      className="mb-[14px] inline-flex items-center gap-[6px] py-[4px] text-[13px] font-semibold text-[#5c6779] no-underline"
    >
      <ChevronLeft className="size-[16px]" />
      {children}
    </a>
  );
}
