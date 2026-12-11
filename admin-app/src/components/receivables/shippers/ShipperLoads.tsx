'use client';

import * as React from 'react';
import { StagePip } from '@/components/receivables/tracker/TrackerView';
import { LD } from '@/components/receivables/data/records';
import {
  advRecv,
  advT,
  balT,
  collectingWithBal,
  dueAmt,
  outstanding,
  stage,
  settled,
} from '@/components/receivables/model/rules';
import { go, S, set } from '@/components/receivables/model/store';
import type {
  Load,
  Shipper,
  Ticket,
} from '@/components/receivables/model/types';
import {
  add,
  fds,
  INR,
  iso,
  pdate,
  STAGES,
  sum,
  TODAY,
} from '@/components/receivables/model/util';
import {
  CARD,
  CLICK_ROW,
  Empty,
  HSTACK,
  MUT,
  opts,
  Pager,
  R,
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
import { Input } from '@/components/admin/ui/Input';
import { CommonDropdown } from '@/components/admin/ui/CommonDropdown';
import { TRACKING_PAGE_SIZE } from '@/data/tracking-content';

/* ---------- loads of one shipper ---------- */
export const loadStage = (load: Load) => {
  const balanceTicket = balT(load),
    advanceTicket = advT(load);
  return balanceTicket
    ? stage(balanceTicket)
    : advanceTicket
      ? stage(advanceTicket)
      : 0;
};

export function loadInfo(load: Load) {
  const advanceTicket = advT(load),
    balanceTicket = balT(load);
  const open =
    (!advanceTicket && !balanceTicket) ||
    [advanceTicket, balanceTicket].some((ticket) => ticket && !ticket.closed) ||
    !balanceTicket;
  const collected =
    advRecv(load) + (balanceTicket ? settled(balanceTicket) : 0);
  const outstandingAmount =
    (advanceTicket && !advanceTicket.closed && !collectingWithBal(advanceTicket)
      ? outstanding(advanceTicket)
      : 0) +
    (balanceTicket && !balanceTicket.closed
      ? Math.max(0, outstanding(balanceTicket))
      : 0);
  return {
    load,
    advanceTicket,
    balanceTicket,
    open,
    collected,
    outstandingAmount,
  };
}

export const PRESETS: [string, string][] = [
  ['all', 'All time'],
  ['7', 'Last 7 days'],
  ['30', 'Last 30 days'],
  ['month', 'This month'],
  ['custom', 'Custom range'],
];

export function range(value: string) {
  if (value === 'custom') return { shRange: value };
  if (value === 'all') return { shRange: value, shFrom: '', shTo: '' };
  const from =
    value === 'month'
      ? new Date(TODAY.getFullYear(), TODAY.getMonth(), 1)
      : add(TODAY, -Number(value));
  return { shRange: value, shFrom: iso(from), shTo: iso(TODAY) };
}

export function Advance({ load, ticket }: { load: Load; ticket?: Ticket }) {
  if (!load.adv) return <span className={MUT}>None</span>;
  if (!ticket) return <span className={MUT}>—</span>;
  if (ticket.closed)
    return (
      <>
        <span className="tabular-nums">
          {INR(sum(ticket.pays.map((payment) => payment.amt)))}
        </span>
        <div className={SUBMUT}>
          {ticket.closed.how === 'withBalance'
            ? 'with balance'
            : 'received ' + fds(ticket.pays[0]?.on)}
        </div>
      </>
    );
  const isCollectingWithBalance = collectingWithBal(ticket);
  return (
    <Tag
      tone={isCollectingWithBalance ? 'blue' : 'amber'}
      label={String(
        isCollectingWithBalance
          ? 'In balance'
          : 'Due ' + INR(outstanding(ticket))
      )}
    />
  );
}

export function Loads({ s: shipper }: { s: Shipper }) {
  const from = pdate(S.shFrom),
    to = pdate(S.shTo);
  const rows = Object.values(LD)
    .filter(
      (load) =>
        load.sh === shipper.id &&
        (!from || load.loaded >= from) &&
        (!to || load.loaded <= to)
    )
    .filter((load) => !S.shStage || loadStage(load) === Number(S.shStage))
    .sort((left, right) => +right.loaded - +left.loaded)
    .map(loadInfo);
  const shown = rows.filter(
    (row) => S.shTab === 'all' || (S.shTab === 'open') === row.open
  );
  const counts = {
    all: rows.length,
    open: rows.filter((row) => row.open).length,
    closed: rows.filter((row) => !row.open).length,
  };
  const totals = {
    collected: sum(shown.map((row) => row.collected)),
    outstanding: sum(shown.map((row) => row.outstandingAmount)),
  };
  // A new shipper, tab, range or stage starts back at page 1.
  const listKey = `${shipper.id}|${S.shTab}|${S.shFrom}|${S.shTo}|${S.shStage}`;
  const [paged, setPaged] = React.useState({ key: listKey, page: 1 });
  const page = paged.key === listKey ? paged.page : 1;
  const setPage = (next: number) => setPaged({ key: listKey, page: next });
  const pageRows = shown.slice(
    (page - 1) * TRACKING_PAGE_SIZE,
    page * TRACKING_PAGE_SIZE
  );
  return (
    <div className={cn(CARD, 'p-[20px]')}>
      <div className="mb-[14px] flex flex-wrap items-center justify-between gap-[10px]">
        <h2 className="font-poppins text-[15px] font-semibold">Loads</h2>
        <CommonTabs
          activeId={S.shTab}
          onSelect={(tab) => set({ shTab: tab })}
          items={[
            { id: 'all', label: 'All', count: counts.all },
            { id: 'open', label: 'Open', count: counts.open },
            { id: 'closed', label: 'Closed', count: counts.closed },
          ]}
        />
      </div>
      <div className={cn(HSTACK, 'mb-[14px] items-end justify-between')}>
        <div className={cn(HSTACK, 'gap-[8px]')}>
          {PRESETS.map(([presetKey, label]) => (
            <Button
              key={presetKey}
              size="xs"
              variant={S.shRange === presetKey ? 'default' : 'outline'}
              onClick={() => set(range(presetKey))}
            >
              {label}
            </Button>
          ))}
        </div>
        <CommonDropdown
          ariaLabel="Stage"
          value={S.shStage}
          onValueChange={(value) => set({ shStage: value })}
          options={opts([
            ['', 'All stages'],
            ['0', 'In transit, no ticket'],
            ...STAGES.map((label, index): [string, string] => [
              String(index + 1),
              label,
            ]),
          ])}
          triggerClassName="w-auto max-w-[220px]"
        />
      </div>
      {S.shRange === 'custom' && (
        <div className={cn(HSTACK, 'mb-[14px] items-end')}>
          <CommonFormField label="Loaded from" className="w-[200px]">
            <Input
              type="date"
              max={iso(TODAY)}
              value={S.shFrom}
              onChange={(event) => {
                const value = event.target.value;
                set({
                  shFrom: value,
                  shTo: S.shTo && value > S.shTo ? value : S.shTo,
                });
              }}
            />
          </CommonFormField>
          <CommonFormField label="To" className="w-[200px]">
            <Input
              type="date"
              max={iso(TODAY)}
              value={S.shTo}
              onChange={(event) => {
                const value = event.target.value;
                set({
                  shTo: value,
                  shFrom: S.shFrom && value < S.shFrom ? value : S.shFrom,
                });
              }}
            />
          </CommonFormField>
        </div>
      )}
      {shown.length ? (
        <CommonDataTable
          headers={[
            'Load',
            'Loaded',
            'Advance',
            'Balance',
            'Collected',
            'Pending',
            'Status',
          ]}
          columnWidths={['auto', 'auto', '16%', '19%', '13%', '13%', '10%']}
          className={cn(TABLE_CARD, rightCols(5, 6))}
        >
          {pageRows.map(
            ({
              load,
              advanceTicket,
              balanceTicket,
              open,
              collected,
              outstandingAmount,
            }) => {
              const linkedTicket = balanceTicket || advanceTicket;
              return (
                <tr
                  key={load.id}
                  className={linkedTicket ? CLICK_ROW : undefined}
                  onClick={
                    linkedTicket ? () => go('#t-' + linkedTicket.id) : undefined
                  }
                >
                  <td>
                    <b className="font-semibold">{load.id}</b>
                    <div className={SUBMUT}>
                      LR {load.lr} · {load.from} → {load.to}
                    </div>
                  </td>
                  <td className="whitespace-nowrap tabular-nums">
                    {fds(load.loaded)}
                  </td>
                  <td>
                    <Advance load={load} ticket={advanceTicket} />
                  </td>
                  <td>
                    {balanceTicket ? (
                      <>
                        <StagePip t={balanceTicket} />
                        <div className={cn(SUBMUT, 'mt-[3px]')}>
                          {balanceTicket.inv
                            ? `${balanceTicket.inv.no} · ${INR(dueAmt(balanceTicket))}`
                            : 'Not invoiced'}
                        </div>
                      </>
                    ) : (
                      <Tag
                        tone="muted"
                        label={String(load.podOn ? 'POD in' : 'In transit')}
                      />
                    )}
                  </td>
                  <td className={R}>{collected ? INR(collected) : '—'}</td>
                  <td
                    className={cn(
                      R,
                      outstandingAmount > 0 && 'font-semibold text-[#b91c1c]'
                    )}
                  >
                    {outstandingAmount ? INR(outstandingAmount) : '—'}
                  </td>
                  <td>
                    <Tag
                      tone={open ? 'blue' : 'green'}
                      label={String(open ? 'Open' : 'Closed')}
                    />
                  </td>
                </tr>
              );
            }
          )}
          <tr className="font-semibold">
            <td colSpan={4}>
              {shown.length} load{shown.length === 1 ? '' : 's'}
            </td>
            <td className={R}>{INR(totals.collected)}</td>
            <td className={R}>{INR(totals.outstanding)}</td>
            <td />
          </tr>
        </CommonDataTable>
      ) : (
        <Empty title="No loads in this range">
          <p>Widen the dates or pick All time.</p>
        </Empty>
      )}
      <Pager page={page} total={shown.length} onPageChange={setPage} />
    </div>
  );
}
