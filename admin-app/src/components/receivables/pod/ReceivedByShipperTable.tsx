'use client';

import { DueCell } from '@/components/receivables/queue/QueueRows';
import { StagePip } from '@/components/receivables/tracker/TrackerView';
import { L, outstanding, SHP } from '@/components/receivables/model/rules';
import { go } from '@/components/receivables/model/store';
import type { Ticket } from '@/components/receivables/model/types';
import { fds, INR } from '@/components/receivables/model/util';
import {
  CLICK_ROW,
  Empty,
  Pager,
  R,
  SM,
  TABLE_CARD,
  rightCols,
} from '@/components/receivables/ui';
import { cn } from '@/lib/utils';
import { CommonDataTable } from '@/components/admin/ui/CommonDataTable';
import { TRACKING_PAGE_SIZE } from '@/data/tracking-content';

// Tab 3 of the original-POD tracker: PODs the shipper has already received.
export function ReceivedByShipperTable({
  tickets,
  page,
  setPage,
}: {
  tickets: Ticket[];
  page: number;
  setPage: (next: number) => void;
}) {
  if (!tickets.length) return <Empty title="No original PODs received yet" />;
  const shown = tickets.slice(
    (page - 1) * TRACKING_PAGE_SIZE,
    page * TRACKING_PAGE_SIZE
  );
  return (
    <>
      <CommonDataTable
        headers={['Load', 'Received', 'Due', 'Outstanding', 'Stage']}
        className={cn(TABLE_CARD, rightCols(4))}
      >
        {shown.map((ticket) => (
          <tr
            key={ticket.id}
            className={CLICK_ROW}
            onClick={() => go('#t-' + ticket.id)}
          >
            <td>
              <b className="font-semibold">{ticket.lid}</b>
              <div className={SM}>{SHP(ticket).name}</div>
            </td>
            <td className="tabular-nums">{fds(L(ticket).pod!.recvOn)}</td>
            <td>
              <DueCell t={ticket} />
            </td>
            <td className={R}>
              {INR(ticket.closed ? 0 : outstanding(ticket))}
            </td>
            <td>
              <StagePip t={ticket} />
            </td>
          </tr>
        ))}
      </CommonDataTable>
      <Pager page={page} total={tickets.length} onPageChange={setPage} />
    </>
  );
}
