'use client';

import { cancelCombined } from '@/components/receivables/model/actions';
import { CombinedPaymentDetailDrawer } from '@/components/receivables/drawers/payment/combined/CombinedPaymentDetailDrawer';
import { CombinedPaymentDrawer } from '@/components/receivables/drawers/payment/combined/CombinedPaymentDrawer';

import { Crumb } from '@/components/receivables/ticket/TicketHeader';
import { CMB, SH, TK } from '@/components/receivables/data/records';
import { outstanding, settled } from '@/components/receivables/model/rules';
import { go, openDrawer } from '@/components/receivables/model/store';

import { fd, fds, INR, sum } from '@/components/receivables/model/util';
import {
  CARD,
  CLICK_ROW,
  COL,
  Empty,
  HSTACK,
  LINK_BTN,
  LNK,
  MUT,
  R,
  ROW,
  SUBMUT,
  TABLE_CARD,
  rightCols,
} from '@/components/receivables/ui';
import { CombinedDraft } from '@/components/receivables/tracker/CombinedDraft';
import { cn } from '@/lib/utils';
import { Button } from '@/components/receivables/ui-button';
import { Tag } from '@/components/receivables/ui';
import { CommonDataTable } from '@/components/admin/ui/CommonDataTable';
import { CommonSectionCard } from '@/components/admin/ui/CommonSectionCard';
import { CommonCopyButton } from '@/components/admin/ui/CommonCopyButton';
import {
  CMB_STATUS,
  StagePip,
} from '@/components/receivables/tracker/TrackerView';
import { AmountBox } from '@/components/receivables/tracker/SendCombined';

export function CombinedView({ id }: { id: string }) {
  const combined = CMB[id];
  if (!combined)
    return (
      <div className={cn(CARD, 'p-[20px]')}>
        <Empty title={`No combined invoice ${id}`}>
          <a className={LNK} href="#tracker">
            Back to the tracker
          </a>
        </Empty>
      </div>
    );
  const shipper = SH[combined.sh],
    tickets = combined.tickets.map((ticketId) => TK[ticketId]),
    canManage = combined.canAct,
    [tone, , short] = CMB_STATUS[combined.status];

  const head = (
    <>
      <Crumb href="#tracker">Back to the invoice tracker</Crumb>
      <div
        className={cn(
          CARD,
          'mb-[20px] flex flex-wrap items-start justify-between gap-[18px] px-[22px] py-[20px]'
        )}
      >
        <div>
          <div className={HSTACK}>
            <h1 className="font-poppins text-[24px] font-bold leading-[1.2]">
              {combined.number}
            </h1>
            <Tag
              tone={tone}
              label={String(
                combined.status === 'sent'
                  ? 'Sent ' + fds(combined.sentOn)
                  : short
              )}
            />
          </div>
          <div className={cn(MUT, 'mt-[4px]')}>
            <a className={LNK} href={'#shipper-' + shipper.id}>
              {shipper.name}
            </a>{' '}
            · {tickets.length} loads · created by {combined.by},{' '}
            {fds(combined.created)}
          </div>
        </div>
        {combined.status === 'draft' && canManage && (
          <Button
            variant="destructive-outline"
            size="xs"
            onClick={() => cancelCombined(combined)}
          >
            Cancel draft
          </Button>
        )}
      </div>
    </>
  );

  if (combined.status === 'draft')
    return <CombinedDraft c={combined} head={head} />;

  const openTickets = tickets.filter(
    (ticket) => !ticket.closed && outstanding(ticket) > 0
  );
  const utrs: Record<
    string,
    { on: Date; amt: number; tds: number; n: number }
  > = {};
  tickets.forEach((ticket) =>
    ticket.pays
      .filter((payment) => payment.combined === combined.id)
      .forEach((payment) => {
        const utrTotals = (utrs[payment.utr] = utrs[payment.utr] || {
          on: payment.on,
          amt: 0,
          tds: 0,
          n: 0,
        });
        utrTotals.amt += payment.amt;
        utrTotals.tds += payment.tds || 0;
        utrTotals.n++;
      })
  );
  return (
    <>
      {head}
      <div className={ROW}>
        <div className={COL}>
          <CommonSectionCard title="Invoices">
            <CommonDataTable
              headers={[
                'Invoice',
                'Load',
                'Balance due',
                'Settled',
                'Outstanding',
                'Stage',
              ]}
              className={cn(TABLE_CARD, rightCols(3, 4, 5))}
            >
              {tickets.map((ticket) => (
                <tr
                  key={ticket.id}
                  className={CLICK_ROW}
                  onClick={() => go('#t-' + ticket.id)}
                >
                  <td>{ticket.inv!.no}</td>
                  <td>{ticket.lid}</td>
                  <td className={R}>{INR(ticket.inv!.amount)}</td>
                  <td className={R}>{INR(settled(ticket))}</td>
                  <td className={R}>
                    {INR(ticket.closed ? 0 : outstanding(ticket))}
                  </td>
                  <td>
                    <StagePip t={ticket} />
                  </td>
                </tr>
              ))}
            </CommonDataTable>
          </CommonSectionCard>
          <CommonSectionCard title="Payments">
            {Object.keys(utrs).length ? (
              <CommonDataTable
                headers={[
                  'UTR',
                  'Date',
                  'Invoices',
                  'Amount received',
                  'TDS on whole payment',
                ]}
                className={cn(TABLE_CARD, rightCols(4, 5))}
              >
                {Object.entries(utrs).map(([utr, totals]) => (
                  <tr key={utr}>
                    <td className="tabular-nums">
                      {utr}
                      <CommonCopyButton value={utr} label={utr} />
                      <div>
                        <Button
                          variant="ghost"
                          size="sm"
                          className={LINK_BTN}
                          onClick={() =>
                            openDrawer(
                              <CombinedPaymentDetailDrawer
                                c={combined}
                                utr={utr}
                              />
                            )
                          }
                        >
                          Details and proof
                        </Button>
                      </div>
                    </td>
                    <td className="tabular-nums">{fds(totals.on)}</td>
                    <td>{totals.n}</td>
                    <td className={R}>{INR(totals.amt)}</td>
                    <td className={R}>{INR(totals.tds)}</td>
                  </tr>
                ))}
              </CommonDataTable>
            ) : (
              <div className={MUT}>No payment yet.</div>
            )}
            {openTickets.length > 0 &&
              (canManage ? (
                <div className="mt-[16px]">
                  <Button
                    size="sm"
                    onClick={() =>
                      openDrawer(<CombinedPaymentDrawer c={combined} />)
                    }
                  >
                    Record one payment for {openTickets.length} invoice
                    {openTickets.length > 1 ? 's' : ''}
                  </Button>
                </div>
              ) : (
                <div className={cn(SUBMUT, 'mt-[12px]')}>
                  Only the owner of these tickets can record the payment.
                </div>
              ))}
          </CommonSectionCard>
        </div>
        <div className={COL}>
          <AmountBox
            label="Outstanding"
            value={INR(sum(openTickets.map(outstanding)))}
            sub={`of ${INR(sum(tickets.map((ticket) => ticket.inv!.amount)))} · sent ${fd(combined.sentOn)} to ${combined.to}`}
          />
        </div>
      </div>
    </>
  );
}
