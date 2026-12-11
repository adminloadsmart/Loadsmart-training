'use client';

import * as React from 'react';
import { createCombined } from '@/components/receivables/model/actions';
import { DueCell } from '@/components/receivables/queue/QueueRows';
import { CMB, SH, TK } from '@/components/receivables/data/records';
import { draftCmbOf } from '@/components/receivables/model/ops';
import {
  advRecv,
  chargeable,
  dueAmt,
  L,
  outstanding,
  stage,
  stageTag,
  mine,
} from '@/components/receivables/model/rules';
import { go, S, set, toast } from '@/components/receivables/model/store';
import type {
  Combined,
  Ticket,
  Tone,
} from '@/components/receivables/model/types';
import { fds, INR, sum } from '@/components/receivables/model/util';
import {
  CARD,
  CLICK_ROW,
  Empty,
  Flags,
  HSTACK,
  LNK,
  MUT,
  opts,
  Pager,
  R,
  SEL_ROW,
  SM,
  SUBMUT,
  TABLE_CARD,
  rightCols,
} from '@/components/receivables/ui';
import { CommonTabs } from '@/components/admin/ui/CommonTabs';
import { cn } from '@/lib/utils';
import { Button } from '@/components/receivables/ui-button';
import { Tag } from '@/components/receivables/ui';
import { CommonDataTable } from '@/components/admin/ui/CommonDataTable';
import { CommonFormField } from '@/components/admin/ui/CommonFormField';
import { CommonDropdown } from '@/components/admin/ui/CommonDropdown';
import { TRACKING_PAGE_SIZE } from '@/data/tracking-content';

export const balance = (ticket: Ticket) =>
  chargeable(L(ticket)) - advRecv(L(ticket));

export function StagePip({ t: ticket }: { t: Ticket }) {
  const [tone, label] = stageTag(ticket);
  return <Tag tone={tone} label={String(label)} />;
}

export const CMB_STATUS: Record<Combined['status'], [Tone, string, string]> = {
  draft: ['muted', 'Draft, not sent', 'Draft'],
  sent: ['amber', 'Sent, awaiting payment', 'Sent'],
  paid: ['green', 'Paid', 'Paid'],
  'partly paid': ['amber', 'Partly paid', 'Partly paid'],
};

// Dark bar for the selected rows.
export function BulkBar({
  children,
  actions,
}: {
  children: React.ReactNode;
  actions: React.ReactNode;
}) {
  return (
    <div className="sticky bottom-[18px] z-20 mb-[16px] flex flex-wrap items-center justify-between gap-[14px] rounded-[14px] bg-[#0f172a] py-[10px] pl-[18px] pr-[12px] text-[#e2e8f0] shadow-[0_16.2px_36px_-14px_rgba(11,30,75,0.55)] [&_b]:text-white">
      <span>{children}</span>
      <span className={HSTACK}>{actions}</span>
    </div>
  );
}

export function TrackerView() {
  const shippers = Object.values(SH).filter((shipper) =>
    Object.values(TK).some(
      (ticket) => ticket.kind === 'B' && L(ticket).sh === shipper.id
    )
  );
  const shipper = SH[S.trSh] || shippers[0];
  const belongsToShipper = (ticket: Ticket) =>
    ticket.kind === 'B' && L(ticket).sh === shipper.id;
  const ready = Object.values(TK).filter(
    (ticket) =>
      belongsToShipper(ticket) && stage(ticket) === 3 && !draftCmbOf(ticket)
  );
  const sent = Object.values(TK).filter(
    (ticket) => belongsToShipper(ticket) && ticket.inv && !ticket.closed
  );
  const combinedInvoices = Object.values(CMB).filter(
    (combined) => combined.sh === shipper.id
  );
  const selectedIds = S.trSel.filter((id) =>
    ready.some((ticket) => ticket.id === id)
  );
  const selectedTickets = selectedIds.map((id) => TK[id]);
  const toggle = (id: string, isChecked: boolean) =>
    set({
      trSel: isChecked
        ? [...selectedIds, id]
        : selectedIds.filter((existingId) => existingId !== id),
    });

  // A new shipper or tab starts back at page 1.
  const listKey = `${shipper.id}|${S.trTab}`;
  const [paged, setPaged] = React.useState({ key: listKey, page: 1 });
  const page = paged.key === listKey ? paged.page : 1;
  const setPage = (next: number) => setPaged({ key: listKey, page: next });
  const sliceOf = <X,>(rows: X[]) =>
    rows.slice((page - 1) * TRACKING_PAGE_SIZE, page * TRACKING_PAGE_SIZE);
  const pager = (total: number) => (
    <Pager page={page} total={total} onPageChange={setPage} />
  );

  let body: React.ReactNode;
  if (S.trTab === 1)
    body = ready.length ? (
      <>
        {selectedTickets.length > 0 && (
          <BulkBar
            actions={
              <>
                <Button
                  variant="outline"
                  size="xs"
                  className="border-white/20 bg-white/[0.08] text-white hover:border-white/40"
                  onClick={() =>
                    selectedTickets.length
                      ? go('#t-' + selectedTickets[0].id)
                      : toast('Pick a load first')
                  }
                >
                  Invoice one by one
                </Button>
                <Button
                  size="xs"
                  disabled={selectedTickets.length < 2}
                  title={
                    selectedTickets.length < 2
                      ? 'Pick at least two loads'
                      : undefined
                  }
                  onClick={() => createCombined(shipper.id, selectedIds)}
                >
                  Generate combined invoice
                </Button>
              </>
            }
          >
            <b className="font-semibold">
              {selectedTickets.length} load
              {selectedTickets.length > 1 ? 's' : ''} selected
            </b>{' '}
            · balance{' '}
            <span className="font-semibold tabular-nums">
              {INR(sum(selectedTickets.map(outstanding)))}
            </span>
          </BulkBar>
        )}
        <CommonDataTable
          headers={[
            '',
            'Load',
            'Shipper invoice',
            'POD in',
            'Owner',
            'Chargeable',
            'Balance',
          ]}
          columnWidths={['5%', '21%', '20%', '10%', '14%', '15%', '15%']}
          className={cn(TABLE_CARD, rightCols(6, 7))}
        >
          {sliceOf(ready).map((ticket) => {
            const load = L(ticket),
              isDisabled = !!ticket.ownerId && !ticket.srv.canAct,
              isSelected = selectedIds.includes(ticket.id);
            return (
              <tr key={ticket.id} className={isSelected ? SEL_ROW : undefined}>
                <td>
                  <input
                    type="checkbox"
                    checked={isSelected}
                    disabled={isDisabled}
                    aria-label={`Select ${ticket.lid}`}
                    className="size-4"
                    onChange={(event) =>
                      toggle(ticket.id, event.target.checked)
                    }
                  />
                </td>
                <td>
                  <a className={LNK} href={'#t-' + ticket.id}>
                    <b>{ticket.lid}</b>
                  </a>
                  <div className={SUBMUT}>
                    LR {load.lr} · {load.from} → {load.to}
                  </div>
                  {load.remark !== 'Delivered without issues' && (
                    <Flags list={[['amber', load.remark]]} />
                  )}
                </td>
                <td className={cn(SM, '[overflow-wrap:anywhere]')}>
                  {load.shInv.join(', ')}
                </td>
                <td className="tabular-nums">{fds(load.podOn)}</td>
                <td>
                  {ticket.owner ? (
                    mine(ticket) ? (
                      'You'
                    ) : (
                      ticket.owner
                    )
                  ) : (
                    <span className={MUT}>Unclaimed</span>
                  )}
                  {isDisabled && (
                    <div className={SUBMUT}>Owner must combine</div>
                  )}
                </td>
                <td className={R}>{INR(chargeable(load))}</td>
                <td className={R}>{INR(outstanding(ticket))}</td>
              </tr>
            );
          })}
        </CommonDataTable>
        {pager(ready.length)}
      </>
    ) : (
      <Empty title={`No loads with POD in for ${shipper.name}`}>
        <span className={MUT}>
          Loads appear here once Tracking submits the POD image.
        </span>
      </Empty>
    );
  else if (S.trTab === 2)
    body = sent.length ? (
      <>
        <CommonDataTable
          headers={['Invoice', 'Load', 'Sent', 'Outstanding', 'Due', 'Stage']}
          className={cn(TABLE_CARD, rightCols(4))}
        >
          {sliceOf(sent).map((ticket) => (
            <tr
              key={ticket.id}
              className={CLICK_ROW}
              onClick={() => go('#t-' + ticket.id)}
            >
              <td>
                {ticket.inv!.no}
                {ticket.inv!.combined && (
                  <div className={SUBMUT}>{ticket.inv!.combined}</div>
                )}
              </td>
              <td>{ticket.lid}</td>
              <td className="tabular-nums">{fds(ticket.inv!.sentOn)}</td>
              <td className={R}>{INR(outstanding(ticket))}</td>
              <td>
                <DueCell t={ticket} />
              </td>
              <td>
                <StagePip t={ticket} />
              </td>
            </tr>
          ))}
        </CommonDataTable>
        {pager(sent.length)}
      </>
    ) : (
      <Empty title={`No open invoices for ${shipper.name}`} />
    );
  else
    body = combinedInvoices.length ? (
      <>
        <CommonDataTable
          headers={[
            'Combined invoice',
            'Loads',
            'Created',
            'Sent',
            'Total balance',
            'Status',
          ]}
          className={cn(TABLE_CARD, rightCols(5))}
        >
          {sliceOf(combinedInvoices).map((combined) => (
            <tr
              key={combined.id}
              className={CLICK_ROW}
              onClick={() => go('#combined-' + combined.id)}
            >
              <td>
                <b className="font-semibold">{combined.number}</b>
              </td>
              <td>{combined.tickets.length}</td>
              <td className="tabular-nums">{fds(combined.created)}</td>
              <td className="tabular-nums">
                {combined.sentOn ? fds(combined.sentOn) : '—'}
              </td>
              <td className={R}>
                {INR(
                  sum(combined.tickets.map((ticketId) => dueAmt(TK[ticketId])))
                )}
              </td>
              <td>
                <Tag
                  tone={CMB_STATUS[combined.status][0]}
                  label={String(CMB_STATUS[combined.status][1])}
                />
              </td>
            </tr>
          ))}
        </CommonDataTable>
        {pager(combinedInvoices.length)}
      </>
    ) : (
      <Empty title={`No combined invoices for ${shipper.name}`} />
    );

  return (
    <>
      <div className="mb-[16px] flex flex-wrap items-end justify-between gap-[12px]">
        <div />
        <CommonFormField label="Shipper" className="min-w-[320px]">
          <CommonDropdown
            value={shipper.id}
            onValueChange={(value) => set({ trSh: value, trSel: [] })}
            options={opts(
              shippers.map((candidate): [string, string] => [
                candidate.id,
                `${candidate.name}${candidate.weekly ? ' · weekly billing' : ''}`,
              ])
            )}
          />
        </CommonFormField>
      </div>
      <div className={cn(CARD, 'p-[20px]')}>
        <CommonTabs
          activeId={String(S.trTab)}
          onSelect={(tabId) => set({ trTab: Number(tabId) })}
          items={[
            { id: '1', label: 'Ready to invoice', count: ready.length },
            { id: '2', label: 'Invoice sent', count: sent.length },
            {
              id: '3',
              label: 'Combined invoices',
              count: combinedInvoices.length,
            },
          ]}
        />
        <div className="mt-[16px] min-w-0">{body}</div>
      </div>
    </>
  );
}
