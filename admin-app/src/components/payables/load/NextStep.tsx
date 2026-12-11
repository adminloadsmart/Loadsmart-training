'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';
import { TODAY, type ApLoad } from '@/lib/payables/ap-data';
import {
  bucketDays,
  days,
  fmtD,
  inr,
  inr2,
  lastRejected,
  money,
  reqState,
  requestBlock,
  status,
  STATUS,
} from '@/lib/payables/ap-model';
import { Ic, type IcName } from '@/components/payables/ui/ApUi';
import { useAp, useClaim } from '@/components/payables/ApStore';
import { LAYOUT, NEXT_STEP } from '@/data/console-ui';
import { CommonButton } from '@/components/admin/ui/CommonButton';

/** Raise a balance request, or say why it can't be raised yet. */
function useRequest() {
  const ap = useAp();
  return (load: ApLoad) => {
    const block = requestBlock(load);
    if (block && block.kind !== 'none') {
      ap.toast(block.why);
      return;
    }
    ap.open({ kind: 'request', id: load.id });
  };
}

export function NextStep({ load }: { load: ApLoad }) {
  const ap = useAp();
  const claim = useClaim();
  const request = useRequest();
  const loadStatus = status(load);
  const isSuperAdmin = ap.isSA;
  const mine = load.claimedBy === ap.me;
  const loadMoney = money(load);
  const box = (
    tone: '' | 'amber' | 'red' | 'green',
    icon: IcName,
    heading: React.ReactNode,
    paragraph?: React.ReactNode,
    buttons?: React.ReactNode
  ) => (
    <section
      className={cn(NEXT_STEP.base, NEXT_STEP[tone || 'blue'])}
      aria-label="Next step"
    >
      <div data-slot="icon">
        <Ic n={icon} />
      </div>
      <div className={NEXT_STEP.text}>
        <h2>{heading}</h2>
        {paragraph ? <p>{paragraph}</p> : null}
      </div>
      <div className={LAYOUT.buttonRow}>{buttons}</div>
    </section>
  );
  const pending = load.requests.find((r) => r.status === 'pending');
  const bank = load.carrier.bank;

  if (isSuperAdmin && pending)
    return box(
      'amber',
      'shield',
      `Balance request ${pending.no} for ${inr(pending.gross)}`,
      `Raised by ${pending.raisedBy} on ${fmtD(pending.raisedOn)}. Net transfer after ${pending.tdsPercent}% TDS is ${inr2(loadMoney.reqNet(pending))} to ${bank ? bank.bank + ' ••' + bank.last4 : 'no account on file'}.`,
      <>
        <CommonButton
          variant="destructive-outline"
          size="default"
          label="Reject"
          onClick={() =>
            ap.open({ kind: 'reject', id: load.id, requestId: pending.id })
          }
        />
        <CommonButton
          size="default"
          label={
            <>
              <Ic n="check" />
              Approve
            </>
          }
          onClick={() =>
            ap.open({ kind: 'approve', id: load.id, requestId: pending.id })
          }
        />
      </>
    );
  if (!load.claimedBy)
    return box(
      '',
      'inbox',
      'Claim this load to start',
      'Once claimed, it moves to My loads and nobody else in AP sees it.',
      <CommonButton
        size="default"
        label="Claim load"
        onClick={() => claim(load)}
      />
    );
  if (!mine)
    return loadStatus === 'fully'
      ? box(
          'green',
          'check',
          'Carrier fully paid',
          `${inr2(loadMoney.paidTotal)} paid across ${load.requests.filter((r) => r.status === 'approved').length} transfer(s).`
        )
      : box(
          '',
          'user',
          `${load.ownerName} is working this load`,
          `${STATUS[loadStatus].label}.`
        );
  const rejectedRequest = lastRejected(load);
  const block = requestBlock(load);
  const approvedDue = load.requests.find((r) =>
    ['approved', 'part'].includes(reqState(load, r))
  );
  const raise = (label: string) => (
    <CommonButton size="default" label={label} onClick={() => request(load)} />
  );
  switch (loadStatus) {
    case 'nomethod':
      return box(
        'amber',
        'truck',
        'Record how the original POD is coming back',
        'Call the driver, then record the delivery method and when it will reach the office.',
        <>
          <CommonButton
            variant="outline"
            size="default"
            label={
              <>
                <Ic n="phone" />
                Log a call
              </>
            }
            onClick={() => ap.open({ kind: 'call', id: load.id })}
          />
          <CommonButton
            size="default"
            label="Record POD details"
            onClick={() => ap.open({ kind: 'pod', id: load.id })}
          />
        </>
      );
    case 'transit': {
      const late = days(load.pod.expected, TODAY);
      const daysInBucket = bucketDays(load);
      return box(
        late > 0 ? 'red' : '',
        'truck',
        late > 0
          ? `Original POD is ${late} ${late === 1 ? 'day' : 'days'} late`
          : `Original POD expected ${fmtD(load.pod.expected)}`,
        `${load.pod.method === 'courier' ? load.pod.courier + ' · AWB ' + load.pod.awb : 'Driver ' + load.driver.name + ' is bringing it'}. ${daysInBucket} days since the POD image${load.podPenalty ? ', penalty is running' : ''}.`,
        <>
          <CommonButton
            variant="outline"
            size="default"
            label="Mark lost"
            onClick={() => ap.open({ kind: 'lost', id: load.id })}
          />
          <CommonButton
            size="default"
            label={
              <>
                <Ic n="check" />
                Mark received
              </>
            }
            onClick={() => ap.open({ kind: 'received', id: load.id })}
          />
        </>
      );
    }
    case 'lost':
    case 'received':
      if (rejectedRequest)
        return box(
          'red',
          'alert',
          `${rejectedRequest.no} was rejected`,
          rejectedRequest.reason,
          raise('Fix and resubmit')
        );
      if (block && block.kind === 'ar')
        return box('amber', 'lock', 'Balance on hold', block.why);
      if (block && block.kind === 'bank')
        return box('red', 'alert', 'Bank account missing', block.why);
      if (block) return box('amber', 'lock', 'Balance on hold', block.why);
      return box(
        '',
        'rupee',
        loadStatus === 'lost'
          ? 'POD lost. You can still raise the balance request'
          : 'Original POD received. Raise the balance request',
        `Net payable ${inr2(loadMoney.netTotal)} after ${loadMoney.t.rate}% TDS.`,
        raise('Raise balance request')
      );
    case 'requested':
      return pending
        ? box(
            'amber',
            'clock',
            `Waiting for Super Admin on ${pending.no}`,
            `Raised ${fmtD(pending.raisedOn)} for ${inr(pending.gross)}. Deductions are locked until it is decided.`,
            <CommonButton
              variant="outline"
              size="default"
              label="Withdraw request"
              onClick={() =>
                ap.open({
                  kind: 'withdraw',
                  id: load.id,
                  requestId: pending.id,
                })
              }
            />
          )
        : null;
    case 'partly':
      if (approvedDue && bank)
        return box(
          '',
          'rupee',
          `${approvedDue.no} approved. Record the payment once it has gone through`,
          `${inr2(loadMoney.reqNet(approvedDue) - loadMoney.paidNet(approvedDue))} to transfer to ${bank.bank} ••${bank.last4}.`,
          <CommonButton
            size="default"
            label="Record payment"
            onClick={() =>
              ap.open({
                kind: 'pay',
                id: load.id,
                requestId: approvedDue.id,
              })
            }
          />
        );
      return box(
        '',
        'rupee',
        `${inr(loadMoney.available)} of the balance is not requested yet`,
        '',
        raise('Raise balance request')
      );
    case 'fully':
      return box(
        'green',
        'check',
        'Carrier fully paid',
        `${inr2(loadMoney.paidTotal)} paid. Payment records stay editable if a detail was entered wrong.`
      );
  }
  return null;
}
