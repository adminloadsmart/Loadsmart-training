'use client';

import { toast } from 'sonner';

import {
  TrackingCancelButton,
  TrackingDrawer,
  TrackingPrimaryButton,
} from '@/components/tracking/ui/TrackingDrawer';
import {
  TRACKING_BOX_CLASSES,
  TRACKING_SECTION_LABEL_CLASSES,
} from '@/data/tracking-ui';
import { getApiErrorMessage } from '@/lib/api/getApiErrorMessage';
import { approvalName, type ApprovalItem } from '@/lib/loadsmart-ops/approvals';
import { cn, formatInr } from '@/lib/utils';
import {
  useDecideChargeAsAdminMutation,
  useDecidePartnerAdvanceMutation,
} from '@/store/api/loadsmartOpsApi';

const NEXT: Record<string, string> = {
  advance: 'Tracking then follows up with accounts and records the payment.',
  now: 'Tracking then pays the carrier and records it.',
  balance: 'It goes to Payables with the balance.',
};

/** Super Admin approves a carrier advance or a charge. */
export function ApprovalDrawer({
  item,
  onClose,
}: {
  item: ApprovalItem;
  onClose: () => void;
}) {
  const [decideAdvance, advanceState] = useDecidePartnerAdvanceMutation();
  const [decideCharge, chargeState] = useDecideChargeAsAdminMutation();
  const busy = advanceState.isLoading || chargeState.isLoading;
  const isAdvance = item.kind === 'advance';
  const name = approvalName(item);

  const approve = async () => {
    try {
      if (isAdvance) {
        await decideAdvance({
          loadId: item.loadId,
          paymentId: item.id,
          decision: 'approved',
        }).unwrap();
      } else {
        await decideCharge({
          loadId: item.loadId,
          chargeId: item.id,
          decision: 'approved',
        }).unwrap();
      }
      toast.success(`${name.charAt(0).toUpperCase()}${name.slice(1)} approved`);
      onClose();
    } catch (error) {
      toast.error('Could not approve', {
        description: getApiErrorMessage(error),
      });
    }
  };

  return (
    <TrackingDrawer
      open
      onClose={onClose}
      title={isAdvance ? 'Approve advance' : 'Approve charge'}
      subtitle={[item.reference, item.carrier, isAdvance ? item.sub : null]
        .filter(Boolean)
        .join(' · ')}
      footer={
        <>
          <TrackingCancelButton onClick={onClose} />
          <TrackingPrimaryButton disabled={busy} onClick={() => void approve()}>
            {busy ? 'Approving…' : 'Approve'}
          </TrackingPrimaryButton>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <section className={cn(TRACKING_BOX_CLASSES, 'bg-muted/30')}>
          <h4 className={TRACKING_SECTION_LABEL_CLASSES}>{item.title}</h4>
          <dl className="mt-3 flex flex-col gap-2 text-[12.5px] tabular-nums">
            <div className="flex justify-between gap-3">
              <dt className="text-muted-foreground">Amount requested</dt>
              <dd className="font-semibold">{formatInr(item.amount)}</dd>
            </div>
            {isAdvance && item.net !== undefined ? (
              <>
                <div className="flex justify-between gap-3 text-red-600">
                  <dt>TDS</dt>
                  <dd className="font-semibold">
                    - {formatInr(item.tds ?? 0)}
                  </dd>
                </div>
                <div className="flex justify-between gap-3 border-t border-border pt-2">
                  <dt className="font-semibold">Net transfer</dt>
                  <dd className="font-bold">{formatInr(item.net)}</dd>
                </div>
              </>
            ) : null}
          </dl>
        </section>
        <p className="text-[13px] text-muted-foreground">
          {item.shipper}
          {item.raisedBy && item.raisedBy !== '—'
            ? ` · raised by ${item.raisedBy}`
            : ''}
          . {NEXT[isAdvance ? 'advance' : (item.payKind ?? 'advance')]}
        </p>
      </div>
    </TrackingDrawer>
  );
}
