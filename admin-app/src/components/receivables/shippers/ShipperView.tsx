'use client';

import { downloadStatement } from '@/components/receivables/model/actions';
import { ShipperEditDrawer } from '@/components/receivables/drawers/pod/ShipperEditDrawer';
import { Crumb } from '@/components/receivables/ticket/TicketHeader';
import { SH } from '@/components/receivables/data/records';
import { dueDate, okPays } from '@/components/receivables/model/rules';
import { openDrawer } from '@/components/receivables/model/store';

import { days, fd, INR, sum } from '@/components/receivables/model/util';
import {
  BIG,
  CARD,
  COL,
  Kv,
  LNK,
  MUT,
  RED,
  ROW,
  Src,
  SUBMUT,
} from '@/components/receivables/ui';
import { cn } from '@/lib/utils';
import { Button } from '@/components/receivables/ui-button';
import { Tag } from '@/components/receivables/ui';
import { CommonSectionCard } from '@/components/admin/ui/CommonSectionCard';
import { CommonCopyButton } from '@/components/admin/ui/CommonCopyButton';
import {
  ShippersView,
  stats,
} from '@/components/receivables/shippers/ShippersView';
import { Loads } from '@/components/receivables/shippers/ShipperLoads';

export function Kpi({
  label,
  value,
  note,
  red,
}: {
  label: string;
  value: string;
  note: string;
  red?: boolean;
}) {
  return (
    <div className={cn(CARD, 'px-[18px] py-[16px]')}>
      <div className={SUBMUT}>{label}</div>
      <div className={cn(BIG, 'text-[24px]', red && RED)}>{value}</div>
      <div className={SUBMUT}>{note}</div>
    </div>
  );
}

export function ShipperView({ id }: { id: string }) {
  const shipper = SH[id];
  if (!shipper) return <ShippersView />;
  const totals = stats(shipper);
  const followUps = totals.T.flatMap((ticket) =>
    ticket.fus.map((followUp) => ({ ...followUp, tid: ticket.id }))
  )
    .sort((a, b) => +b.on - +a.on)
    .slice(0, 8);
  const lateDays = totals.T.filter(
    (ticket) => ticket.kind === 'B' && ticket.closed
  )
    .sort((a, b) => +b.closed!.on - +a.closed!.on)
    .slice(0, 6)
    .map((ticket) => {
      const due = dueDate(ticket),
        lastPayment = okPays(ticket).slice(-1)[0];
      return due && lastPayment ? days(due, lastPayment.on) : 0;
    });
  const avgLate = lateDays.length
    ? Math.round(sum(lateDays) / lateDays.length)
    : 0;
  const isOriginalPod = shipper.pod === 'original';
  return (
    <>
      <Crumb href="#shippers">Back to shippers</Crumb>
      <div
        className={cn(
          CARD,
          'mb-[20px] flex flex-wrap items-start justify-between gap-[18px] px-[22px] py-[20px]'
        )}
      >
        <div>
          <h1 className="font-poppins text-[24px] font-bold leading-[1.2]">
            {shipper.name}
          </h1>
          <div className={cn(MUT, 'mt-[4px]')}>
            {shipper.city} · GSTIN{' '}
            <span className="tabular-nums">{shipper.gstin}</span>
          </div>
        </div>
        <Button
          variant="outline"
          size="xs"
          onClick={() => downloadStatement(shipper)}
        >
          Download statement
        </Button>
      </div>
      <div className="mb-[20px] grid grid-cols-[repeat(auto-fit,minmax(190px,1fr))] gap-[16px]">
        <Kpi
          label="Outstanding"
          value={INR(totals.out)}
          note={`${totals.open} open tickets`}
        />
        <Kpi
          label="Overdue"
          value={INR(totals.od)}
          note={`${totals.odN} ticket${totals.odN === 1 ? '' : 's'}`}
          red={totals.od > 0}
        />
        <Kpi
          label="Paid"
          value={INR(totals.paid)}
          note={`${totals.paidN} invoices closed`}
        />
        <Kpi
          label="Average payment"
          value={
            avgLate > 0
              ? `${avgLate} d late`
              : avgLate < 0
                ? `${-avgLate} d early`
                : 'On time'
          }
          note="vs due date"
        />
      </div>
      <div className={ROW}>
        <div className={COL}>
          <Loads s={shipper} />
          <CommonSectionCard title="Follow-ups across tickets">
            {followUps.length ? (
              <div className="-mt-[14px]">
                {followUps.map((followUp, index) => (
                  <div
                    key={index}
                    className="grid grid-cols-[92px_minmax(0,1fr)] gap-[12px] border-t border-[#e8edf4] py-[14px]"
                  >
                    <div>
                      <Tag
                        tone={followUp.m === 'Call' ? 'blue' : 'teal'}
                        label={String(followUp.m)}
                      />
                    </div>
                    <div>
                      <div className="text-[13px]">{followUp.note}</div>
                      <div className={cn(SUBMUT, 'mt-[4px]')}>
                        {fd(followUp.on)}, {followUp.tm} · {followUp.by} ·{' '}
                        <a className={LNK} href={'#t-' + followUp.tid}>
                          {followUp.tid.replace(/-([AB])$/, (_, kind) =>
                            kind === 'A' ? ' · Advance' : ' · Balance'
                          )}
                        </a>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className={MUT}>No follow-ups yet.</div>
            )}
          </CommonSectionCard>
        </div>
        <div className={COL}>
          <CommonSectionCard title="Billing" action={<Src>Shipper master</Src>}>
            <Kv
              w={120}
              rows={[
                [
                  'Bill to',
                  <>
                    {shipper.name}, {shipper.addr}
                    <br />
                    GSTIN <span className="tabular-nums">{shipper.gstin}</span>
                  </>,
                ],
                ['POD term', isOriginalPod ? 'Original POD' : 'POD image'],
                [
                  'Credit days',
                  `${shipper.credit} after ${isOriginalPod ? 'original POD receipt' : 'invoice receipt'}`,
                ],
                [
                  'Advance',
                  shipper.adv ? shipper.adv + '% by default' : 'None',
                ],
                [
                  'Balance paid by',
                  shipper.paidBy === 'consignee' ? 'Consignee' : 'Shipper',
                ],
                ['Billing', shipper.weekly ? 'Weekly combined' : 'Per load'],
                ['Special billing instructions', shipper.sbi || '—'],
              ]}
            />
            <div className="mt-[14px]">
              <Button
                variant="outline"
                size="xs"
                onClick={() => openDrawer(<ShipperEditDrawer s={shipper} />)}
              >
                Edit billing details
              </Button>
            </div>
          </CommonSectionCard>
          <CommonSectionCard title="Contacts" action={<Src>Approval team</Src>}>
            <Kv
              w={120}
              rows={[
                [
                  'Accounts',
                  <>
                    <b>{shipper.acc.name}</b>
                    <br />
                    <span className="tabular-nums">{shipper.acc.phone}</span>
                    <CommonCopyButton
                      value={shipper.acc.phone}
                      label={shipper.acc.phone}
                    />
                    <br />
                    {shipper.acc.email}
                    <CommonCopyButton
                      value={shipper.acc.email}
                      label={shipper.acc.email}
                    />
                  </>,
                ],
                [
                  'Loadsmart sales',
                  <>
                    {shipper.sales.name} ·{' '}
                    <span className="tabular-nums">{shipper.sales.phone}</span>
                  </>,
                ],
              ]}
            />
          </CommonSectionCard>
        </div>
      </div>
    </>
  );
}
