'use client';

import * as React from 'react';
import Link from 'next/link';
import { ArrowLeft, ChevronsLeft, Mail, Phone } from 'lucide-react';

import { Pip } from '@/components/admin/ui/Pip';
import { CommonLoader } from '@/components/admin/ui/CommonLoader';
import { OverviewTab } from '@/components/shippers/tabs/OverviewTab';
import {
  ActivityTab,
  ConsigneesTab,
  DocumentsTab,
  InvoicesTab,
  LoadingPointsTab,
  LoadsTab,
  TicketsTab,
} from '@/components/shippers/tabs/RecordTabs';
import { getApiErrorMessage } from '@/lib/api/getApiErrorMessage';
import { formatDay, shipperInitials, shipperStatus } from '@/lib/shippers';
import { cn } from '@/lib/utils';
import { useGetShipperAccountQuery } from '@/store/api/loadsmartOpsApi';
import type { ShipperAccountProfile } from '@/types/loadsmart-ops';

type SectionId =
  | 'overview'
  | 'loadingPoints'
  | 'consignees'
  | 'documents'
  | 'loads'
  | 'invoices'
  | 'tickets'
  | 'activity';

const SECTIONS: {
  id: SectionId;
  label: string;
  count: (profile: ShipperAccountProfile) => number;
}[] = [
  { id: 'overview', label: 'Overview', count: (p) => p.counts.loads },
  {
    id: 'loadingPoints',
    label: 'Loading Points',
    count: (p) => p.counts.loadingPoints,
  },
  { id: 'consignees', label: 'Consignees', count: (p) => p.counts.consignees },
  { id: 'documents', label: 'Documents', count: (p) => p.counts.documents },
  { id: 'loads', label: 'Loads', count: (p) => p.counts.loads },
  {
    id: 'invoices',
    label: 'Invoices & Payments',
    count: (p) => p.counts.invoices,
  },
  { id: 'tickets', label: 'Tickets', count: (p) => p.counts.tickets },
  { id: 'activity', label: 'Activity', count: (p) => p.counts.activity },
];

export function ShipperDetail({ tenantId }: { tenantId: string }) {
  const [section, setSection] = React.useState<SectionId>('overview');
  const [collapsed, setCollapsed] = React.useState(false);
  const {
    data: profile,
    isLoading,
    error,
  } = useGetShipperAccountQuery(tenantId);

  if (isLoading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <CommonLoader className="size-8" label="Loading shipper…" />
      </div>
    );
  }
  if (error || !profile) {
    return (
      <div className="flex flex-col items-start gap-3">
        <BackLink />
        <p className="text-[13px] text-muted-foreground">
          {error ? getApiErrorMessage(error) : 'Shipper not found.'}
        </p>
      </div>
    );
  }

  const status = shipperStatus(profile.status);
  const { contact } = profile.company;

  const actionClass =
    'inline-flex items-center gap-2 whitespace-nowrap rounded-xl border border-border bg-card px-4 py-2.5 text-[13px] font-medium hover:bg-muted/50';

  return (
    <div className="-mx-4 -my-4 flex min-h-full sm:-mx-6 sm:-my-6">
      <aside
        className={cn(
          'hidden shrink-0 border-r border-border bg-card transition-[width] lg:block',
          collapsed ? 'w-[72px]' : 'w-[260px]'
        )}
      >
        <div className="flex h-[72px] items-center justify-between border-b border-border px-5">
          {collapsed ? null : (
            <span className="font-poppins text-[17px] font-bold">Profile</span>
          )}
          <button
            type="button"
            aria-label={
              collapsed ? 'Expand profile menu' : 'Collapse profile menu'
            }
            onClick={() => setCollapsed((v) => !v)}
            className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted"
          >
            <ChevronsLeft className={cn('size-5', collapsed && 'rotate-180')} />
          </button>
        </div>
        <nav className="flex flex-col gap-1 p-3">
          {SECTIONS.map((item) => {
            const active = item.id === section;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                aria-current={active ? 'page' : undefined}
                title={item.label}
                className={cn(
                  'flex w-full items-center justify-between rounded-xl px-4 py-3 text-left text-[14px] transition-colors',
                  active
                    ? 'border-l-[3px] border-primary bg-blue-50 font-semibold text-primary'
                    : 'border-l-[3px] border-transparent text-foreground hover:bg-muted/50'
                )}
              >
                {collapsed ? item.label.slice(0, 1) : item.label}
                {collapsed ? null : (
                  <span
                    className={cn(
                      'tabular-nums text-[13px]',
                      active
                        ? 'rounded-full bg-blue-100 px-2 py-0.5 font-semibold'
                        : 'text-muted-foreground'
                    )}
                  >
                    {item.count(profile)}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col gap-6 px-4 py-4 sm:px-6 sm:py-6">
        <BackLink />

        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="flex size-14 shrink-0 items-center justify-center rounded-full bg-primary text-[16px] font-bold text-primary-foreground">
              {shipperInitials(profile.name)}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="font-poppins text-[26px] font-bold leading-tight">
                  {profile.name}
                </h2>
                <Pip label={status.label} tone={status.tone} dot={false} />
              </div>
              <div className="mt-1.5 text-[14px] text-muted-foreground">
                {[
                  [profile.city, profile.state].filter(Boolean).join(', '),
                  profile.salesName ? `Sales ${profile.salesName}` : null,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </div>
              {profile.approvedAt ? (
                <div className="mt-1 text-[13px] text-muted-foreground/80">
                  Approved {formatDay(profile.approvedAt)}
                </div>
              ) : null}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {contact.phone ? (
              <a
                href={`tel:${contact.phone.replace(/\s/g, '')}`}
                className={actionClass}
              >
                <Phone className="size-4" />
                Call {contact.name ?? 'contact'}
              </a>
            ) : null}
            {contact.email ? (
              <a href={`mailto:${contact.email}`} className={actionClass}>
                <Mail className="size-4" />
                Email
              </a>
            ) : null}
          </div>
        </div>

        <hr className="border-border" />

        <div className="min-w-0">
          {section === 'overview' ? <OverviewTab profile={profile} /> : null}
          {section === 'loadingPoints' ? (
            <LoadingPointsTab tenantId={tenantId} />
          ) : null}
          {section === 'consignees' ? (
            <ConsigneesTab tenantId={tenantId} />
          ) : null}
          {section === 'documents' ? (
            <DocumentsTab tenantId={tenantId} />
          ) : null}
          {section === 'loads' ? <LoadsTab tenantId={tenantId} /> : null}
          {section === 'invoices' ? (
            <InvoicesTab tenantId={tenantId} profile={profile} />
          ) : null}
          {section === 'tickets' ? <TicketsTab /> : null}
          {section === 'activity' ? <ActivityTab tenantId={tenantId} /> : null}
        </div>
      </div>
    </div>
  );
}

function BackLink() {
  return (
    <Link
      href="/shippers"
      className="inline-flex items-center gap-2 text-[13px] font-medium text-foreground hover:text-primary"
    >
      <ArrowLeft className="size-4" />
      Back to Shippers
    </Link>
  );
}
