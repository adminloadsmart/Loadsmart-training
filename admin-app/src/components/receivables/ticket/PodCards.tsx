'use client';

import * as React from 'react';
import {
  CourierDrawer,
  PodReceivedDrawer,
} from '@/components/receivables/drawers/pod/CourierDrawer';
import { PodSendDrawer } from '@/components/receivables/drawers/pod/PodSendDrawer';
import { canAct, L } from '@/components/receivables/model/rules';
import { open } from '@/components/receivables/model/store';
import type { Ticket } from '@/components/receivables/model/types';
import { days, fd, fds, TODAY } from '@/components/receivables/model/util';
import { HSTACK, Kv, Note, RED, Src } from '@/components/receivables/ui';
import { cn } from '@/lib/utils';
import { Button } from '@/components/receivables/ui-button';
import { Tag } from '@/components/receivables/ui';
import { CommonSectionCard } from '@/components/admin/ui/CommonSectionCard';
import { CommonCopyButton } from '@/components/admin/ui/CommonCopyButton';

export function PodStep({
  n,
  status,
  title,
  sub,
  last,
}: {
  n: number;
  status: 'd' | 'c' | 'p';
  title: string;
  sub: React.ReactNode;
  last?: boolean;
}) {
  return (
    <TrailStep
      n={n}
      done={status === 'd'}
      cur={status === 'c'}
      title={title}
      sub={sub}
      last={last}
    />
  );
}

export function TrailStep({
  n,
  done,
  cur,
  title,
  sub,
  last,
  warn,
}: {
  n: number;
  done?: boolean;
  cur?: boolean;
  title: string;
  sub?: React.ReactNode;
  last?: boolean;
  warn?: boolean;
}) {
  return (
    <div className="flex min-w-[110px] flex-1 items-start">
      <span
        className={cn(
          'flex size-[26px] flex-none items-center justify-center rounded-full border-2 border-[#e8edf4] bg-white text-[12px] font-bold text-[#64748b]',
          done &&
            'border-transparent bg-gradient-to-b from-[#22a06b] to-[#16a34a] text-white',
          cur && 'border-[#2563eb] text-[#1d4fd8] shadow-[0_0_0_3.6px_#dbeafe]',
          warn && 'border-[#F59E0B] bg-[#fff7ed] text-[#b45309]'
        )}
      >
        {warn ? '!' : done ? '✓' : n}
      </span>
      <div className="ml-[9px] min-w-0 pr-[8px]">
        <b className="block font-poppins text-[12.5px] font-semibold leading-[1.3]">
          {title}
        </b>
        {sub && (
          <span className="mt-[2px] block text-[11.5px] leading-[1.35] text-[#64748b]">
            {sub}
          </span>
        )}
      </div>
      {!last && (
        <span
          className={cn(
            'mx-[8px] mt-[12px] h-[2px] min-w-[12px] flex-1',
            done ? 'bg-[#16a34a]' : 'bg-[#e8edf4]'
          )}
        />
      )}
    </div>
  );
}

export function PodCard({ t: ticket }: { t: Ticket }) {
  const load = L(ticket),
    pod = load.pod!,
    canEdit = canAct(ticket);
  const stageIndex = ['broker', 'ap', 'transit', 'shipper'].indexOf(pod.status);
  const daysLate = load.delivered ? days(load.delivered, TODAY) : 0;
  const statusAt = (index: number): 'd' | 'c' | 'p' =>
    stageIndex > index ? 'd' : stageIndex === index ? 'c' : 'p';
  const isLateInTransit =
    pod.status === 'transit' && !!pod.expOn && TODAY > pod.expOn;
  return (
    <CommonSectionCard title="Original POD" action={<Src>AP · Tracker</Src>}>
      <div className="mb-[16px] flex items-start overflow-x-auto pb-[2px]">
        <PodStep
          n={1}
          status={stageIndex > 0 ? 'd' : 'c'}
          title="With broker"
          sub={
            stageIndex > 0 ? (
              'Collected'
            ) : (
              <span className={daysLate > 20 ? RED : undefined}>
                {daysLate} d since delivery
              </span>
            )
          }
        />
        <PodStep
          n={2}
          status={statusAt(1)}
          title="Received by AP"
          sub={stageIndex >= 1 ? 'Received' : 'Waiting'}
        />
        <PodStep
          n={3}
          status={statusAt(2)}
          title="Sent to shipper"
          sub={pod.sentOn ? `${pod.via} · ${fds(pod.sentOn)}` : 'Not sent'}
        />
        <PodStep
          n={4}
          status={stageIndex === 3 ? 'd' : 'p'}
          title="Received by shipper"
          sub={pod.recvOn ? fds(pod.recvOn) : '—'}
          last
        />
      </div>
      {pod.sentOn && (
        <Kv
          rows={[
            ['Sent via', pod.via],
            !!pod.awb && [
              'AWB',
              <>
                <span className="tabular-nums">{pod.awb}</span>
                <CommonCopyButton value={pod.awb} label={pod.awb} />
              </>,
            ],
            !!pod.hand && ['Carried by', pod.hand],
            ['Sent on', fd(pod.sentOn)],
            [
              'Expected',
              <>
                {fd(pod.expOn)}{' '}
                {isLateInTransit && (
                  <Tag tone="red" label="Past expected date" />
                )}
              </>,
            ],
            !!pod.recvOn && ['Received', fd(pod.recvOn)],
          ]}
        />
      )}
      {pod.status === 'broker' && (
        <>
          <Note kind="warn">
            The broker still has the original POD. AP marks it received in the
            Accounts Payable module.
          </Note>
        </>
      )}
      {pod.status === 'ap' && canEdit && (
        <Button size="sm" onClick={open(<PodSendDrawer ids={[ticket.id]} />)}>
          Send to shipper
        </Button>
      )}
      {pod.status === 'transit' && canEdit && (
        <div className={cn(HSTACK, 'mt-[16px]')}>
          <Button
            variant="outline"
            size="sm"
            onClick={open(<CourierDrawer t={ticket} />)}
          >
            Edit courier details
          </Button>
          <Button size="sm" onClick={open(<PodReceivedDrawer t={ticket} />)}>
            Mark received by shipper
          </Button>
        </div>
      )}
    </CommonSectionCard>
  );
}
