'use client';

import { ChevronRight, Paperclip } from 'lucide-react';

import { TrackingTag } from '@/components/tracking/ui/TrackingTag';
import { BUTTON, TABLE, TEXT } from '@/data/console-ui';
import { cn, formatInr } from '@/lib/utils';
import type { ChargesAdvanceTabProps } from '@/types/components/tracking';

export function ChargesTable({
  charges,
  isOwner,
  canApprove,
  onOpenCharge,
  onApprove,
  onPayCharge,
}: Pick<
  ChargesAdvanceTabProps,
  'canApprove' | 'onOpenCharge' | 'onApprove' | 'onPayCharge'
> & {
  charges: ChargesAdvanceTabProps['detail']['charges'];
  /** Only the load's owner records what was paid. */
  isOwner: boolean;
}) {
  return (
    <div className={cn(TABLE.wrap, TABLE.inset)}>
      <table className={TABLE.base}>
        <thead>
          <tr>
            <th>Charge</th>
            <th className={TABLE.alignRight}>Amount</th>
            <th>Status and approvals</th>
            <th>
              <span className={'sr-only'}>Open</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {charges.map((charge) => (
            <tr
              key={charge.id}
              tabIndex={0}
              className={TABLE.clickRow}
              onClick={() => onOpenCharge(charge.id)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') onOpenCharge(charge.id);
              }}
            >
              <td className={TABLE.chargeName}>
                <div className={TEXT.strong}>{charge.label}</div>
                <div className={TEXT.sub}>{charge.note}</div>
                {charge.proofUrl ? (
                  <a
                    className={BUTTON.fileChip}
                    href={charge.proofUrl}
                    target="_blank"
                    rel="noreferrer"
                    onClick={(event) => event.stopPropagation()}
                  >
                    <Paperclip />
                    <span>{charge.proof}</span>
                  </a>
                ) : (
                  <div className={TEXT.sub}>{charge.proof}</div>
                )}
              </td>
              <td className={cn(TABLE.alignRight, TEXT.numeric, TEXT.strong)}>
                {formatInr(charge.amount)}
              </td>
              <td className={TABLE.chargeStatus}>
                <TrackingTag
                  label={charge.shipperApproval.label}
                  tone={charge.shipperApproval.tone}
                />
                {charge.approvalNote ? (
                  <div className={cn(TEXT.sub, '!mt-[4px]')}>
                    {charge.approvalNote}
                  </div>
                ) : null}
                <div className={cn(TEXT.sub, '!mt-[4px]')}>
                  Paid with {charge.paidWith.toLowerCase()}
                  {charge.paid ? ' · paid' : ''}
                </div>
                {canApprove && charge.status === 'pending_admin' ? (
                  <button
                    type="button"
                    className={cn(
                      BUTTON.base,
                      BUTTON.primary,
                      BUTTON.small,
                      '!mt-[6px]'
                    )}
                    onClick={(event) => {
                      event.stopPropagation();
                      onApprove(charge.id);
                    }}
                  >
                    Approve
                  </button>
                ) : null}
                {isOwner &&
                charge.status === 'approved' &&
                charge.payKind === 'now' &&
                !charge.paid ? (
                  <button
                    type="button"
                    className={cn(
                      BUTTON.base,
                      BUTTON.primary,
                      BUTTON.small,
                      '!mt-[6px]'
                    )}
                    onClick={(event) => {
                      event.stopPropagation();
                      onPayCharge(charge.id);
                    }}
                  >
                    Record payment
                  </button>
                ) : null}
              </td>
              <td className={cn(TABLE.alignRight, TEXT.noWrap)}>
                <ChevronRight className={TABLE.chevron} aria-hidden="true" />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
