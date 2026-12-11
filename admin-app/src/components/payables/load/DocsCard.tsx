'use client';

import { cn } from '@/lib/utils';
import { type ApLoad } from '@/lib/payables/ap-data';
import { fmtD, inr2 } from '@/lib/payables/ap-model';
import { Ic } from '@/components/payables/ui/ApUi';
import { useAp } from '@/components/payables/ApStore';
import { useApFile } from '@/components/payables/useApFile';
import {
  CARD,
  DOCUMENT_ICON,
  LAYOUT,
  SIDE_LIST_CLASSES,
  SUB_HEADING_CLASSES,
  TEXT,
} from '@/data/console-ui';
import { CommonButton } from '@/components/admin/ui/CommonButton';

export function DocsCard({ load }: { load: ApLoad }) {
  const ap = useAp();
  const file = useApFile();
  const paymentAdvices = load.requests.flatMap((request) =>
    request.payments.map((payment) => ({ request, payment }))
  );
  return (
    <section className={CARD.base} aria-labelledby="dc-h">
      <div className={cn(CARD.head, '!px-3')}>
        <h2 id="dc-h">Documents</h2>
        <div className={LAYOUT.spacer} />
        <span className={TEXT.sub}>
          {load.docs.length + paymentAdvices.length}
        </span>
      </div>
      <div className={cn(CARD.body, '!px-3 !pt-[5.4px]')}>
        <div className={cn(SUB_HEADING_CLASSES, '!mt-[5.4px]')}>
          Uploaded by AP
        </div>
        {paymentAdvices.length ? (
          <ul className={cn(SIDE_LIST_CLASSES, '[&_li]:!py-[9px]')}>
            {paymentAdvices.map(({ request, payment }) => (
              <li key={payment.id}>
                <span
                  className={cn(DOCUMENT_ICON.base, DOCUMENT_ICON.approved)}
                >
                  <Ic n="rupee" />
                </span>
                <div className={LAYOUT.fill}>
                  <div className={cn(TEXT.strong, '!text-[12.2px]')}>
                    {payment.advice}
                  </div>
                  <div className={TEXT.sub}>
                    Payment advice · {request.no} · {inr2(payment.amount)} ·{' '}
                    {payment.by} · {fmtD(payment.paidOn)}
                  </div>
                </div>
                <CommonButton
                  variant="ghost"
                  size="icon"
                  label={<Ic n="eye" className="size-5" />}
                  aria-label={`View ${payment.advice}`}
                  onClick={() =>
                    ap.open({
                      kind: 'advice',
                      id: load.id,
                      requestId: request.id,
                      paymentId: payment.id,
                    })
                  }
                />
                <CommonButton
                  variant="ghost"
                  size="icon"
                  label={<Ic n="dl" className="size-5" />}
                  aria-label={`Download ${payment.advice}`}
                  onClick={() => file.open(payment.adviceKey)}
                />
              </li>
            ))}
          </ul>
        ) : (
          <div className={cn(TEXT.sub, '!pt-[7.2px] !pr-0 !pb-[3.6px] !pl-0')}>
            No uploads yet
          </div>
        )}
        <div className={SUB_HEADING_CLASSES}>From Tracking</div>
        <ul className={cn(SIDE_LIST_CLASSES, '[&_li]:!py-[9px]')}>
          {load.docs.map((doc) => (
            <li key={doc.id}>
              <span
                className={cn(
                  DOCUMENT_ICON.base,
                  doc.kind === 'img' && DOCUMENT_ICON.image,
                  doc.kind === 'dmg' && DOCUMENT_ICON.damage
                )}
              >
                <Ic n={doc.kind === 'doc' ? 'doc' : 'img'} />
              </span>
              <div className={LAYOUT.fill}>
                <div className={cn(TEXT.strong, '!text-[12.2px]')}>
                  {doc.name}
                </div>
                <div className={TEXT.sub}>
                  {doc.by} · {fmtD(doc.on)}
                </div>
              </div>
              <CommonButton
                variant="ghost"
                size="icon"
                label={<Ic n="eye" className="size-5" />}
                aria-label={`View ${doc.name}`}
                onClick={() =>
                  ap.open({ kind: 'doc', id: load.id, docId: doc.id })
                }
              />
              <CommonButton
                variant="ghost"
                size="icon"
                label={<Ic n="dl" className="size-5" />}
                aria-label={`Download ${doc.name}`}
                onClick={() => file.open(doc.fileKey)}
              />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
