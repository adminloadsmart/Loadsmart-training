'use client';

import * as React from 'react';
import { openFile } from '@/components/receivables/model/api';
import {
  advExpected,
  advRecv,
  advT,
  balT,
  chargeable,
  dueAmt,
  L,
  outstanding,
  settled,
} from '@/components/receivables/model/rules';
import type { Ticket } from '@/components/receivables/model/types';
import { INR, sum } from '@/components/receivables/model/util';
import {
  BETWEEN,
  LINK_BTN,
  Src,
  STACK,
  SUBMUT,
} from '@/components/receivables/ui';
import { cn } from '@/lib/utils';
import { Button } from '@/components/receivables/ui-button';
import { Tag } from '@/components/receivables/ui';
import { CommonSectionCard } from '@/components/admin/ui/CommonSectionCard';

export function StRow({
  label,
  value,
  sub,
  tot,
  big,
}: {
  label: string;
  value: string;
  sub?: string;
  tot?: boolean;
  big?: boolean;
}) {
  return (
    <div
      className={cn(
        'flex items-start gap-[12px] border-b border-[#e8edf4] py-[10px]',
        tot &&
          'border-b-0 border-t-[1.5px] border-t-[#cbd5e1] pt-[12px] font-poppins text-[15px] font-bold',
        big && 'text-[17px]'
      )}
    >
      <div className="min-w-0 flex-1">
        {label}
        {sub && (
          <div className="font-inter text-[12px] font-normal text-[#64748b]">
            {sub}
          </div>
        )}
      </div>
      <div
        className={cn(
          'whitespace-nowrap text-right font-semibold tabular-nums',
          /^−/.test(value) && 'text-[#b91c1c]'
        )}
      >
        {value}
      </div>
    </div>
  );
}

export function MoneyCard({ t: ticket }: { t: Ticket }) {
  const load = L(ticket);
  if (ticket.kind === 'A') {
    const received =
      advRecv(load) || sum(ticket.pays.map((payment) => payment.amt));
    return (
      <CommonSectionCard
        title={ticket.closed ? 'Advance received' : 'Advance to collect'}
      >
        <StRow label="Transportation charges" value={INR(load.transport)} />
        <StRow
          label={`Advance ${load.adv}%`}
          value={INR(advExpected(load))}
          sub="Agreed at load posting"
          tot
        />
        {ticket.closed && (
          <StRow
            label="Received"
            value={INR(received)}
            sub={ticket.pays[0]?.withBalance ? 'With the balance payment' : ''}
          />
        )}
      </CommonSectionCard>
    );
  }
  const advanceReceived = advRecv(load),
    settledAmount = settled(ticket),
    outstandingAmount = outstanding(ticket);
  const unpaid = ticket.inv
    ? ticket.inv.includesAdv
    : advExpected(load) - advanceReceived;
  return (
    <CommonSectionCard
      title={ticket.closed ? 'Collected' : 'Amount to collect'}
      action={
        ticket.closed ? (
          <Tag tone="green" label="Closed" />
        ) : outstandingAmount > 0 && settledAmount > 0 ? (
          <Tag tone="amber" label={`${INR(outstandingAmount)} left`} />
        ) : null
      }
    >
      <StRow label="Transportation charges" value={INR(load.transport)} />
      {load.charges.map((charge) => (
        <StRow
          key={charge.h}
          label={charge.h}
          value={'+ ' + INR(charge.a)}
          sub="Approved by the shipper"
        />
      ))}
      <StRow label="Amount chargeable" value={INR(chargeable(load))} tot />
      {load.adv > 0 && (
        <StRow
          label="Advance received"
          value={advanceReceived ? '− ' + INR(advanceReceived) : INR(0)}
          sub={
            unpaid > 0
              ? `Unpaid advance ${INR(unpaid)} is included in the balance`
              : ''
          }
        />
      )}
      <StRow label="Balance due" value={INR(dueAmt(ticket))} tot big />
      {settledAmount > 0 && (
        <StRow
          label="Settled so far"
          value={'− ' + INR(settledAmount)}
          sub="Payments, TDS and deductions"
        />
      )}
      {settledAmount > 0 && !ticket.closed && (
        <StRow label="Outstanding" value={INR(outstandingAmount)} tot />
      )}
    </CommonSectionCard>
  );
}

function DocRow({
  name,
  tag,
  onOpen,
}: {
  name: string;
  tag?: React.ReactNode;
  onOpen?: () => void;
}) {
  return (
    <div className={cn(BETWEEN, 'flex-nowrap')}>
      <span className="min-w-0 [overflow-wrap:anywhere]">
        {name} {tag}
      </span>
      {onOpen && (
        <Button
          variant="ghost"
          size="sm"
          className={cn(LINK_BTN, 'flex-none')}
          onClick={onOpen}
        >
          Open
        </Button>
      )}
    </div>
  );
}

const DOC_NAME: Record<string, string> = {
  elr: 'e-LR',
  signed_lr: 'Signed lorry receipt',
  invoice: 'Goods invoice',
  eway_bill: 'E-way bill',
  loading_slip: 'Loading slip',
  pod_front: 'POD image, front',
  pod_back: 'POD image, back',
  stamped_invoice: 'Stamped invoice',
  weighing_slip: 'Weighing slip',
  debit_note: 'Debit note',
};

export function DocsCard({ t: ticket }: { t: Ticket }) {
  const load = L(ticket),
    balanceTicket = balT(load);
  const proofs = [advT(load), balanceTicket]
    .filter((candidate): candidate is Ticket => !!candidate)
    .flatMap((proofTicket) =>
      proofTicket.pays
        .filter((payment) => payment.proof)
        .map((payment) => [proofTicket, payment] as const)
    );
  return (
    <CommonSectionCard title="Documents" action={<Src>Tracking</Src>}>
      <div className={cn(STACK, 'gap-[10px]')}>
        {load.documents
          .filter((document) => DOC_NAME[document.docType])
          .map((document) => (
            <DocRow
              key={document.fileKey}
              name={DOC_NAME[document.docType]}
              onOpen={() => openFile(document.fileKey)}
            />
          ))}
        {balanceTicket?.inv && (
          <DocRow
            name={`Loadsmart invoice ${balanceTicket.inv.no}`}
            onOpen={
              balanceTicket.inv.pdfKey
                ? () => openFile(balanceTicket.inv!.pdfKey!)
                : undefined
            }
          />
        )}
        {balanceTicket?.cancelled.map((cancelledInvoice) => (
          <DocRow
            key={cancelledInvoice.no}
            name={`Loadsmart invoice ${cancelledInvoice.no}`}
            tag={<Tag tone="red" label="Cancelled" className="text-[12px]" />}
            onOpen={
              cancelledInvoice.pdfKey
                ? () => openFile(cancelledInvoice.pdfKey!)
                : undefined
            }
          />
        ))}
        {proofs.map(([proofTicket, payment]) => (
          <DocRow
            key={payment.id}
            name={payment.proof!.name}
            tag={
              <span className={SUBMUT}>
                {proofTicket.kind === 'A' ? 'advance' : 'payment'} proof
              </span>
            }
            onOpen={() => openFile(payment.proof!.key!)}
          />
        ))}
      </div>
    </CommonSectionCard>
  );
}
