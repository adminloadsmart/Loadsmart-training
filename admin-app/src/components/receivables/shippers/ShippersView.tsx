'use client';

import * as React from 'react';
import { SH, TK } from '@/components/receivables/data/records';
import {
  L,
  okPays,
  outstanding,
  overdue,
} from '@/components/receivables/model/rules';
import { go } from '@/components/receivables/model/store';
import type { Shipper } from '@/components/receivables/model/types';
import { INR, sum } from '@/components/receivables/model/util';
import {
  CARD,
  CLICK_ROW,
  Pager,
  R,
  RED,
  SUBMUT,
  TABLE,
  rightCols,
} from '@/components/receivables/ui';
import { cn } from '@/lib/utils';
import { CommonDataTable } from '@/components/admin/ui/CommonDataTable';
import { TRACKING_PAGE_SIZE } from '@/data/tracking-content';

export const stats = (shipper: Shipper) => {
  const tickets = Object.values(TK).filter(
    (ticket) => L(ticket).sh === shipper.id
  );
  const open = tickets.filter((ticket) => !ticket.closed);
  const late = tickets.filter((ticket) => overdue(ticket));
  const paid = tickets.filter((ticket) => ticket.kind === 'B' && ticket.closed);
  return {
    T: tickets,
    open: open.length,
    out: sum(open.map(outstanding)),
    od: sum(late.map(outstanding)),
    odN: late.length,
    paid: sum(
      paid.map((ticket) => sum(okPays(ticket).map((payment) => payment.amt)))
    ),
    paidN: paid.length,
  };
};

export function ShippersView() {
  const shippers = Object.values(SH);
  const [page, setPage] = React.useState(1);
  const shown = shippers.slice(
    (page - 1) * TRACKING_PAGE_SIZE,
    page * TRACKING_PAGE_SIZE
  );
  return (
    <div className={cn(CARD, 'overflow-hidden')}>
      <CommonDataTable
        headers={[
          'Shipper',
          'POD term',
          'Credit days',
          'Billing',
          'Outstanding',
          'Overdue',
          'Open',
        ]}
        columnWidths={['28%', '14%', '12%', '12%', '12%', '12%', '10%']}
        className={cn(TABLE, rightCols(5, 6, 7))}
      >
        {shown.map((shipper) => {
          const totals = stats(shipper);
          return (
            <tr
              key={shipper.id}
              className={CLICK_ROW}
              onClick={() => go('#shipper-' + shipper.id)}
            >
              <td>
                <b className="font-semibold">{shipper.name}</b>
                <div className={SUBMUT}>
                  {shipper.city}
                  {shipper.paidBy === 'consignee' ? ' · consignee pays' : ''}
                </div>
              </td>
              <td>
                {shipper.pod === 'original' ? 'Original POD' : 'POD image'}
              </td>
              <td className="tabular-nums">{shipper.credit}</td>
              <td>{shipper.weekly ? 'Weekly combined' : 'Per load'}</td>
              <td className={R}>{INR(totals.out)}</td>
              <td className={cn(R, totals.od > 0 && RED)}>{INR(totals.od)}</td>
              <td className={R}>{totals.open}</td>
            </tr>
          );
        })}
      </CommonDataTable>
      <Pager page={page} total={shippers.length} onPageChange={setPage} />
    </div>
  );
}
