'use client';

import {
  CommonDataTable,
  CommonEmptyState,
} from '@/components/admin/ui/CommonDataTable';
import { CommonSideDrawer } from '@/components/admin/ui/CommonSideDrawer';
import { Pip } from '@/components/admin/ui/Pip';
import {
  LOADSMART_BID_EVENT_PIPS,
  PLACEMENT_RESPONSE_PIPS,
} from '@/data/placement-content';
import { cn } from '@/lib/utils';
import type {
  BrokerResponseKind,
  LoadsmartBidEvent,
} from '@/types/loadsmart-ops';
import { getApiErrorMessage } from '@/lib/api/getApiErrorMessage';
import { formatRupees } from '@/lib/loadsmart-ops/format';
import { useGetBidHistoryQuery } from '@/store/api/loadsmartOpsApi';
import type { BrokerBidHistoryDrawerProps } from '@/types/components/placement';

const HEADERS = ['Time', 'Response', 'Rate', 'Truck', 'Source / notes'];

/** Who a Loadsmart-side rate is from or to — the shipper's prices and the broker's offer read
 *  differently in one list. */
const LOADSMART_RATE_LABEL: Partial<Record<LoadsmartBidEvent, string>> = {
  sent_to_shipper: 'to shipper',
  shipper_countered: 'from shipper',
  counter_accepted: 'shipper pays',
  counter_declined: 'stays at',
  broker_countered: 'to broker',
};

export function BrokerBidHistoryDrawer({
  open,
  onClose,
  load,
  bid,
}: BrokerBidHistoryDrawerProps) {
  const { data, isLoading, isError, error } = useGetBidHistoryQuery(
    { sourcingId: load.id, partnerId: bid.partnerId },
    { skip: !open }
  );
  const responses = data?.responses ?? [];

  return (
    <CommonSideDrawer
      open={open}
      onClose={onClose}
      title="Broker bid history"
      subtitle={`${load.primaryLabel} · ${bid.brokerName}`}
      className="sm:max-w-[640px]"
    >
      <div className="px-5 pb-5">
        <CommonDataTable headers={HEADERS} className="shadow-none">
          {isLoading || isError ? (
            <CommonEmptyState
              colSpan={HEADERS.length}
              title={isError ? 'Could not load history' : 'Loading…'}
              description={isError ? getApiErrorMessage(error) : undefined}
            />
          ) : responses.length ? (
            responses.map((entry) => {
              const fromLoadsmart = entry.source === 'loadsmart';
              const pip = (fromLoadsmart
                ? LOADSMART_BID_EVENT_PIPS[entry.response as LoadsmartBidEvent]
                : PLACEMENT_RESPONSE_PIPS[
                    entry.response as BrokerResponseKind
                  ]) ?? { label: entry.response, tone: 'muted' as const };
              const rateLabel = fromLoadsmart
                ? LOADSMART_RATE_LABEL[entry.response as LoadsmartBidEvent]
                : undefined;
              return (
                <tr
                  key={entry.id}
                  className={cn(
                    'border-t border-border',
                    fromLoadsmart && 'bg-muted/30'
                  )}
                >
                  <td className="px-4 py-3 text-[12.5px]">
                    {new Date(entry.at).toLocaleString('en-IN')}
                  </td>
                  <td className="px-4 py-3">
                    <Pip
                      label={pip.label}
                      tone={pip.tone}
                      dot={false}
                      highContrast
                    />
                  </td>
                  <td className="px-4 py-3 text-[12.5px] font-semibold">
                    {entry.rate !== null ? formatRupees(entry.rate) : '—'}
                    {entry.rate !== null && rateLabel ? (
                      <span className="block text-[11px] font-normal text-muted-foreground">
                        {rateLabel}
                      </span>
                    ) : null}
                  </td>
                  <td className="px-4 py-3 text-[12.5px]">
                    {entry.vehicleNumber ?? '—'}
                  </td>
                  <td className="px-4 py-3 text-[12.5px] text-muted-foreground">
                    <span
                      className={cn(
                        'mb-0.5 block text-[10.5px] font-bold uppercase tracking-[0.06em]',
                        fromLoadsmart ? 'text-primary' : 'text-foreground/70'
                      )}
                    >
                      {fromLoadsmart
                        ? 'Loadsmart'
                        : entry.channel === 'whatsapp'
                          ? 'Broker · WhatsApp'
                          : 'Broker'}
                    </span>
                    {entry.note || '—'}
                  </td>
                </tr>
              );
            })
          ) : (
            <CommonEmptyState colSpan={HEADERS.length} title="No history yet" />
          )}
        </CommonDataTable>
      </div>
    </CommonSideDrawer>
  );
}
