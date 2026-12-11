'use client';

import * as React from 'react';
import { FileText, Info, MapPin, Shield } from 'lucide-react';

import { CommonTabs } from '@/components/admin/ui/CommonTabs';
import { Pip } from '@/components/admin/ui/Pip';
import {
  CELL,
  Contact,
  RecordTable,
} from '@/components/shippers/tabs/RecordTable';
import { TableLoadingState } from '@/components/admin/ui/TableLoadingState';
import { getApiErrorMessage } from '@/lib/api/getApiErrorMessage';
import { formatDateTime, formatDay, humaniseAction } from '@/lib/shippers';
import { inr } from '@/lib/shipper-terms';
import { cn } from '@/lib/utils';
import {
  useGetAllLoadsQuery,
  useGetShipperActivityQuery,
  useGetShipperConsigneesQuery,
  useGetShipperDocumentsQuery,
  useGetShipperInvoicesQuery,
  useGetShipperLoadingPointsQuery,
} from '@/store/api/loadsmartOpsApi';
import type { PipTone } from '@/types/common';
import type { ShipperAccountProfile } from '@/types/loadsmart-ops';

type TabProps = { tenantId: string };

export function LoadingPointsTab({ tenantId }: TabProps) {
  const { data, isLoading, error } = useGetShipperLoadingPointsQuery(tenantId);
  return (
    <RecordTable
      note="Added by the shipper in the app or while posting a load"
      hint={
        <>
          <Info className="size-3.5" />
          Tracking uses the geofence to mark arrival automatically.
        </>
      }
      headers={[
        'Name',
        'Address',
        'Loading contact',
        'Geofence',
        'Loads',
        'Last load',
      ]}
      rows={data}
      isLoading={isLoading}
      error={error}
      loadingLabel="Loading loading points…"
      emptyTitle="No loading points yet"
      rowKey={(row) => row.id}
      renderRow={(row) => (
        <>
          <td className={cn(CELL, 'font-semibold')}>{row.name}</td>
          <td className={CELL}>
            <div>{row.address || '—'}</div>
            {row.pinned ? (
              <div className="mt-2 flex items-center gap-1.5 text-[12.5px] text-muted-foreground">
                <MapPin className="size-3.5" />
                Pinned on Google Maps
              </div>
            ) : null}
          </td>
          <td className={CELL}>
            <Contact name={row.contactName} phone={row.contactPhone} />
          </td>
          <td className={cn(CELL, 'font-mono')}>
            {row.geofenceMeters ? `${row.geofenceMeters} m` : '—'}
          </td>
          <td className={cn(CELL, 'tabular-nums')}>{row.loads}</td>
          <td className={cn(CELL, 'whitespace-nowrap')}>
            <div className="font-medium text-primary">
              {row.lastLoadCode ?? '—'}
            </div>
            {row.lastLoadCode ? (
              <div className="text-[11.5px] text-muted-foreground">
                {formatDay(row.lastLoadAt)}
              </div>
            ) : null}
          </td>
        </>
      )}
    />
  );
}

export function ConsigneesTab({ tenantId }: TabProps) {
  const { data, isLoading, error } = useGetShipperConsigneesQuery(tenantId);
  return (
    <RecordTable
      note="Added by the shipper in the app or while posting a load"
      headers={[
        'Consignee',
        'Unloading point',
        'Contact',
        'GSTIN',
        'Loads',
        'Last load',
      ]}
      rows={data}
      isLoading={isLoading}
      error={error}
      loadingLabel="Loading consignees…"
      emptyTitle="No consignees yet"
      rowKey={(row) => row.id}
      renderRow={(row) => (
        <>
          <td className={cn(CELL, 'font-semibold')}>{row.name}</td>
          <td className={CELL}>{row.unloadingPoint ?? '—'}</td>
          <td className={CELL}>
            <Contact name={row.contactName} phone={row.contactPhone} />
          </td>
          <td className={CELL}>{row.gstin ?? '—'}</td>
          <td className={cn(CELL, 'tabular-nums')}>{row.loads}</td>
          <td className={cn(CELL, 'whitespace-nowrap')}>
            <div className="font-medium text-primary">
              {row.lastLoadCode ?? '—'}
            </div>
            {row.lastLoadCode ? (
              <div className="text-[11.5px] text-muted-foreground">
                {formatDay(row.lastLoadAt)}
              </div>
            ) : null}
          </td>
        </>
      )}
    />
  );
}

const DOC_TONE: Record<string, { label: string; tone: PipTone }> = {
  verified: { label: 'Verified', tone: 'green' },
  pending: { label: 'Pending', tone: 'amber' },
  invalid: { label: 'Rejected', tone: 'red' },
};

export function DocumentsTab({ tenantId }: TabProps) {
  const { data, isLoading, error } = useGetShipperDocumentsQuery(tenantId);
  if (isLoading) return <TableLoadingState label="Loading documents…" />;
  const toReview = data?.filter((d) => d.status === 'pending').length ?? 0;
  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      <header className="border-b border-border px-6 py-5">
        <div className="flex items-center gap-3">
          <h3 className="font-poppins text-[18px] font-bold">Documents</h3>
          {toReview ? (
            <span className="rounded-full bg-amber-50 px-3 py-1 text-[12px] font-semibold text-amber-700 ring-1 ring-inset ring-amber-200">
              {toReview} to review
            </span>
          ) : null}
        </div>
        <p className="mt-1 text-[13px] text-muted-foreground">
          {data?.length ?? 0} total documents registered &amp; verified under
          this account
        </p>
      </header>
      {error ? (
        <p className="px-6 py-8 text-[13px] text-muted-foreground">
          {getApiErrorMessage(error)}
        </p>
      ) : data?.length ? (
        <ul>
          {data.map((row) => {
            const status = DOC_TONE[row.status] ?? DOC_TONE.pending;
            const pending = row.status === 'pending';
            return (
              <li
                key={row.id}
                className={cn(
                  'flex items-start gap-4 border-b border-border px-6 py-5 last:border-b-0',
                  pending && 'border-l-4 border-l-amber-400 bg-amber-50/40'
                )}
              >
                <span
                  className={cn(
                    'flex size-11 shrink-0 items-center justify-center rounded-xl border bg-card',
                    pending
                      ? 'border-amber-200 text-amber-600'
                      : 'border-border text-muted-foreground'
                  )}
                >
                  <FileText className="size-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[15px] font-semibold">
                      {row.label}
                    </span>
                    <Pip label={status.label} tone={status.tone} dot={false} />
                  </div>
                  <p className="mt-1 text-[13px] text-muted-foreground">
                    {[
                      row.number,
                      `Uploaded ${formatDay(row.uploadedAt)}`,
                      row.verifiedAt
                        ? `Verified ${formatDay(row.verifiedAt)}`
                        : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                  {row.rejectionReason ? (
                    <p className="mt-2 w-fit rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-[13px]">
                      <b>Reason:</b> {row.rejectionReason}
                    </p>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="px-6 py-10 text-center text-[13px] text-muted-foreground">
          No documents uploaded
        </p>
      )}
    </section>
  );
}

export function LoadsTab({ tenantId }: TabProps) {
  const { data, isLoading, error } = useGetAllLoadsQuery({
    tenantId,
    limit: 100,
  });
  return (
    <RecordTable
      note="Every load posted by this shipper, newest first"
      headers={['Load', 'Route', 'Loading', 'Truck', 'Status']}
      rows={data?.items}
      isLoading={isLoading}
      error={error}
      loadingLabel="Loading loads…"
      emptyTitle="No loads yet"
      rowKey={(row) => row.loadId}
      renderRow={(row) => (
        <>
          <td className={cn(CELL, 'font-semibold')}>{row.code}</td>
          <td className={CELL}>
            {[row.route.fromCity, row.route.toCity]
              .filter(Boolean)
              .join(' → ') || '—'}
          </td>
          <td className={CELL}>{formatDateTime(row.loadingAt)}</td>
          <td className={CELL}>
            <div>{row.truck.vehicleNumber ?? '—'}</div>
            <div className="text-[11.5px] text-muted-foreground">
              {row.truck.driverName ?? ''}
            </div>
          </td>
          <td className={CELL}>
            <Pip label={row.movement.status.replace(/_/g, ' ')} tone="blue" />
          </td>
        </>
      )}
    />
  );
}

const INVOICE_TONE: Record<string, { label: string; tone: PipTone }> = {
  issued: { label: 'Not due', tone: 'muted' },
  partly_paid: { label: 'Partly paid', tone: 'amber' },
  paid: { label: 'Paid', tone: 'green' },
  short_paid: { label: 'Short paid', tone: 'orange' },
  excess: { label: 'Excess paid', tone: 'purple' },
};

const TH_NOTE =
  'inline-flex items-center gap-2 rounded-lg bg-muted/60 px-3.5 py-2 text-[13px] text-muted-foreground';

function SectionCard({
  title,
  meta,
  note,
  children,
}: {
  title: string;
  meta?: string;
  note?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      <header className="flex flex-wrap items-center justify-between gap-3 px-6 py-5">
        <div className="flex items-center gap-3">
          <h3 className="font-poppins text-[18px] font-bold">{title}</h3>
          {meta ? (
            <span className="rounded-full bg-muted px-3 py-1 text-[13px] font-semibold text-foreground">
              {meta}
            </span>
          ) : null}
        </div>
        {note ? <span className={TH_NOTE}>{note}</span> : null}
      </header>
      {children}
    </section>
  );
}

const HEAD =
  'px-6 py-4 text-[12px] font-extrabold uppercase tracking-[0.99px] text-foreground';

export function InvoicesTab({
  tenantId,
  profile,
}: TabProps & { profile?: ShipperAccountProfile }) {
  const { data, isLoading, error } = useGetShipperInvoicesQuery(tenantId);
  if (isLoading) return <TableLoadingState label="Loading invoices…" />;
  const kpis = profile?.kpis;
  return (
    <div className="flex flex-col gap-6">
      {kpis ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <div className="rounded-2xl border border-border bg-card px-6 py-5 shadow-sm">
            <div className="text-[12.5px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
              Outstanding
            </div>
            <div className="mt-3 font-poppins text-[32px] font-bold leading-none tabular-nums">
              {inr(kpis.outstanding)}
            </div>
            <div className="mt-3 text-[14px] text-muted-foreground">
              {kpis.outstandingInvoices} invoices
            </div>
          </div>
          <div className="rounded-2xl border border-border bg-card px-6 py-5 shadow-sm">
            <div className="flex items-center justify-between text-[12.5px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
              Overdue
              {kpis.overdue ? (
                <span className="size-2.5 rounded-full bg-error" />
              ) : null}
            </div>
            <div
              className={cn(
                'mt-3 font-poppins text-[32px] font-bold leading-none tabular-nums',
                kpis.overdue ? 'text-error' : ''
              )}
            >
              {inr(kpis.overdue)}
            </div>
            <div
              className={cn(
                'mt-3 text-[14px]',
                kpis.overdue ? 'text-error' : 'text-muted-foreground'
              )}
            >
              {kpis.overdueInvoices
                ? `${kpis.overdueInvoices} invoice${kpis.overdueInvoices === 1 ? '' : 's'}${kpis.overdueDays ? `, ${kpis.overdueDays} days` : ''}`
                : 'Nothing overdue'}
            </div>
          </div>
        </div>
      ) : null}

      <SectionCard
        title="Invoices"
        meta={`${data?.length ?? 0} total displayed`}
        note="Issued & managed by Receivables"
      >
        {error ? (
          <p className="border-t border-border px-6 py-8 text-[13px] text-muted-foreground">
            {getApiErrorMessage(error)}
          </p>
        ) : (
          <div className="overflow-x-auto border-t border-border">
            <table className="w-full min-w-[860px] text-left">
              <thead>
                <tr className="border-b border-border bg-head-table">
                  <th className={HEAD}>Invoice</th>
                  <th className={HEAD}>Load</th>
                  <th className={HEAD}>Issued</th>
                  <th className={HEAD}>Due date</th>
                  <th className={HEAD}>Billed</th>
                  <th className={HEAD}>Received</th>
                  <th className={HEAD}>Status</th>
                </tr>
              </thead>
              <tbody>
                {data?.length ? (
                  data.map((row) => {
                    const status = row.overdue
                      ? { label: 'Overdue', tone: 'red' as PipTone }
                      : (INVOICE_TONE[row.status] ?? INVOICE_TONE.issued);
                    return (
                      <tr
                        key={row.id}
                        className="border-b border-border last:border-b-0"
                      >
                        <td className="px-6 py-5 text-[14.5px] font-medium text-primary">
                          {row.invoiceNumber}
                        </td>
                        <td className="whitespace-nowrap px-6 py-5 text-[14.5px]">
                          {row.loadCode ?? '—'}
                        </td>
                        <td className="px-6 py-5 text-[14.5px] text-muted-foreground">
                          {formatDay(row.issuedAt)}
                        </td>
                        <td className="px-6 py-5 text-[14.5px] font-medium">
                          {formatDay(row.dueDate)}
                        </td>
                        <td className="px-6 py-5 text-[14.5px] font-semibold tabular-nums">
                          {inr(row.total)}
                        </td>
                        <td
                          className={cn(
                            'px-6 py-5 text-[14.5px] tabular-nums',
                            row.status === 'paid'
                              ? 'font-semibold text-success'
                              : 'text-muted-foreground'
                          )}
                        >
                          {inr(row.advanceReceived)}
                        </td>
                        <td className="px-6 py-5">
                          <Pip
                            label={status.label}
                            tone={status.tone}
                            dot={false}
                          />
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-6 py-10 text-center text-[13px] text-muted-foreground"
                    >
                      No invoices yet. An invoice is drafted once a load is
                      delivered.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>
    </div>
  );
}

export function TicketsTab() {
  return (
    <SectionCard
      title="Support Tickets"
      meta="0 total"
      note="Managed & owned by Customer Support · Read-only support history"
    >
      <div className="overflow-x-auto border-t border-border">
        <table className="w-full min-w-[700px] text-left">
          <thead>
            <tr className="border-b border-border bg-head-table">
              {['Ticket', 'Subject', 'Load', 'Raised by', 'Owner'].map((h) => (
                <th key={h} className={HEAD}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              <td
                colSpan={5}
                className="px-6 py-10 text-center text-[13px] text-muted-foreground"
              >
                Support tickets are not part of this release yet.
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div className="border-t border-border px-6 py-4 text-[14px] text-muted-foreground">
        Showing 0 of 0 customer support tickets
      </div>
    </SectionCard>
  );
}

const DOT: Record<string, string> = {
  blue: 'bg-blue-600',
  green: 'bg-emerald-600',
  amber: 'bg-amber-500',
  red: 'bg-red-600',
  grey: 'bg-slate-400',
};

const ACTIVITY_TABS = [
  { id: 'all', label: 'All' },
  { id: 'onboarding', label: 'Onboarding & approval' },
  { id: 'terms', label: 'Terms changes' },
  { id: 'documents', label: 'Documents' },
  { id: 'money', label: 'Money' },
] as const;
type ActivityTabId = (typeof ACTIVITY_TABS)[number]['id'];

export function ActivityTab({ tenantId }: TabProps) {
  const { data, isLoading, error } = useGetShipperActivityQuery(tenantId);
  const [filter, setFilter] = React.useState<ActivityTabId>('all');
  if (isLoading) return <TableLoadingState label="Loading activity…" />;
  const rows = data ?? [];
  const shown =
    filter === 'all' ? rows : rows.filter((row) => row.category === filter);
  const countOf = (id: ActivityTabId) =>
    id === 'all' ? rows.length : rows.filter((r) => r.category === id).length;

  return (
    <div className="flex flex-col gap-6">
      <CommonTabs
        items={ACTIVITY_TABS.map((t) => ({
          id: t.id,
          label: t.label,
          count: countOf(t.id),
        }))}
        activeId={filter}
        onSelect={setFilter}
        className="w-fit max-w-full overflow-x-auto"
      />
      <section className="rounded-2xl border border-border bg-card px-8 py-7 shadow-sm">
        <header className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-6">
          <div>
            <h3 className="font-poppins text-[20px] font-bold">
              Activity Stream
            </h3>
            <p className="mt-1 text-[14px] text-muted-foreground">
              Chronological system of record for account changes, status
              transitions, and operations logs.
            </p>
          </div>
          <span className={TH_NOTE}>
            <Shield className="size-4" />
            Append-only audit trail
          </span>
        </header>
        {error ? (
          <p className="py-8 text-[13px] text-muted-foreground">
            {getApiErrorMessage(error)}
          </p>
        ) : shown.length ? (
          <ol className="relative mt-7 flex flex-col gap-8 before:absolute before:bottom-2 before:left-[7px] before:top-2 before:w-px before:bg-border">
            {shown.map((row) => (
              <li key={row.id} className="relative flex gap-5">
                <span
                  className={cn(
                    'z-10 mt-1.5 size-4 shrink-0 rounded-full ring-4 ring-card',
                    DOT[row.tone] ?? DOT.grey
                  )}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <h4 className="text-[17px] font-semibold leading-snug">
                      {row.title}
                    </h4>
                    <span className="whitespace-nowrap text-[13.5px] text-muted-foreground">
                      {formatDateTime(row.at)}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[14px] text-muted-foreground">
                    <span className="font-medium text-foreground">
                      {row.by ?? 'System'}
                    </span>
                    {row.resource
                      ? ` · Channel: ${humaniseAction(row.resource)}`
                      : ''}
                  </p>
                  {row.detail ? (
                    <p className="mt-1.5 text-[14px] text-foreground/80">
                      {row.detail}
                    </p>
                  ) : null}
                </div>
              </li>
            ))}
          </ol>
        ) : (
          <p className="py-10 text-center text-[13px] text-muted-foreground">
            No activity yet
          </p>
        )}
      </section>
    </div>
  );
}
