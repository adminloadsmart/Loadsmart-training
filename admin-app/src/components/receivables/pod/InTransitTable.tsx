'use client';

import {
  CourierDrawer,
  PodReceivedDrawer,
} from '@/components/receivables/drawers/pod/CourierDrawer';
import { canAct, L, SHP } from '@/components/receivables/model/rules';
import { openDrawer } from '@/components/receivables/model/store';
import type { Ticket } from '@/components/receivables/model/types';
import { fds, TODAY } from '@/components/receivables/model/util';
import {
  Empty,
  HSTACK,
  LNK,
  Pager,
  R,
  SM,
  SUBMUT,
  TABLE_CARD,
} from '@/components/receivables/ui';
import { cn } from '@/lib/utils';
import { Button } from '@/components/receivables/ui-button';
import { Tag } from '@/components/receivables/ui';
import { CommonDataTable } from '@/components/admin/ui/CommonDataTable';
import { CommonCopyButton } from '@/components/admin/ui/CommonCopyButton';
import { TRACKING_PAGE_SIZE } from '@/data/tracking-content';

// Tab 2 of the original-POD tracker: PODs on their way to the shipper.
export function InTransitTable({
  tickets,
  page,
  setPage,
}: {
  tickets: Ticket[];
  page: number;
  setPage: (next: number) => void;
}) {
  if (!tickets.length) return <Empty title="Nothing in transit" />;
  const shown = tickets.slice(
    (page - 1) * TRACKING_PAGE_SIZE,
    page * TRACKING_PAGE_SIZE
  );
  return (
    <>
      <CommonDataTable
        headers={['Load', 'Courier', 'Sent', 'Expected', '']}
        columnWidths={['24%', '24%', '13%', '17%', '22%']}
        className={TABLE_CARD}
      >
        {shown.map((ticket) => {
          const pod = L(ticket).pod!;
          return (
            <tr key={ticket.id}>
              <td>
                <a className={LNK} href={'#t-' + ticket.id}>
                  <b>{ticket.lid}</b>
                </a>
                <div className={SM}>{SHP(ticket).name}</div>
              </td>
              <td>
                {pod.via}
                <div className={cn(SM, 'tabular-nums')}>
                  {pod.awb ? (
                    <>
                      {pod.awb}
                      <CommonCopyButton value={pod.awb} label={pod.awb} />
                    </>
                  ) : (
                    pod.hand
                  )}
                </div>
              </td>
              <td className="tabular-nums">{fds(pod.sentOn)}</td>
              <td className="tabular-nums">
                {fds(pod.expOn)}
                {pod.expOn && TODAY > pod.expOn && (
                  <div>
                    <Tag tone="red" label="Past expected date" />
                  </div>
                )}
              </td>
              <td className={R}>
                {canAct(ticket) ? (
                  <span className={cn(HSTACK, 'justify-end')}>
                    <Button
                      variant="outline"
                      size="xs"
                      onClick={() => openDrawer(<CourierDrawer t={ticket} />)}
                    >
                      Edit
                    </Button>
                    <Button
                      size="xs"
                      onClick={() =>
                        openDrawer(<PodReceivedDrawer t={ticket} />)
                      }
                    >
                      Mark received
                    </Button>
                  </span>
                ) : (
                  <span className={SUBMUT}>{ticket.owner || 'Unclaimed'}</span>
                )}
              </td>
            </tr>
          );
        })}
      </CommonDataTable>
      <Pager page={page} total={tickets.length} onPageChange={setPage} />
    </>
  );
}
