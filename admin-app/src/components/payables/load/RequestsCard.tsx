'use client';

import { cn } from '@/lib/utils';
import { type ApLoad } from '@/lib/payables/ap-data';
import { fmtD, inr, inr2, money, reqState } from '@/lib/payables/ap-model';
import { Ic } from '@/components/payables/ui/ApUi';
import { useAp } from '@/components/payables/ApStore';
import {
  BUTTON,
  CARD,
  LAYOUT,
  PILL,
  REQUEST,
  TEXT,
  TIMELINE,
} from '@/data/console-ui';
import { CommonButton } from '@/components/admin/ui/CommonButton';

const REQ_PILL: Record<
  string,
  [string, 'amber' | 'blue' | 'green' | 'red' | 'grey']
> = {
  pending: ['Waiting for Super Admin', 'amber'],
  approved: ['Approved, not paid', 'blue'],
  part: ['Part paid', 'blue'],
  paid: ['Paid', 'green'],
  rejected: ['Rejected', 'red'],
  withdrawn: ['Withdrawn', 'grey'],
};

export function RequestsCard({ load }: { load: ApLoad }) {
  const ap = useAp();
  if (!load.requests.length) return null;
  const loadMoney = money(load);
  const isSuperAdmin = ap.isSA;
  const mine = load.claimedBy === ap.me;
  return (
    <section className={CARD.base} aria-labelledby="rq-h">
      <div className={CARD.head}>
        <h2 id="rq-h">Balance requests and payments</h2>
      </div>
      <div className={cn(CARD.body, '!pt-[3.6px]')}>
        {load.requests
          .slice()
          .reverse()
          .map((request) => {
            const requestState = reqState(load, request);
            const net = loadMoney.reqNet(request);
            const paid = loadMoney.paidNet(request);
            const pill = REQ_PILL[requestState];
            return (
              <article className={REQUEST.base} key={request.id}>
                <div className={REQUEST.head}>
                  <span className={TEXT.strong}>{request.no}</span>
                  <span className={cn(PILL.base, PILL[pill[1]])}>
                    {pill[0]}
                  </span>
                  <div className={LAYOUT.spacer} />
                  {mine && requestState === 'pending' ? (
                    <CommonButton
                      variant="ghost"
                      label="Withdraw"
                      onClick={() =>
                        ap.open({
                          kind: 'withdraw',
                          id: load.id,
                          requestId: request.id,
                        })
                      }
                    />
                  ) : null}
                  {isSuperAdmin && requestState === 'pending' ? (
                    <>
                      <CommonButton
                        variant="destructive-outline"
                        label="Reject"
                        onClick={() =>
                          ap.open({
                            kind: 'reject',
                            id: load.id,
                            requestId: request.id,
                          })
                        }
                      />
                      <CommonButton
                        label="Approve"
                        onClick={() =>
                          ap.open({
                            kind: 'approve',
                            id: load.id,
                            requestId: request.id,
                          })
                        }
                      />
                    </>
                  ) : null}
                  {mine &&
                  (requestState === 'approved' || requestState === 'part') ? (
                    <CommonButton
                      label="Record payment"
                      onClick={() =>
                        ap.open({
                          kind: 'pay',
                          id: load.id,
                          requestId: request.id,
                        })
                      }
                    />
                  ) : null}
                </div>
                <div className={REQUEST.numbers}>
                  <div>
                    Requested<b>{inr(request.gross)}</b>
                  </div>
                  <div>
                    TDS {request.tdsPercent}%<b>{inr2(request.tds)}</b>
                  </div>
                  <div>
                    Net transfer<b>{inr2(net)}</b>
                  </div>
                </div>
                {requestState === 'rejected' ? (
                  <div className={REQUEST.reason}>
                    <b>Reason from Super Admin</b>
                    {request.reason}
                  </div>
                ) : null}
                <ul className={TIMELINE.base}>
                  <li>
                    <span className={cn(TIMELINE.dot, TIMELINE.dotOk)} />
                    <div data-slot="title" className={TIMELINE.title}>
                      Raised
                    </div>
                    <div className={TIMELINE.meta}>
                      {request.raisedBy} · {fmtD(request.raisedOn)}
                    </div>
                  </li>
                  <li>
                    <span
                      className={cn(
                        TIMELINE.dot,
                        requestState === 'pending'
                          ? TIMELINE.dotWait
                          : requestState === 'rejected'
                            ? TIMELINE.dotBad
                            : requestState === 'withdrawn'
                              ? ''
                              : TIMELINE.dotOk
                      )}
                    />
                    <div data-slot="title" className={TIMELINE.title}>
                      {requestState === 'pending'
                        ? 'Super Admin approval'
                        : requestState === 'rejected'
                          ? 'Rejected by Super Admin'
                          : requestState === 'withdrawn'
                            ? 'Withdrawn by AP'
                            : 'Approved by Super Admin'}
                    </div>
                    <div className={TIMELINE.meta}>
                      {requestState === 'pending'
                        ? 'Waiting'
                        : fmtD(request.decidedOn)}
                    </div>
                  </li>
                  {requestState === 'approved' ||
                  requestState === 'part' ||
                  requestState === 'paid' ? (
                    <li>
                      <span
                        className={cn(
                          TIMELINE.dot,
                          requestState === 'paid'
                            ? TIMELINE.dotOk
                            : TIMELINE.dotWait
                        )}
                      />
                      <div data-slot="title" className={TIMELINE.title}>
                        {requestState === 'paid' ? 'Paid in full' : 'Payment'}
                      </div>
                      <div className={TIMELINE.meta}>
                        {inr2(paid)} of {inr2(net)} recorded
                      </div>
                      {request.payments.map((payment) => (
                        <div className={REQUEST.payment} key={payment.id}>
                          <div className={LAYOUT.fill}>
                            <div className={cn(TEXT.strong, TEXT.numeric)}>
                              {inr2(payment.amount)} · {payment.mode}
                            </div>
                            <div className={TEXT.sub}>
                              UTR{' '}
                              <span className={cn(TEXT.mono, 'text-[12.5px]')}>
                                {payment.utr}
                              </span>{' '}
                              · {fmtD(payment.paidOn)}
                            </div>
                            <CommonButton
                              variant="ghost"
                              size="xs"
                              label={
                                <>
                                  <Ic n="doc" />
                                  <span>{payment.advice}</span>
                                  <Ic n="eye" />
                                </>
                              }
                              className={BUTTON.fileChip}
                              onClick={() =>
                                ap.open({
                                  kind: 'advice',
                                  id: load.id,
                                  requestId: request.id,
                                  paymentId: payment.id,
                                })
                              }
                            />
                          </div>
                          {mine ? (
                            <CommonButton
                              variant="ghost"
                              size="icon"
                              label={<Ic n="pencil" className="size-5" />}
                              aria-label="Edit payment"
                              onClick={() =>
                                ap.open({
                                  kind: 'pay',
                                  id: load.id,
                                  requestId: request.id,
                                  paymentId: payment.id,
                                })
                              }
                            />
                          ) : null}
                        </div>
                      ))}
                    </li>
                  ) : null}
                </ul>
              </article>
            );
          })}
      </div>
    </section>
  );
}
