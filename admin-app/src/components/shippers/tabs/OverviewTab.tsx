import * as React from 'react';
import { CheckCircle2, Pencil } from 'lucide-react';

import { EditTermsDrawer } from '@/components/shippers/EditTermsDrawer';
import {
  advanceText,
  headLabel,
  inr,
  podText,
  gstTreatmentText,
  roleLabel,
} from '@/lib/shipper-terms';

import { formatDay } from '@/lib/shippers';
import type { ShipperAccountProfile } from '@/types/loadsmart-ops';

function Tile({
  label,
  value,
  detail,
}: {
  label: string;
  value: string;
  detail: string;
}) {
  return (
    <div className="rounded-2xl border border-border bg-card px-6 py-5 shadow-sm">
      <div className="text-[14px] text-muted-foreground">{label}</div>
      <div className="mt-3 font-poppins text-[32px] font-bold leading-none tabular-nums">
        {value}
      </div>
      <div className="mt-3 text-[14px] text-muted-foreground/80">{detail}</div>
    </div>
  );
}

function Row({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid grid-cols-[150px_1fr] gap-3 py-2 text-[14.5px] sm:grid-cols-[190px_1fr]">
      <div className="text-muted-foreground">{label}</div>
      <div>{children}</div>
    </div>
  );
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

export function OverviewTab({ profile }: { profile: ShipperAccountProfile }) {
  const { kpis, company, terms } = profile;
  const [editing, setEditing] = React.useState(false);
  const phone = company.contact.phone;

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Tile
          label="Loads, last 30 days"
          value={String(kpis.loadsLast30Days)}
          detail={`${kpis.loadsTotal} in total`}
        />
        <Tile
          label="Outstanding"
          value={inr(kpis.outstanding)}
          detail={plural(kpis.outstandingInvoices, 'invoice')}
        />
        <Tile
          label="Overdue"
          value={inr(kpis.overdue)}
          detail={
            kpis.overdueInvoices
              ? `${plural(kpis.overdueInvoices, 'invoice')}${
                  kpis.overdueDays ? `, ${kpis.overdueDays} days` : ''
                }`
              : 'Nothing overdue'
          }
        />
        <Tile
          label="Rating"
          value={kpis.rating === null ? '—' : kpis.rating.toFixed(1)}
          detail={
            kpis.ratingCount
              ? `From ${plural(kpis.ratingCount, 'rating')}`
              : 'No ratings yet'
          }
        />
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1.1fr_1fr]">
        <section className="rounded-2xl border border-border bg-card p-8 shadow-sm">
          <div className="mb-4 flex items-center justify-between gap-3 border-b border-border pb-5">
            <h3 className="font-poppins text-[20px] font-bold">Company</h3>
            <span className="text-[13px] text-muted-foreground/80">
              From onboarding · View only
            </span>
          </div>
          <Row label="Legal name">
            <div>{company.legalName ?? '—'}</div>
            {company.gstNameMatched ? (
              <div className="mt-0.5 flex items-center gap-1 text-[11.5px] text-success">
                <CheckCircle2 className="size-3.5" />
                GST API · name matched
                {company.gstVerifiedAt
                  ? ` · ${formatDay(company.gstVerifiedAt)}`
                  : ''}
              </div>
            ) : null}
          </Row>
          <Row label="GSTIN">{company.gstin ?? '—'}</Row>
          <Row label="PAN">{company.pan ?? '—'}</Row>
          <Row label="Own fleet">
            {company.hasOwnFleet === null
              ? '—'
              : company.hasOwnFleet
                ? 'Yes'
                : 'No'}
          </Row>
          <Row label="Address">{company.address || '—'}</Row>
          <Row label="Contact">
            {company.contact.name ?? '—'}
            {phone ? (
              <>
                {' · '}
                <a
                  href={`tel:${phone.replace(/\s/g, '')}`}
                  className="text-primary hover:underline"
                >
                  {phone}
                </a>
              </>
            ) : null}
          </Row>
          {company.contact.email ? (
            <Row label="Email">
              <a
                href={`mailto:${company.contact.email}`}
                className="text-primary hover:underline"
              >
                {company.contact.email}
              </a>
            </Row>
          ) : null}
          {profile.approvedAt ? (
            <p className="mt-6 border-t border-border pt-6 text-[13.5px] text-muted-foreground/80">
              Approved {formatDay(profile.approvedAt)}
            </p>
          ) : null}
        </section>

        <section className="rounded-2xl border border-border bg-card p-8 shadow-sm">
          <div className="mb-4 flex items-center justify-between gap-3 border-b border-border pb-5">
            <h3 className="font-poppins text-[20px] font-bold">
              Operations terms
            </h3>
            {terms.configured ? (
              <span className="rounded-full bg-blue-50 px-4 py-1.5 text-[13px] font-medium text-primary ring-1 ring-inset ring-blue-200">
                Added by Loadsmart
              </span>
            ) : null}
          </div>
          <Row label="Shipper advance">{advanceText(terms)}</Row>
          <Row label="Balance paid by">
            {terms.balancePayer === 'consignee' ? 'Consignee' : 'Shipper'}
          </Row>
          <Row label="Balance due">
            {terms.creditDays === null
              ? 'Default credit days'
              : `${terms.creditDays} days from invoice receipt`}
          </Row>
          <Row label="POD type">{podText(terms.podType)}</Row>
          <Row label="GST treatment">
            {gstTreatmentText(terms.gstTreatment)}
          </Row>
          <Row label="Physical LR">
            {terms.physicalLr
              ? `Yes${terms.physicalLrNote ? ` · ${terms.physicalLrNote}` : ''}`
              : 'No'}
          </Row>
          <Row label="Preapproved">
            {terms.preapprovedCharges.length
              ? terms.preapprovedCharges.map((charge) => (
                  <div key={charge.head}>
                    {headLabel(charge.head)}
                    {charge.maxAmount === null
                      ? ''
                      : ` up to ${inr(charge.maxAmount)} per load`}
                  </div>
                ))
              : '—'}
          </Row>
          <Row label="Billing">
            {terms.billingInstructions.length || terms.billingNote ? (
              <>
                {terms.billingInstructions.map((rule) => (
                  <div key={rule.head}>
                    Bill only {headLabel(rule.head).toLowerCase()} charges above{' '}
                    {inr(rule.notBilledUnder)}
                  </div>
                ))}
                {terms.billingNote ? <div>{terms.billingNote}</div> : null}
              </>
            ) : (
              '—'
            )}
          </Row>
          <div className="mt-6 flex flex-col items-start gap-3 border-t border-border pt-6">
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-4 py-2.5 text-[14px] font-medium hover:bg-muted/50"
            >
              <Pencil className="size-3.5" />
              Edit terms
            </button>
            {terms.updatedAt ? (
              <span className="text-[13.5px] text-muted-foreground/80">
                Changed {formatDay(terms.updatedAt)}
                {terms.updatedBy
                  ? ` by ${terms.updatedBy}${
                      terms.updatedByRole
                        ? ` (${roleLabel(terms.updatedByRole)})`
                        : ''
                    }`
                  : ''}
                {' · applies to new loads'}
              </span>
            ) : (
              <span className="text-[13.5px] text-muted-foreground/80">
                Standard terms · applies to new loads
              </span>
            )}
          </div>
          <EditTermsDrawer
            tenantId={profile.id}
            terms={terms}
            open={editing}
            onClose={() => setEditing(false)}
          />
        </section>
      </div>
    </div>
  );
}
