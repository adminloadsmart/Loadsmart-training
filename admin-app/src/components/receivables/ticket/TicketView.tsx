'use client';

import * as React from 'react';
import { Phone } from 'lucide-react';
import { claim } from '@/components/receivables/model/actions';
import { FollowUpDrawer } from '@/components/receivables/drawers/FollowUpDrawer';
import { ReopenDrawer } from '@/components/receivables/drawers/CloseDrawers';
import { Overview } from '@/components/receivables/ticket/Overview';
import { SH, TK } from '@/components/receivables/data/records';
import {
  canAct,
  flags,
  L,
  stageTag,
  tlabel,
} from '@/components/receivables/model/rules';
import { open, S } from '@/components/receivables/model/store';
import { CARD, Empty, H1, HSTACK, LNK } from '@/components/receivables/ui';
import { CommonTabs } from '@/components/admin/ui/CommonTabs';
import { cn } from '@/lib/utils';
import { Button } from '@/components/receivables/ui-button';
import { Tag } from '@/components/receivables/ui';
import { NextStep } from '@/components/receivables/ticket/NextStep';
import {
  BACK,
  Crumb,
  Owner,
  OwnerMenu,
  Trail,
} from '@/components/receivables/ticket/TicketHeader';
import {
  Activity,
  FollowUps,
} from '@/components/receivables/ticket/TicketTabs';

export function TicketView({ id }: { id: string }) {
  const [tab, setTab] = React.useState<'ov' | 'fu' | 'ac'>('ov');
  const ticket = TK[id];
  const back = (
    <Crumb href={S.lastList}>{BACK[S.lastList] || 'Back to the queue'}</Crumb>
  );
  if (!ticket)
    return (
      <>
        {back}
        <div className={cn(CARD, 'p-[20px]')}>
          <Empty title={`No ticket ${id}`} />
        </div>
      </>
    );
  const load = L(ticket),
    shipper = SH[load.sh],
    [tone, label] = stageTag(ticket);
  const meta = [
    <a key="s" className={LNK} href={'#shipper-' + shipper.id}>
      {shipper.name}
    </a>,
    `${load.from} → ${load.to}`,
    `LR ${load.lr}`,
    ticket.inv && `Invoice ${ticket.inv.no}`,
    shipper.pod === 'original' ? 'Original POD shipper' : 'POD image shipper',
  ].filter(Boolean);
  return (
    <>
      {back}
      <section
        className={cn(
          CARD,
          'flex flex-wrap items-start gap-[18px] px-[22px] py-[20px]'
        )}
      >
        <div>
          <h1 className={H1}>{tlabel(ticket)}</h1>
          <div className="mt-[6px] flex flex-wrap gap-x-[16px] gap-y-[6px] text-[13.5px] text-[#5c6779]">
            {meta.map((text, index) => (
              <span key={index}>{text}</span>
            ))}
          </div>
          <div className="mt-[12px] flex flex-wrap gap-[8px]">
            <Tag tone={tone} label={String(label)} />
            {flags(ticket).map(([flagTone, flagText]) => (
              <Tag tone={flagTone} label={String(flagText)} key={flagText} />
            ))}
          </div>
        </div>
        <div className="flex-1" />
        <div className={HSTACK}>
          {ticket.closed ? (
            <Owner label="Closed by" name={ticket.closed.by}>
              {ticket.kind === 'B' && ticket.srv.canAct && (
                <Button
                  variant="ghost"
                  size="xs"
                  onClick={open(<ReopenDrawer t={ticket} />)}
                >
                  Reopen
                </Button>
              )}
            </Owner>
          ) : !ticket.owner ? (
            <Button size="sm" onClick={() => claim(ticket)}>
              Claim ticket
            </Button>
          ) : (
            <Owner label="Claimed by" name={ticket.owner}>
              {ticket.srv.canAct && <OwnerMenu t={ticket} />}
            </Owner>
          )}
          {canAct(ticket) && (
            <Button
              variant="outline"
              size="sm"
              onClick={open(<FollowUpDrawer t={ticket} />)}
            >
              <Phone />
              Log follow-up
            </Button>
          )}
        </div>
      </section>
      <NextStep t={ticket} />
      <Trail t={ticket} />
      <CommonTabs
        variant="underline"
        className="mb-4 mt-5"
        activeId={tab}
        onSelect={setTab}
        items={[
          { id: 'ov', label: 'Overview' },
          { id: 'fu', label: 'Follow-ups', count: ticket.fus.length },
          { id: 'ac', label: 'Activity', count: ticket.act.length },
        ]}
      />
      {tab === 'fu' ? (
        <FollowUps t={ticket} />
      ) : tab === 'ac' ? (
        <Activity t={ticket} />
      ) : (
        <Overview t={ticket} />
      )}
    </>
  );
}
