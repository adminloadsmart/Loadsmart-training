import { Package } from 'lucide-react';

import { CommonEmptyState } from '@/components/admin/ui/CommonDataTable';
import { PaymentsTable } from '@/components/payables/PaymentsTable';
import { ORIGINAL_POD_PAGE } from '@/data/original-pod-data';
import { shortDate } from '@/data/payables-data';
import type {
  PodCardProps,
  PodPaymentHistoryProps,
  PodSideCardsProps,
} from '@/types/components/payables';

// Cards on the Original POD page: the titled card shell and the right column.

export function PodCard({ title, aside, children }: PodCardProps) {
  return (
    <section className="rounded-2xl border border-border bg-card px-5 py-5 shadow-sm">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h3 className="text-[16px] font-bold text-foreground">{title}</h3>
        {aside}
      </div>
      {children}
    </section>
  );
}

/** The load's carrier payments, or an empty state. */
export function PodPaymentHistory({
  payments,
  onOpen,
}: PodPaymentHistoryProps) {
  const { historyEmptyTitle, historyEmptyDescription } = ORIGINAL_POD_PAGE;
  return (
    <PodCard title="Payment history">
      {payments.length ? (
        <div className="overflow-hidden rounded-xl border border-border">
          <PaymentsTable
            rows={payments}
            onOpen={onOpen}
            emptyTitle={historyEmptyTitle}
            emptyDescription={historyEmptyDescription}
          />
        </div>
      ) : (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-border p-10">
          <Package className="size-5 text-muted-foreground" />
          <CommonEmptyState
            className="border-0 p-0"
            title={historyEmptyTitle}
            description={historyEmptyDescription}
          />
        </div>
      )}
    </PodCard>
  );
}

/** Carrier details and the POD's call log beside the POD. */
export function PodSideCards({ record }: PodSideCardsProps) {
  // Newest call first.
  const calls = [...record.calls].reverse();
  const carrierRows: [string, string][] = [
    ['Broker', record.carrier.broker],
    ['Bank account', record.carrier.bank],
    // Not on the partner record yet — see the backend gaps.
    ['Aadhaar–PAN', '—'],
    [
      'TDS rate',
      record.carrier.tdsPercent === null
        ? '—'
        : `${record.carrier.tdsPercent}%`,
    ],
  ];

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <PodCard title="Carrier details">
        <dl className="flex flex-col text-[13px]">
          {carrierRows.map(([label, value]) => (
            <div
              key={label}
              className="flex justify-between gap-4 border-b border-border py-2.5 last:border-b-0"
            >
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="text-right font-bold">{value}</dd>
            </div>
          ))}
        </dl>
      </PodCard>
      <PodCard title="Activity">
        {calls.length ? (
          <ul className="flex flex-col gap-3 text-[13px]">
            {calls.map((call) => (
              <li key={call.at}>
                <div className="font-semibold">{call.outcome}</div>
                {call.note ? (
                  <div className="text-muted-foreground">{call.note}</div>
                ) : null}
                <div className="mt-0.5 text-[11.5px] text-muted-foreground">
                  {shortDate(call.at)}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-[13px] text-muted-foreground">
            {ORIGINAL_POD_PAGE.noActivity}
          </p>
        )}
      </PodCard>
    </div>
  );
}
