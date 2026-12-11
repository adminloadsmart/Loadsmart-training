'use client';

import * as React from 'react';
import { Search } from 'lucide-react';
import { AwaitingDispatchTable } from '@/components/receivables/pod/AwaitingDispatchTable';
import { InTransitTable } from '@/components/receivables/pod/InTransitTable';
import { ReceivedByShipperTable } from '@/components/receivables/pod/ReceivedByShipperTable';
import { SH, TK } from '@/components/receivables/data/records';
import { isOrig, L, SHP } from '@/components/receivables/model/rules';
import { set, S } from '@/components/receivables/model/store';
import { CARD, LINK_BTN } from '@/components/receivables/ui';
import { CommonTabs } from '@/components/admin/ui/CommonTabs';
import { cn } from '@/lib/utils';
import { Button } from '@/components/receivables/ui-button';

export function PodView() {
  const query = S.podQ.trim().toLowerCase();
  const originalPods = Object.values(TK).filter(
    (ticket) =>
      ticket.kind === 'B' &&
      ticket.inv &&
      isOrig(ticket) &&
      (!query || SHP(ticket).name.toLowerCase().includes(query))
  );
  const status = (ticket: (typeof originalPods)[number]) =>
    L(ticket).pod!.status;
  const awaitingDispatch = originalPods.filter(
      (ticket) => status(ticket) === 'broker' || status(ticket) === 'ap'
    ),
    inTransit = originalPods.filter((ticket) => status(ticket) === 'transit'),
    receivedByShipper = originalPods.filter(
      (ticket) => status(ticket) === 'shipper'
    );

  // A new search or tab starts back at page 1.
  const listKey = `${query}|${S.podTab}`;
  const [paged, setPaged] = React.useState({ key: listKey, page: 1 });
  const page = paged.key === listKey ? paged.page : 1;
  const setPage = (next: number) => setPaged({ key: listKey, page: next });

  return (
    <div className={cn(CARD, 'mt-[16px] p-[20px]')}>
      <CommonTabs
        activeId={String(S.podTab)}
        onSelect={(tabId) => set({ podTab: Number(tabId), podSel: [] })}
        items={[
          {
            id: '1',
            label: 'Awaiting original POD',
            count: awaitingDispatch.length,
          },
          { id: '2', label: 'In transit', count: inTransit.length },
          {
            id: '3',
            label: 'Received by shipper',
            count: receivedByShipper.length,
          },
        ]}
      />
      <div className="mt-[16px] min-w-0">
        <div className="mb-[14px] flex min-h-9 max-w-[420px] items-center gap-[8px] rounded-[11px] border-[1.5px] border-[#e8edf4] bg-white px-[12px]">
          <Search className="size-[15px] flex-none text-[#64748b]" />
          <label className="sr-only" htmlFor="podq">
            Shipper
          </label>
          <input
            id="podq"
            list="podshl"
            autoComplete="off"
            placeholder="Type a shipper name"
            value={S.podQ}
            onChange={(event) => set({ podQ: event.target.value, podSel: [] })}
            className="w-full border-0 bg-transparent py-[8px] text-[13.5px] outline-none"
          />
          <datalist id="podshl">
            {Object.values(SH)
              .filter((shipper) => shipper.pod === 'original')
              .map((shipper) => (
                <option key={shipper.id} value={shipper.name} />
              ))}
          </datalist>
          {S.podQ && (
            <Button
              variant="ghost"
              size="sm"
              className={LINK_BTN}
              onClick={() => set({ podQ: '' })}
            >
              Clear
            </Button>
          )}
        </div>
        {S.podTab === 1 ? (
          <AwaitingDispatchTable
            tickets={awaitingDispatch}
            page={page}
            setPage={setPage}
          />
        ) : S.podTab === 2 ? (
          <InTransitTable tickets={inTransit} page={page} setPage={setPage} />
        ) : (
          <ReceivedByShipperTable
            tickets={receivedByShipper}
            page={page}
            setPage={setPage}
          />
        )}
      </div>
    </div>
  );
}
