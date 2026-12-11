'use client';

import * as React from 'react';
import { Inbox, Search } from 'lucide-react';
import { TK } from '@/components/receivables/data/records';
import {
  dueDate,
  mine,
  overdue,
  stage,
} from '@/components/receivables/model/rules';
import { session } from '@/components/receivables/model/session';
import { CommonDropdown } from '@/components/admin/ui/CommonDropdown';
import { S, set, startOnEveryone } from '@/components/receivables/model/store';
import { add, STAGES, TODAY } from '@/components/receivables/model/util';
import { CARD, FNT, LINK_BTN, Pager } from '@/components/receivables/ui';
import { cn } from '@/lib/utils';
import { Button } from '@/components/receivables/ui-button';
import { TRACKING_PAGE_SIZE } from '@/data/tracking-content';
import {
  AdvanceRows,
  filt,
  KPIS,
  tabRows,
  TicketRows,
} from '@/components/receivables/queue/QueueRows';

export const VIT =
  'flex w-full items-center gap-[10px] rounded-[10px] px-[10px] py-[8px] text-left text-[13.5px] font-medium hover:bg-[#f1f5f9]';

export const VIT_ON =
  'bg-[#eff6ff] font-semibold text-[#1d4fd8] hover:bg-[#eff6ff]';

export const VGRP =
  'px-[10px] pb-[6px] pt-[12px] text-[11px] font-bold uppercase tracking-[0.1em] text-[#64748b]';

export function QueueView() {
  // Super Admin owns nothing, so starts on every ticket.
  if (session.isSA) startOnEveryone();
  const allTickets = Object.values(TK).filter((ticket) =>
    session.isSA ? !S.member || ticket.ownerId === S.member : mine(ticket)
  );
  const base = filt(tabRows(S.qtab));
  const searching = !!S.qq.trim();
  const activeKpi = S.qk ? KPIS[S.qk] : null;
  const show = (
    activeKpi
      ? filt(allTickets.filter(activeKpi.filter))
      : searching
        ? base
        : base.filter((ticket) => stage(ticket) === S.qf)
  ).sort(
    (left, right) =>
      overdue(right) - overdue(left) ||
      +(dueDate(left) || add(TODAY, 999)) - +(dueDate(right) || add(TODAY, 999))
  );
  const tabName = { me: 'My work', un: 'Unclaimed', all: 'Everyone' }[S.qtab];
  const title = activeKpi
    ? activeKpi.label
    : searching
      ? 'Search results'
      : STAGES[S.qf - 1];
  const sub = activeKpi
    ? `${session.isSA ? 'All tickets' : 'Your tickets'} · ${activeKpi.summary(show)}`
    : searching
      ? `${tabName}, all stages`
      : tabName;
  const totalCount = show.length;

  // A new tab, filter, KPI or search starts back at page 1.
  const listKey = `${S.qtab}|${S.member}|${S.qk ?? ''}|${S.qf}|${S.qq}`;
  const [paged, setPaged] = React.useState({ key: listKey, page: 1 });
  const page = paged.key === listKey ? paged.page : 1;
  const setPage = (next: number) => setPaged({ key: listKey, page: next });
  const pageRows = show.slice(
    (page - 1) * TRACKING_PAGE_SIZE,
    page * TRACKING_PAGE_SIZE
  );

  return (
    <div className="grid grid-cols-[240px_minmax(0,1fr)] items-start gap-[20px]">
      <aside aria-label="Views" className={cn(CARD, 'sticky top-0 p-[10px]')}>
        <div
          role="group"
          aria-label="Whose tickets"
          className="mx-[4px] mb-[6px] mt-[4px] flex gap-[4px] rounded-[11px] bg-[#f1f5f9] p-[4px]"
        >
          {(['me', 'un', 'all'] as const).map((tabKey) => (
            <button
              key={tabKey}
              type="button"
              aria-pressed={S.qtab === tabKey}
              onClick={() => set({ qtab: tabKey, qk: null, qtabPicked: true })}
              className={cn(
                'flex flex-1 flex-col items-center gap-px whitespace-nowrap rounded-[8px] px-[4px] py-[7px] text-[12.5px] font-semibold text-[#5c6779]',
                S.qtab === tabKey &&
                  'bg-white text-[#111827] shadow-[0_1px_2px_rgba(17,24,39,0.08)]'
              )}
            >
              {{ me: 'My work', un: 'Unclaimed', all: 'Everyone' }[tabKey]}
              <b className="text-[11px] text-[#64748b]">
                {filt(tabRows(tabKey)).length}
              </b>
            </button>
          ))}
        </div>
        {session.isSA && S.qtab === 'all' && (
          <div className="px-[4px] pb-[6px]">
            <CommonDropdown
              value={S.member || 'all'}
              onValueChange={(value) =>
                set({ member: value === 'all' ? '' : value })
              }
              options={[
                { value: 'all', label: 'All members' },
                ...session.members.map((member) => ({
                  value: member.id,
                  label: member.name,
                })),
              ]}
            />
          </div>
        )}
        <div className={VGRP}>Needs attention</div>
        {Object.entries(KPIS).map(([kpiKey, kpi]) => {
          const matchCount = allTickets.filter(kpi.filter).length,
            isActive = S.qk === kpiKey;
          return (
            <button
              key={kpiKey}
              type="button"
              title={kpi.summary(allTickets.filter(kpi.filter))}
              onClick={() => set({ qk: isActive ? null : kpiKey })}
              className={cn(VIT, isActive && VIT_ON)}
            >
              {kpi.label}
              <span
                className={cn(
                  'ml-auto text-[11.5px] font-bold tabular-nums',
                  isActive
                    ? 'text-[#1d4fd8]'
                    : matchCount && (kpiKey === 'od' || kpiKey === 'ao')
                      ? 'text-[#b91c1c]'
                      : 'text-[#64748b]'
                )}
              >
                {matchCount}
              </span>
            </button>
          );
        })}
        <div className="mx-[6px] my-[8px] h-px bg-[#e8edf4]" />
        <div className={VGRP}>Stages</div>
        {STAGES.map((name, index) => {
          const isActive = !S.qk && !searching && S.qf === index + 1;
          return (
            <button
              key={name}
              type="button"
              onClick={() => set({ qf: index + 1, qk: null, qq: '' })}
              className={cn(
                VIT,
                'pl-[26px] text-[13px] text-[#5c6779]',
                isActive && VIT_ON
              )}
            >
              {name}
              <span
                className={cn(
                  'ml-auto text-[11.5px] font-bold tabular-nums',
                  isActive ? 'text-[#1d4fd8]' : 'text-[#64748b]'
                )}
              >
                {base.filter((ticket) => stage(ticket) === index + 1).length}
              </span>
            </button>
          );
        })}
      </aside>

      <section aria-label={title} className={cn(CARD, 'overflow-hidden')}>
        <div className="flex flex-wrap items-center gap-[14px] border-b border-[#e8edf4] px-[20px] py-[16px]">
          <h2 className="font-poppins text-[16px] font-semibold leading-[1.2]">
            {title}
          </h2>
          <span className={cn('text-[13px]', FNT)}>
            {sub} · {totalCount} ticket{totalCount === 1 ? '' : 's'}
          </span>
          <div className="flex-1" />
          <label className="flex min-h-[38px] min-w-[340px] items-center gap-[8px] rounded-[11px] border-[1.5px] border-[#e8edf4] bg-white px-[12px] focus-within:border-[#2563eb] focus-within:shadow-[0_0_0_3.6px_#dbeafe]">
            <span className="sr-only">Search tickets</span>
            <Search className="size-[16px] flex-none text-[#64748b]" />
            <input
              autoComplete="off"
              placeholder="Search load, LR, shipper, invoice, UTR or AWB"
              value={S.qq}
              onChange={(event) => set({ qq: event.target.value })}
              className="w-full border-0 bg-transparent py-[8px] text-[13.5px] outline-none"
            />
          </label>
        </div>
        {(activeKpi || searching) && (
          <div className="flex items-center justify-between gap-[12px] border-b border-[#dbeafe] bg-[#eff6ff] px-[20px] py-[10px] text-[13.5px] text-[#1d4fd8]">
            <span>
              {activeKpi ? (
                <>
                  Showing <b>{activeKpi.label.toLowerCase()}</b>
                </>
              ) : (
                `${totalCount} result${totalCount === 1 ? '' : 's'} for “${S.qq}” in ${tabName}`
              )}
            </span>
            <Button
              variant="ghost"
              size="sm"
              className={LINK_BTN}
              onClick={() => set(activeKpi ? { qk: null } : { qq: '' })}
            >
              {activeKpi ? 'Back to stages' : 'Clear search'}
            </Button>
          </div>
        )}
        {totalCount ? (
          <>
            <div className="relative overflow-x-auto">
              {S.qf === 2 && !activeKpi && !searching ? (
                <AdvanceRows show={pageRows} />
              ) : (
                <TicketRows show={pageRows} />
              )}
            </div>
            <Pager page={page} total={totalCount} onPageChange={setPage} />
          </>
        ) : (
          <div className="px-[20px] py-[56px] text-center">
            <Inbox className="mx-auto mb-[12px] size-[44px] text-[#cbd5e1]" />
            <h3 className="mb-[6px] font-poppins text-[16px] font-semibold">
              {activeKpi
                ? 'Nothing here right now'
                : searching
                  ? 'No tickets match'
                  : `Nothing in ${STAGES[S.qf - 1]}`}
            </h3>
            <p className={cn('mx-auto max-w-[44ch]', FNT)}>
              {searching
                ? 'Search covers load, LR, shipper, invoice, UTR, cheque, AWB and owner.'
                : S.qtab === 'all'
                  ? ''
                  : 'Try another stage or switch to Everyone.'}
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
