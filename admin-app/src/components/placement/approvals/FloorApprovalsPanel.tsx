'use client';

import * as React from 'react';
import Link from 'next/link';
import { toast } from 'sonner';

import { Button } from '@/components/admin/ui/Button';
import { Input } from '@/components/admin/ui/Input';
import { PlPill } from '@/components/placement/ui/pl';
import { FLOOR_KIND_LABELS } from '@/data/placement-v2-content';
import { getApiErrorMessage } from '@/lib/api/getApiErrorMessage';
import { placementDateTime, rupees } from '@/lib/placement/clocks';
import { signedPercent } from '@/lib/placement/pricing';
import {
  useDecideFloorApprovalMutation,
  useGetFloorApprovalsQuery,
} from '@/store/api/placementApi';
import type { FloorApprovalQueueItem } from '@/types/placement-v2';

const LABEL =
  'text-[10px] font-bold uppercase tracking-[0.56px] text-muted-foreground';

function Item({ item }: { item: FloorApprovalQueueItem }) {
  const [note, setNote] = React.useState('');
  const [decide, { isLoading, originalArgs }] =
    useDecideFloorApprovalMutation();

  const onDecide = async (approved: boolean) => {
    if (!approved && !note.trim()) {
      toast.error('Say why — Placement goes back to the shipper or broker');
      return;
    }
    try {
      await decide({
        approvalId: item.id,
        sourcingId: item.sourcingId,
        approved,
        ...(note.trim() ? { note: note.trim() } : {}),
      }).unwrap();
      toast.success(
        approved
          ? `${rupees(item.price)} approved for ${item.loadCode ?? 'the load'}`
          : `${rupees(item.price)} rejected`
      );
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  };

  return (
    <li className="flex flex-col gap-3 rounded-lg border border-border p-3.5">
      <div className="flex flex-wrap items-center gap-2">
        <Link
          href={`/placement/${item.sourcingId}?tab=shipper_bid`}
          className="text-[13px] font-bold text-foreground hover:text-primary"
        >
          {item.loadCode ?? 'Load'}
        </Link>
        <span className="text-[12px] text-muted-foreground">
          {[item.shipperName, FLOOR_KIND_LABELS[item.kind]]
            .filter(Boolean)
            .join(' · ')}
        </span>
        <PlPill tone="red" className="ml-auto">
          Margin{' '}
          {item.marginPercent === null
            ? '—'
            : signedPercent(item.marginPercent)}
        </PlPill>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div>
          <div className={LABEL}>Price</div>
          <div className="mt-1 text-[14px] font-bold">{rupees(item.price)}</div>
        </div>
        <div>
          <div className={LABEL}>Broker rate</div>
          <div className="mt-1 text-[14px] font-bold">
            {rupees(item.brokerRate)}
          </div>
        </div>
        <div>
          <div className={LABEL}>Lowest the floor allows</div>
          <div className="mt-1 text-[14px] font-bold">
            {rupees(item.lowestAllowed)}
          </div>
        </div>
        <div>
          <div className={LABEL}>Asked by</div>
          <div className="mt-1 text-[12.5px]">
            {item.requestedByName ?? '—'} ·{' '}
            {placementDateTime(item.requestedAt)}
          </div>
        </div>
      </div>
      <p className="rounded-md bg-muted/40 px-3 py-2 text-[12px] text-foreground">
        {item.note}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <Input
          value={note}
          maxLength={500}
          placeholder="Note to Placement (needed to reject)"
          className="min-w-[220px] flex-1"
          onChange={(event) => setNote(event.target.value)}
        />
        <Button
          size="sm"
          variant="destructive-outline"
          isLoading={isLoading && originalArgs?.approved === false}
          disabled={isLoading}
          onClick={() => void onDecide(false)}
        >
          Reject
        </Button>
        <Button
          size="sm"
          isLoading={isLoading && originalArgs?.approved === true}
          disabled={isLoading}
          onClick={() => void onDecide(true)}
        >
          Approve
        </Button>
      </div>
    </li>
  );
}

/**
 * Approvals — below-floor prices (ADM-PLC-028, Super Admin): a price under the margin floor waits
 * here with the margin, the broker rate, the lowest price the floor allows and Placement's note.
 * Approved, it can be sent, accepted or recorded once; either way the owner is alerted.
 */
export function FloorApprovalsPanel() {
  const { data, isLoading } = useGetFloorApprovalsQuery('pending', {
    pollingInterval: 30_000,
    skipPollingIfUnfocused: true,
  });
  const items = data ?? [];
  if (isLoading || !items.length) return null;

  return (
    <section className="mb-4 rounded-[10px] border border-amber-300 bg-card p-4">
      <div className="flex items-center gap-2">
        <h2 className="text-[15px] font-bold text-foreground">
          Below-floor prices
        </h2>
        <PlPill tone="amber">{items.length} waiting</PlPill>
      </div>
      <p className="mt-1 text-[12px] text-muted-foreground">
        Placement can&apos;t send, accept or record these until you decide.
      </p>
      <ul className="mt-3 flex flex-col gap-3">
        {items.map((item) => (
          <Item key={item.id} item={item} />
        ))}
      </ul>
    </section>
  );
}
