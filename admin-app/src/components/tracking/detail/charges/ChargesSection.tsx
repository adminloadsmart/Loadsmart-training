'use client';

import * as React from 'react';
import { IndianRupee, Plus } from 'lucide-react';

import { AddChargeDrawer } from '@/components/tracking/detail/charges/AddChargeDrawer';
import { ChargesTable } from '@/components/tracking/detail/charges/ChargesTable';
import {
  TrackingEmpty,
  TrackingSectionHeader,
} from '@/components/tracking/ui/TrackingUi';
import { BUTTON, TEXT } from '@/data/console-ui';
import { cn } from '@/lib/utils';
import type { ChargesAdvanceTabProps } from '@/types/components/tracking';

/** Every charge on the trip, and Add charge. */
export function ChargesSection({
  detail,
  onOpenCharge,
  onApprove,
  onPayCharge,
  canApprove,
}: Pick<
  ChargesAdvanceTabProps,
  'detail' | 'onOpenCharge' | 'onApprove' | 'onPayCharge' | 'canApprove'
>) {
  const { load, charges } = detail;
  const [adding, setAdding] = React.useState(false);

  return (
    <>
      <TrackingSectionHeader
        title="Charges"
        className="mt-[22px]"
        action={
          <button
            type="button"
            className={cn(BUTTON.base, BUTTON.primary, BUTTON.small)}
            onClick={() => setAdding(true)}
          >
            <Plus />
            Add charge
          </button>
        }
      />
      <div className={cn(TEXT.sub, '!mt-[6px] !mr-0 !mb-[10px] !ml-0')}>
        The shipper approves first (or you, on their behalf after a call), then
        Super Admin checks it. Detention is added here as a charge.
      </div>
      {charges.length ? (
        <ChargesTable
          charges={charges}
          isOwner={Boolean(detail.trackingOwner?.isMe)}
          canApprove={canApprove}
          onOpenCharge={onOpenCharge}
          onApprove={onApprove}
          onPayCharge={onPayCharge}
        />
      ) : (
        <TrackingEmpty
          icon={<IndianRupee />}
          title="No charges on this load"
          text="Add loading, unloading, detention or other charges the driver or carrier reports."
          className="py-6"
        />
      )}

      {adding ? (
        <AddChargeDrawer
          loadId={load.id}
          reference={detail.elrNumber ?? load.loadNo}
          onClose={() => setAdding(false)}
        />
      ) : null}
    </>
  );
}
