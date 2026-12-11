'use client';

import { Phone, SquarePen, Check } from 'lucide-react';

import {
  ACTION_BTN,
  BackLink,
  DOT_CLASS,
  DetailHeader,
  KeyRow,
  KpiTiles,
  Panel,
  TH,
  Tag,
} from '@/components/partners/PartnerParts';
import {
  FLEET_OWNER_DETAIL as D,
  FLEET_OWNERS,
} from '@/data/fleet-owners-data';
import { cn } from '@/lib/utils';

export function FleetOwnerDetail({ id }: { id: string }) {
  const row = FLEET_OWNERS.find((r) => r.id === id) ?? FLEET_OWNERS[0];
  const owner = row.id === FLEET_OWNERS[0].id ? D.owner.name : row.contact;
  const phone = row.id === FLEET_OWNERS[0].id ? D.owner.phone : row.phone;

  return (
    <div className="flex flex-col gap-6">
      <BackLink href="/fleet-owners" label="Back to Fleet Owners" />

      <DetailHeader
        name={row.name}
        tag={<Tag label={row.status.label} tone={row.status.tone} pill />}
        extraTag={
          D.whatsapp ? (
            <Tag label="WhatsApp opted in" tone="muted" pill />
          ) : null
        }
        meta={`${D.location} · Trucker sales ${row.sales} · ASM Sukhnoor Gill · ${D.approvedLine}`}
        actions={
          <>
            <a href={`tel:${phone.replace(/\s/g, '')}`} className={ACTION_BTN}>
              <Phone className="size-4" />
              Call Owner
            </a>
            <button type="button" className={ACTION_BTN}>
              <Phone className="size-4" />
              Call Manager
            </button>
            <button type="button" className={ACTION_BTN}>
              <SquarePen className="size-4" />
              Log note
            </button>
          </>
        }
      />

      <KpiTiles items={D.kpis} />

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[1fr_380px]">
        <div className="flex min-w-0 flex-col gap-6">
          <Panel
            title="Trucks"
            note="Added by the carrier in the app · checked daily on Vahan"
            flush
          >
            <div className="overflow-x-auto border-t border-border">
              <table className="w-full min-w-[640px] text-left">
                <thead>
                  <tr className="border-b border-border bg-head-table">
                    {['Truck', 'Truck type', 'GVW', 'Vahan & papers'].map(
                      (h) => (
                        <th key={h} className={TH}>
                          {h}
                        </th>
                      )
                    )}
                    <th className={TH}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {D.trucks.map((t) => (
                    <tr
                      key={t.reg}
                      className="border-b border-border last:border-b-0"
                    >
                      <td className="px-6 py-5 text-[14.5px] font-semibold">
                        {t.reg}
                      </td>
                      <td className="px-6 py-5 text-[14px]">{t.type}</td>
                      <td className="px-6 py-5 text-[14px]">{t.gvw}</td>
                      <td className="px-6 py-5">
                        <Tag label={t.papers.label} tone={t.papers.tone} />
                      </td>
                      <td className="px-6 py-5">
                        <Tag label={t.status.label} tone={t.status.tone} pill />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>

          <Panel title="Drivers" note="Checked on Sarathi" flush>
            <div className="overflow-x-auto border-t border-border">
              <table className="w-full min-w-[640px] text-left">
                <thead>
                  <tr className="border-b border-border bg-head-table">
                    {['Driver', 'DL classes', 'Valid till', 'DL copy'].map(
                      (h) => (
                        <th key={h} className={TH}>
                          {h}
                        </th>
                      )
                    )}
                    <th className={TH}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {D.drivers.map((d) => (
                    <tr
                      key={d.name}
                      className="border-b border-border last:border-b-0"
                    >
                      <td className="px-6 py-4">
                        <div className="text-[14.5px] font-semibold">
                          {d.name}
                        </div>
                        <div className="text-[13px] text-primary">
                          {d.phone}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-[14px]">{d.classes}</td>
                      <td className="px-6 py-4 text-[14px]">{d.validTill}</td>
                      <td className="px-6 py-4">
                        <Tag label={d.dlCopy.label} tone={d.dlCopy.tone} />
                      </td>
                      <td className="px-6 py-4">
                        <Tag label={d.status.label} tone={d.status.tone} pill />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>

          <Panel title="Activity">
            <ol className="relative mt-2 flex flex-col gap-5 before:absolute before:bottom-2 before:left-[5px] before:top-2 before:w-px before:bg-border">
              {D.activity.map((a) => (
                <li key={a.text} className="relative flex gap-4">
                  <span
                    className={cn(
                      'z-10 mt-1.5 size-3 shrink-0 rounded-full ring-4 ring-card',
                      DOT_CLASS[a.tone]
                    )}
                  />
                  <div>
                    <div className="text-[14.5px]">{a.text}</div>
                    <div className="text-[12.5px] text-muted-foreground">
                      {a.meta}
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          </Panel>
        </div>

        <div className="flex min-w-0 flex-col gap-6">
          <Panel
            title="Owner and firm"
            upper
            aside={<Tag label="From onboarding" tone="muted" />}
          >
            <KeyRow
              label="Owner"
              sub={<span className="text-primary">{phone}</span>}
            >
              {owner}
            </KeyRow>
            <KeyRow
              label="Manager"
              sub={<span className="text-primary">{D.owner.managerPhone}</span>}
            >
              {D.owner.manager}
            </KeyRow>
            <KeyRow label="Type">{D.firm.type}</KeyRow>
            <KeyRow
              label="PAN"
              sub={
                <span className="inline-flex items-center gap-1 text-emerald-600">
                  <Check className="size-3.5" />
                  {D.firm.panCheck}
                </span>
              }
            >
              <b>{D.firm.pan}</b>
            </KeyRow>
            <KeyRow
              label="Aadhaar"
              sub={
                <span className="inline-flex items-center gap-1 text-emerald-600">
                  <Check className="size-3.5" />
                  {D.firm.aadhaarCheck}
                </span>
              }
            >
              <b>{D.firm.aadhaar}</b>
            </KeyRow>
            <KeyRow label="Address">{D.firm.address}</KeyRow>
            <KeyRow label="TDS">{D.firm.tds}</KeyRow>
          </Panel>

          <Panel title="Bank account" upper>
            <KeyRow label="Account name">{D.bank.name}</KeyRow>
            <KeyRow label="Account number">
              <b>{D.bank.number}</b>
            </KeyRow>
            <KeyRow label="IFSC">{D.bank.ifsc}</KeyRow>
            <KeyRow
              label="Check"
              sub={
                <span className="inline-flex items-center gap-1 text-emerald-600">
                  <Check className="size-3.5" />
                  {D.bank.checkNote}
                </span>
              }
            >
              <span className="text-[13.5px] font-normal text-muted-foreground">
                {D.bank.check}
              </span>
            </KeyRow>
          </Panel>

          <Panel
            title="Added by Loadsmart"
            upper
            aside={<Tag label="Approval fills these" tone="blue" pill />}
          >
            <KeyRow label="Trucker salesperson">{row.sales}</KeyRow>
            <KeyRow
              label="Carrier advance on loading"
              sub={
                <span className="text-muted-foreground">
                  {D.added.advanceNote}
                </span>
              }
            >
              {D.added.advance}
            </KeyRow>
            <div className="border-t border-border pt-3.5 text-[14.5px] text-muted-foreground">
              Placement note
            </div>
            <p className="mt-2 rounded-xl bg-muted/50 px-4 py-3 text-[14px] leading-relaxed">
              {D.added.note}
            </p>
          </Panel>

          <Panel title="Documents" upper>
            <ul className="flex flex-col gap-3">
              {D.documents.map((doc) => (
                <li
                  key={doc.title}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border px-4 py-3"
                >
                  <div>
                    <div className="text-[14.5px] font-medium">{doc.title}</div>
                    <div className="text-[12.5px] text-muted-foreground">
                      {doc.meta}
                    </div>
                  </div>
                  <Tag label={doc.tag.label} tone={doc.tag.tone} />
                </li>
              ))}
            </ul>
          </Panel>

          <Panel title="Preferred lanes" upper>
            <div className="flex flex-wrap gap-2.5">
              {D.lanes.map((lane) => (
                <span
                  key={lane}
                  className="rounded-lg bg-muted px-3.5 py-2 text-[14px]"
                >
                  {lane}
                </span>
              ))}
            </div>
            <p className="mt-4 text-[13px] text-muted-foreground">
              Used with truck type and availability to match loads
            </p>
          </Panel>
        </div>
      </div>
    </div>
  );
}
