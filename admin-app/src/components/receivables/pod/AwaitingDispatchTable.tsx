'use client';

import { PodSendDrawer } from '@/components/receivables/drawers/pod/PodSendDrawer';
import { BulkBar } from '@/components/receivables/tracker/TrackerView';
import { TK } from '@/components/receivables/data/records';
import { canAct, L, mine, SHP } from '@/components/receivables/model/rules';
import {
  openDrawer,
  S,
  set,
  toast,
} from '@/components/receivables/model/store';
import type { Ticket } from '@/components/receivables/model/types';
import { days, fds, TODAY } from '@/components/receivables/model/util';
import {
  Empty,
  LNK,
  Pager,
  R,
  RED,
  SEL_ROW,
  SM,
  SUBMUT,
  TABLE_CARD,
} from '@/components/receivables/ui';
import { cn } from '@/lib/utils';
import { Button } from '@/components/receivables/ui-button';
import { Tag } from '@/components/receivables/ui';
import { CommonDataTable } from '@/components/admin/ui/CommonDataTable';
import { TRACKING_PAGE_SIZE } from '@/data/tracking-content';

// Tab 1 of the original-POD tracker: PODs still with the broker or AP.
export function AwaitingDispatchTable({
  tickets,
  page,
  setPage,
}: {
  tickets: Ticket[];
  page: number;
  setPage: (next: number) => void;
}) {
  if (!tickets.length) return <Empty title="No original PODs waiting" />;
  const shown = tickets.slice(
    (page - 1) * TRACKING_PAGE_SIZE,
    page * TRACKING_PAGE_SIZE
  );
  const selectedTickets = S.podSel.map((id) => TK[id]);
  const sendSelected = () => {
    if (new Set(selectedTickets.map((ticket) => L(ticket).sh)).size > 1)
      return toast('Pick loads of one shipper to send in one envelope');
    openDrawer(<PodSendDrawer ids={S.podSel} />);
  };
  return (
    <>
      {selectedTickets.length > 0 && (
        <BulkBar
          actions={
            <Button size="xs" onClick={sendSelected}>
              Send to shipper
            </Button>
          }
        >
          <b className="font-semibold">{selectedTickets.length} selected</b> ·{' '}
          {[...new Set(selectedTickets.map((ticket) => SHP(ticket).name))].join(
            ', '
          )}
        </BulkBar>
      )}
      <CommonDataTable
        headers={['', 'Load', 'Status', 'Delivered', 'Invoice', '']}
        columnWidths={['5%', '25%', '22%', '14%', '16%', '18%']}
        className={TABLE_CARD}
      >
        {shown.map((ticket) => {
          const load = L(ticket),
            pod = load.pod!,
            canSend = pod.status === 'ap' && canAct(ticket),
            daysLate = load.delivered ? days(load.delivered, TODAY) : 0,
            isSelected = S.podSel.includes(ticket.id);
          return (
            <tr key={ticket.id} className={isSelected ? SEL_ROW : undefined}>
              <td>
                <input
                  type="checkbox"
                  className="size-4"
                  checked={isSelected}
                  disabled={!canSend}
                  aria-label={`Select ${ticket.lid}`}
                  onChange={(event) =>
                    set({
                      podSel: event.target.checked
                        ? [...S.podSel, ticket.id]
                        : S.podSel.filter(
                            (existingId) => existingId !== ticket.id
                          ),
                    })
                  }
                />
              </td>
              <td>
                <a className={LNK} href={'#t-' + ticket.id}>
                  <b>{ticket.lid}</b>
                </a>
                <div className={SM}>{SHP(ticket).name}</div>
                <div className={SUBMUT}>
                  LR {load.lr} · {load.from} → {load.to}
                </div>
              </td>
              <td>
                {pod.status === 'broker' ? (
                  <>
                    <Tag
                      tone={daysLate > 20 ? 'red' : 'amber'}
                      label={`With broker, ${daysLate} d`}
                    />
                    {daysLate > 20 && (
                      <div className={cn(SM, RED)}>POD late from broker</div>
                    )}
                  </>
                ) : (
                  <>
                    <Tag tone="blue" label="Received by AP" />
                    <div className={SUBMUT}>Received by AP</div>
                  </>
                )}
              </td>
              <td className="tabular-nums">{fds(load.delivered)}</td>
              <td>
                {ticket.inv!.no}
                <div className={SUBMUT}>Due starts on receipt</div>
              </td>
              <td className={R}>
                {canSend ? (
                  <Button
                    variant="outline"
                    size="xs"
                    onClick={() =>
                      openDrawer(<PodSendDrawer ids={[ticket.id]} />)
                    }
                  >
                    Send
                  </Button>
                ) : (
                  !mine(ticket) && (
                    <span className={SUBMUT}>
                      {ticket.owner || 'Unclaimed'}
                    </span>
                  )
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
