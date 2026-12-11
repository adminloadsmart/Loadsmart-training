'use client';

import { cn } from '@/lib/utils';
import { type ApLoad } from '@/lib/payables/ap-data';
import {
  canEditMoney,
  inr,
  inr2,
  money,
  penalty,
  status,
} from '@/lib/payables/ap-model';
import { Ic } from '@/components/payables/ui/ApUi';
import { useAp } from '@/components/payables/ApStore';
import { CARD, LAYOUT, STATEMENT, TEXT } from '@/data/console-ui';
import { Lock, Row } from '@/components/payables/load/MoneyParts';
import { CommonButton } from '@/components/admin/ui/CommonButton';

export function MoneyCard({ load, canAct }: { load: ApLoad; canAct: boolean }) {
  const ap = useAp();
  const loadMoney = money(load);
  const canEdit = canAct && canEditMoney(load);
  const podPenalty = penalty(load);
  return (
    <section className={CARD.base} aria-labelledby="mn-h">
      <div className={CARD.head}>
        <h2 id="mn-h">Carrier balance</h2>
        <div className={LAYOUT.spacer} />
        {canEdit ? (
          <CommonButton
            variant="outline"
            label={
              <>
                <Ic n="plus" />
                Add deduction
              </>
            }
            onClick={() => ap.open({ kind: 'ded', id: load.id })}
          />
        ) : null}
      </div>
      <div className={CARD.body}>
        <div className={STATEMENT.base}>
          <Row label="Agreed carrier freight" amount={inr(load.freight)} />
          {load.charges
            .filter((charge) => charge.mode === 'with_balance')
            .map((charge) => (
              <Row
                key={charge.id}
                label={charge.head + ' charge'}
                sub="Approved by shipper and Super Admin · paid with balance"
                amount={'+ ' + inr(charge.amount)}
              />
            ))}
          <Row
            label="Advance paid"
            sub={
              load.advance ? 'Recorded by Tracking' : 'No advance on this load'
            }
            amount={load.advance ? '− ' + inr(load.advance) : inr(0)}
            negative={!!load.advance}
          />
          <Row
            label={
              load.pod.receivedOn || load.pod.lost
                ? 'POD penalty'
                : 'POD penalty so far'
            }
            sub={
              <>
                {podPenalty === null
                  ? 'Lost POD penalty rule on hold'
                  : podPenalty
                    ? 'Original POD is past its free days'
                    : 'Charged only after the free days'}
                {' · '}
                <Lock>Set by the system</Lock>
              </>
            }
            amount={
              podPenalty === null
                ? '—'
                : loadMoney.pen
                  ? '− ' + inr(loadMoney.pen)
                  : inr(0)
            }
            negative={!!loadMoney.pen}
          />
          {load.deductions.map((deduction) => (
            <Row
              key={deduction.id}
              label="Deduction"
              sub={
                <>
                  {deduction.reason}
                  {deduction.source === 'CS' ? (
                    <>
                      {' · '}
                      <Lock>From CS, agreed with the shipper</Lock>
                    </>
                  ) : null}
                </>
              }
              amount={'− ' + inr(deduction.amount)}
              negative
              actions={
                canEdit && deduction.source !== 'CS' ? (
                  <div className={STATEMENT.actions}>
                    <CommonButton
                      variant="ghost"
                      size="icon"
                      label={<Ic n="pencil" className="size-5" />}
                      aria-label="Edit deduction"
                      onClick={() =>
                        ap.open({
                          kind: 'ded',
                          id: load.id,
                          deductionId: deduction.id,
                        })
                      }
                    />
                    <CommonButton
                      variant="ghost"
                      size="icon"
                      label={<Ic n="trash" className="size-5" />}
                      aria-label="Remove deduction"
                      onClick={() =>
                        ap.open({
                          kind: 'delDed',
                          id: load.id,
                          deductionId: deduction.id,
                        })
                      }
                    />
                  </div>
                ) : undefined
              }
            />
          ))}
          <div className={cn(STATEMENT.row, STATEMENT.total)}>
            <div className={LAYOUT.fill}>Balance before TDS</div>
            <div className={STATEMENT.amount}>{inr(loadMoney.before)}</div>
          </div>
          <Row
            label={`TDS ${loadMoney.t.rate}%`}
            sub={`${loadMoney.t.why} · PAN ${load.carrier.pan}`}
            amount={loadMoney.t.rate ? '− ' + inr2(loadMoney.tdsTotal) : inr(0)}
            negative={loadMoney.t.rate > 0}
          />
          <div className={cn(STATEMENT.row, STATEMENT.total, STATEMENT.big)}>
            <div className={LAYOUT.fill}>Net payable</div>
            <div className={STATEMENT.amount}>{inr2(loadMoney.netTotal)}</div>
          </div>
          {loadMoney.paidTotal ? (
            <>
              <Row
                label="Paid so far"
                amount={'− ' + inr2(loadMoney.paidTotal)}
              />
              <div className={cn(STATEMENT.row, STATEMENT.total)}>
                <div className={LAYOUT.fill}>Still to pay</div>
                <div className={STATEMENT.amount}>
                  {inr2(Math.max(0, loadMoney.netTotal - loadMoney.paidTotal))}
                </div>
              </div>
            </>
          ) : null}
        </div>
        {loadMoney.chargesPaid ? (
          <div className={cn(TEXT.sub, '!mt-[9px]')}>
            Charges Tracking paid separately:{' '}
            {load.charges
              .filter((charge) => charge.mode === 'paid')
              .map((charge) => charge.head + ' ' + inr(charge.amount))
              .join(', ')}
            . Not added again.
          </div>
        ) : null}
        {!canEditMoney(load) && canAct && status(load) !== 'fully' ? (
          <div className={cn(TEXT.sub, '!mt-[9px]')}>
            <Lock>
              Deductions are locked while a request waits for Super Admin.
            </Lock>
          </div>
        ) : null}
      </div>
    </section>
  );
}
