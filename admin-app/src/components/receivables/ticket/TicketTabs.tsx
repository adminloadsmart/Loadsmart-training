'use client';

import * as React from 'react';
import {
  reminderDone,
  reminderRemove,
} from '@/components/receivables/model/actions';
import {
  FollowUpForm,
  ReminderForm,
} from '@/components/receivables/drawers/FollowUpDrawer';
import { AttachmentDrawer } from '@/components/receivables/drawers/CloseDrawers';
import { canAct } from '@/components/receivables/model/rules';
import { open } from '@/components/receivables/model/store';
import type { Ticket, Tone } from '@/components/receivables/model/types';
import { fd, fds, TODAY } from '@/components/receivables/model/util';
import {
  BIG,
  CARD,
  Chip,
  Empty,
  HSTACK,
  LINK_BTN,
  MUT,
  SM,
  Src,
  STACK,
} from '@/components/receivables/ui';
import { cn } from '@/lib/utils';
import { Button } from '@/components/receivables/ui-button';
import { Tag } from '@/components/receivables/ui';
import { CommonSectionCard } from '@/components/admin/ui/CommonSectionCard';

/* ---------- follow-ups tab ---------- */
export const FU_TONE: Record<string, Tone> = {
  Call: 'blue',
  Email: 'teal',
  WhatsApp: 'green',
};

export function Reminders({
  t: ticket,
  readOnly,
}: {
  t: Ticket;
  readOnly: boolean;
}) {
  const reminders = [...ticket.rems].sort(
    (left, right) =>
      Number(!!left.done) - Number(!!right.done) || +left.on - +right.on
  );
  return (
    <CommonSectionCard
      title="Reminders"
      action={
        <span className={cn(SM, MUT)}>
          Shows on your Receivables page when due
        </span>
      }
    >
      {!readOnly && <ReminderForm key={ticket.rems.length} t={ticket} />}
      {reminders.length > 0 && (
        <div className={readOnly ? '-mt-[6px]' : 'mt-[14px]'}>
          {reminders.map((reminder) => {
            const isDueToday = !reminder.done && reminder.on <= TODAY,
              isMissed = !reminder.done && reminder.on < TODAY;
            return (
              <div
                key={reminder.id}
                className="flex items-start justify-between gap-[12px] border-t border-[#e8edf4] py-[10px]"
              >
                <div className="min-w-0">
                  <div className={cn(HSTACK, 'gap-[8px]')}>
                    <Tag
                      tone={
                        reminder.done
                          ? 'muted'
                          : isMissed
                            ? 'red'
                            : isDueToday
                              ? 'blue'
                              : 'muted'
                      }
                      label={String(
                        reminder.done
                          ? 'Done'
                          : isMissed
                            ? 'Missed'
                            : isDueToday
                              ? 'Due today'
                              : 'Upcoming'
                      )}
                    />
                    <b className="text-[13px] font-semibold">
                      {reminder.type} {reminder.to}
                    </b>
                  </div>
                  <div className={cn(SM, MUT, 'mt-[4px]')}>
                    {fd(reminder.on)}, {reminder.tm}
                    {reminder.note ? ' · ' + reminder.note : ''}
                    {reminder.done ? ` · done ${fds(reminder.done.on)}` : ''}
                  </div>
                </div>
                {!readOnly && !reminder.done && (
                  <span className={cn(HSTACK, 'flex-none gap-[12px]')}>
                    <Button
                      variant="ghost"
                      size="sm"
                      className={LINK_BTN}
                      onClick={() => reminderDone(ticket, reminder.id)}
                    >
                      Mark done
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className={cn(LINK_BTN, MUT)}
                      onClick={() => reminderRemove(ticket, reminder.id)}
                    >
                      Remove
                    </Button>
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}
    </CommonSectionCard>
  );
}

export function FollowUps({ t: ticket }: { t: Ticket }) {
  const [filter, setFilter] = React.useState('all');
  const inv = ticket.kind === 'B' && ticket.inv;
  const status = ticket.closed
    ? ticket.kind === 'A'
      ? 'Advance received'
      : 'Paid'
    : !inv
      ? ticket.kind === 'A'
        ? 'Advance'
        : 'Not invoiced yet'
      : ticket.recv
        ? 'Invoice received'
        : 'Invoice sent';
  const countOf = (method: string) =>
    ticket.fus.filter((followUp) => method === 'all' || followUp.m === method)
      .length;
  const filteredFollowUps = ticket.fus.filter(
    (followUp) => filter === 'all' || followUp.m === filter
  );
  const canLog = canAct(ticket);
  return (
    <div className="grid grid-cols-2 items-start gap-[20px] max-[1180px]:grid-cols-1">
      <div className={STACK}>
        <div className={cn(CARD, 'p-[20px]')}>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(140px,1fr))] gap-[14px]">
            <div>
              <div className={cn(SM, MUT)}>Follow-ups</div>
              <div className={cn(BIG, 'text-[22px]')}>{ticket.fus.length}</div>
            </div>
            <div>
              <div className={cn(SM, MUT)}>Last contacted</div>
              <div className="mt-[6px] font-semibold tabular-nums">
                {ticket.fus[0]
                  ? `${fds(ticket.fus[0].on)}, ${ticket.fus[0].tm}`
                  : '—'}
              </div>
            </div>
            <div>
              <div className={cn(SM, MUT)}>Shipper status</div>
              <div className="mt-[6px]">
                <Tag
                  tone={/received|Paid/i.test(status) ? 'green' : 'muted'}
                  label={String(status)}
                />
              </div>
            </div>
            {ticket.kind === 'B' && (
              <div>
                <div className={cn(SM, MUT)}>Invoice received</div>
                <div className="mt-[6px] text-[13px]">
                  {ticket.recv
                    ? `${ticket.recv.how}, ${fds(ticket.recv.on)}`
                    : inv
                      ? 'Not confirmed yet'
                      : 'Not sent yet'}
                </div>
              </div>
            )}
          </div>
        </div>
        {ticket.closed ? (
          <div className={cn(CARD, 'p-[20px]')}>
            <Tag tone="muted" label={`Closed ${fds(ticket.closed.on)}`} />{' '}
            <span className={cn(SM, MUT, 'ml-[8px]')}>Read only</span>
          </div>
        ) : !ticket.srv.canAct ? (
          <div className={cn(CARD, SM, MUT, 'p-[20px]')}>
            {ticket.owner
              ? `Owned by ${ticket.owner}. Only the owner can log follow-ups.`
              : 'Claim this ticket to log follow-ups.'}
          </div>
        ) : (
          <CommonSectionCard title="Log a follow-up">
            <FollowUpForm key={ticket.fus.length} t={ticket} preset="" />
          </CommonSectionCard>
        )}
        {(canLog || ticket.rems.length > 0) && (
          <Reminders t={ticket} readOnly={!canLog} />
        )}
      </div>
      <div className={cn(CARD, 'sticky top-0 p-[20px]')}>
        <div className="mb-[14px]">
          <h2 className="font-poppins text-[15px] font-semibold">
            Follow-up log
          </h2>
        </div>
        <div className={cn(HSTACK, 'mb-[6px] gap-[8px]')}>
          {[
            ['all', 'All'],
            ['Call', 'Calls'],
            ['Email', 'Emails'],
            ['WhatsApp', 'WhatsApp'],
            ['Other', 'Other'],
          ].map(([filterKey, label]) => (
            <button
              key={filterKey}
              type="button"
              onClick={() => setFilter(filterKey)}
              className={cn(
                'inline-flex h-[32px] flex-none items-center gap-[8px] rounded-full border-[1.5px] border-[#e8edf4] bg-white px-[12px] text-[12.5px] font-semibold',
                filter === filterKey
                  ? 'border-[#dbeafe] bg-[#eff6ff] text-[#1d4fd8]'
                  : countOf(filterKey)
                    ? 'text-[#111827]'
                    : 'text-[#64748b]'
              )}
            >
              {label}
              <b className="rounded-full bg-[#f1f5f9] px-[8px] py-px text-[11px] font-bold text-[#64748b]">
                {countOf(filterKey)}
              </b>
            </button>
          ))}
        </div>
        <div className="max-h-[calc(100vh-260px)] overflow-auto">
          {filteredFollowUps.length ? (
            filteredFollowUps.map((followUp, index) => (
              <div
                key={index}
                className="grid grid-cols-[92px_minmax(0,1fr)] gap-[12px] border-t border-[#e8edf4] py-[14px]"
              >
                <div>
                  <Tag
                    tone={FU_TONE[followUp.m] || 'muted'}
                    label={String(followUp.m)}
                  />
                </div>
                <div>
                  <b className="font-semibold">{followUp.to}</b>
                  <div className="mt-[4px] text-[13px]">{followUp.note}</div>
                  {followUp.att && (
                    <div className="mt-[6px]">
                      <Chip
                        clip
                        onClick={open(<AttachmentDrawer f={followUp} />)}
                      >
                        {followUp.att.name}
                      </Chip>
                    </div>
                  )}
                  <div className={cn(SM, MUT, 'mt-[6px]')}>
                    {fd(followUp.on)}, {followUp.tm} · {followUp.by}
                    {followUp.recv && (
                      <>
                        {' · '}
                        <Tag tone="green" label="Shipper confirmed receipt" />
                      </>
                    )}
                  </div>
                </div>
              </div>
            ))
          ) : (
            <Empty
              title={
                ticket.fus.length
                  ? 'Nothing of this type'
                  : 'No follow-ups logged yet'
              }
              className="px-[10px] py-[30px]"
            />
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------- activity tab ---------- */
export function eventDot(description: string, by: string): [string, string] {
  if (/bounced|cancelled|Reopened/i.test(description))
    return ['bg-[#c81e1e] text-white', '!'];
  if (/short|overdue|written off|excess/i.test(description))
    return ['bg-[#fef3c7] text-[#b45309]', '!'];
  if (
    /closed|recorded|received|cleared|collected|emailed|sent/i.test(description)
  )
    return ['bg-[#16a34a] text-white', '✓'];
  if (/^Auto/.test(by))
    return ['border-2 border-[#e8edf4] bg-white text-[#64748b]', '•'];
  return ['bg-[#2563eb] text-white', '•'];
}

export function Activity({ t: ticket }: { t: Ticket }) {
  return (
    <CommonSectionCard
      title="Activity"
      action={<Src>System record</Src>}
      className="max-w-[880px]"
    >
      {ticket.act.map((event, index) => {
        const [dotClass, mark] = eventDot(event.t, event.by);
        return (
          <div key={index} className="flex gap-[14px]">
            <div className="flex w-[26px] flex-none flex-col items-center">
              <span
                className={cn(
                  'flex size-[22px] flex-none items-center justify-center rounded-full text-[11px] font-bold',
                  dotClass
                )}
              >
                {mark}
              </span>
              {index < ticket.act.length - 1 && (
                <span className="min-h-[14px] w-[2px] flex-1 bg-[#e8edf4]" />
              )}
            </div>
            <div className="min-w-0 pb-[14px] text-[13.5px]">
              <b className="block font-semibold">{event.t}</b>
              <span className="mt-px block text-[12.5px] text-[#64748b]">
                {fd(event.on)}, {event.tm} · {event.by}
              </span>
            </div>
          </div>
        );
      })}
    </CommonSectionCard>
  );
}
