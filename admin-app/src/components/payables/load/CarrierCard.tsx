'use client';

import { cn } from '@/lib/utils';
import { type ApLoad } from '@/lib/payables/ap-data';
import { fmtD, tdsRate } from '@/lib/payables/ap-model';
import {
  CARD,
  KEY_VALUE_LIST_CLASSES,
  LAYOUT,
  PILL,
  SUB_HEADING_CLASSES,
  TEXT,
} from '@/data/console-ui';
import { Lock } from '@/components/payables/load/MoneyParts';

export function CarrierCard({ load }: { load: ApLoad }) {
  const carrier = load.carrier;
  const tdsPercent = tdsRate(carrier).rate;
  const telHref = (phone: string) => `tel:${phone.replace(/\s/g, '')}`;
  return (
    <section className={CARD.base} aria-labelledby="cr-h">
      <div className={CARD.head}>
        <h2 id="cr-h">Carrier</h2>
        <div className={LAYOUT.spacer} />
        <span className={cn(PILL.base, PILL.grey, PILL.noDot)}>
          {carrier.type}
        </span>
      </div>
      <div className={CARD.body}>
        <dl className={KEY_VALUE_LIST_CLASSES}>
          <dt>Name</dt>
          <dd>{carrier.name}</dd>
          <dt>Phone</dt>
          <dd>
            <a className={TEXT.link} href={telHref(carrier.phone)}>
              {carrier.phone}
            </a>
          </dd>
          <dt>Driver</dt>
          <dd>
            {load.driver.name} ·{' '}
            <a className={TEXT.link} href={telHref(load.driver.phone)}>
              {load.driver.phone}
            </a>
          </dd>
          <dt>Bank account</dt>
          <dd>
            {carrier.bank ? (
              <>
                {carrier.bank.bank} ••{carrier.bank.last4}
                <div className={TEXT.sub}>
                  {carrier.bank.ifsc} · {carrier.bank.holder}
                </div>
              </>
            ) : (
              <span className={TEXT.danger}>Not in master</span>
            )}
          </dd>
          <dt>PAN</dt>
          <dd className={TEXT.mono}>{carrier.pan}</dd>
          <dt>PAN category</dt>
          <dd>{carrier.panCat}</dd>
          <dt>Aadhaar and PAN</dt>
          <dd>
            {carrier.aadhaarLinked ? (
              'Linked'
            ) : (
              <span className={TEXT.danger}>Not linked</span>
            )}
          </dd>
          <dt>TDS declaration</dt>
          <dd>{carrier.declaration ? 'On file' : 'None'}</dd>
          <dt>TDS rate</dt>
          <dd>{tdsPercent}%</dd>
        </dl>
        <div className={cn(TEXT.sub, '!mt-[10.8px]')}>
          <Lock>
            From the {carrier.type.toLowerCase()} master. Payments go only to
            this account.
          </Lock>
        </div>
        {load.outcome === 'issue' ? (
          <>
            <div className={SUB_HEADING_CLASSES}>Delivery issue</div>
            <div className="text-[12.2px]">{load.issue}</div>
            <div className="mt-[7.2px]">
              {load.ar && load.ar.shipperPaid ? (
                <span className={cn(PILL.base, PILL.green)}>
                  Shipper paid {fmtD(load.ar.paidOn)}
                </span>
              ) : (
                <span className={cn(PILL.base, PILL.amber)}>
                  Shipper payment not recorded by Receivables
                </span>
              )}
            </div>
          </>
        ) : null}
      </div>
    </section>
  );
}
