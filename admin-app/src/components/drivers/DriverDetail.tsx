'use client';

import * as React from 'react';
import Link from 'next/link';
import { Phone, SquarePen } from 'lucide-react';

import { BrokerDriverDrawer } from '@/components/drivers/BrokerDriverDrawer';
import { PartnerDetailSkeleton } from '@/components/partners/PartnerDetailSkeleton';
import {
  ACTION_BTN,
  BackLink,
  DetailHeader,
  KeyRow,
  KpiTiles,
  Panel,
  TH,
  Tag,
} from '@/components/partners/PartnerParts';
import { LicencePhoto } from '@/components/placement/detail/LicencePhoto';
import { getApiErrorMessage } from '@/lib/api/getApiErrorMessage';
import {
  DRIVER_STATUS,
  LICENCE_STATE,
  dateOfBirthLabel,
  licenceClassLabel,
  licenceValidity,
  loadStatusLabel,
  routeLabel,
} from '@/lib/broker-drivers';
import { formatPhone } from '@/lib/brokers';
import { formatDateTime } from '@/lib/loadsmart-ops/format';
import { useGetBrokerDriverQuery } from '@/store/api/loadsmartOpsApi';
import type { BrokerDriverDetail } from '@/types/loadsmart-ops';

const EMPTY = 'text-[14.5px] text-muted-foreground';
const TD = 'px-6 py-4 text-[14px]';

const loadHref = (loadId: string) => `/tracking/${loadId}`;

const CHECK_TAG: Record<
  BrokerDriverDetail['checks'][number]['status'],
  { label: string; tone: 'green' | 'red' | 'amber' }
> = {
  passed: { label: 'Passed', tone: 'green' },
  failed: { label: 'Failed', tone: 'red' },
  unavailable: { label: 'Sarathi unavailable', tone: 'amber' },
};

const LICENCE_SHORT: Record<BrokerDriverDetail['licence']['state'], string> = {
  verified: 'Verified',
  manual: 'Manual',
  expired: 'Expired',
  failed: 'Failed',
  unavailable: 'Unchecked',
  not_checked: '—',
};

function kpis(d: BrokerDriverDetail) {
  return [
    {
      label: 'Loads driven',
      value: String(d.totalLoads),
      note: `${d.loadsLast30Days} in the last 30 days`,
    },
    {
      label: 'Trucks driven',
      value: String(d.trucks.length),
      note: d.lastVehicleNumber
        ? `Last: ${d.lastVehicleNumber}`
        : 'No truck yet',
    },
    {
      label: 'Last load',
      value: d.lastLoad?.code ?? '—',
      note: d.lastLoad?.at
        ? formatDateTime(d.lastLoad.at, 'd MMM yyyy')
        : 'Not on a load yet',
    },
    {
      label: 'Licence',
      value: LICENCE_SHORT[d.licence.state],
      note: licenceValidity(d)?.label ?? LICENCE_STATE[d.licence.state].label,
    },
  ];
}

export function DriverDetail({ id }: { id: string }) {
  const { data: driver, isLoading, error } = useGetBrokerDriverQuery(id);
  const [editOpen, setEditOpen] = React.useState(false);

  if (isLoading)
    return (
      <PartnerDetailSkeleton backHref="/drivers" backLabel="Back to Drivers" />
    );

  if (!driver) {
    return (
      <div className="flex flex-col gap-6">
        <BackLink href="/drivers" label="Back to Drivers" />
        <div className="rounded-2xl border border-border bg-card px-6 py-10 text-center text-[14.5px] text-muted-foreground">
          {error
            ? `Could not load this driver. ${getApiErrorMessage(error)}`
            : 'Driver not found.'}
        </div>
      </div>
    );
  }

  const licence = LICENCE_STATE[driver.licence.state];
  const validity = licenceValidity(driver);
  const licenceClass = licenceClassLabel(driver);

  return (
    <div className="flex flex-col gap-6">
      <BackLink href="/drivers" label="Back to Drivers" />

      <DetailHeader
        name={driver.fullName}
        tag={
          <Tag
            label={DRIVER_STATUS[driver.status].label}
            tone={DRIVER_STATUS[driver.status].tone}
          />
        }
        extraTag={<Tag label={licence.label} tone={licence.tone} />}
        meta={[
          `Driver for ${driver.broker.name}`,
          `Licence ${driver.licenceNumber}`,
          `Added ${formatDateTime(driver.createdAt, 'd MMM yyyy')}`,
        ].join(' · ')}
        actions={
          <>
            <a href={`tel:${driver.mobile}`} className={ACTION_BTN}>
              <Phone className="size-4" />
              Call driver
            </a>
            <button
              type="button"
              onClick={() => setEditOpen(true)}
              className={ACTION_BTN}
            >
              <SquarePen className="size-4" />
              Edit driver
            </button>
          </>
        }
      />

      <KpiTiles items={kpis(driver)} />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Panel title="Profile">
          <KeyRow label="Broker">
            <Link
              href={`/brokers/${driver.broker.id}`}
              className="text-primary hover:underline"
            >
              {driver.broker.name}
            </Link>
          </KeyRow>
          <KeyRow
            label="Mobile"
            sub={
              <span className="text-muted-foreground">
                {driver.isOnWhatsapp ? 'On WhatsApp' : 'Not on WhatsApp'}
              </span>
            }
          >
            {formatPhone(driver.mobile)}
          </KeyRow>
          <KeyRow label="Date of birth">
            {dateOfBirthLabel(driver.dateOfBirth)}
          </KeyRow>
          <KeyRow label="Note">
            {driver.note ? (
              <span className="whitespace-pre-line font-normal">
                {driver.note}
              </span>
            ) : (
              <span className="font-normal text-muted-foreground">—</span>
            )}
          </KeyRow>
          <KeyRow label="Last updated">
            {formatDateTime(driver.updatedAt, "d MMM yyyy '·' h:mm a")}
          </KeyRow>
        </Panel>

        <Panel
          title="Driving licence"
          note="From the latest check of this licence on any load"
        >
          <KeyRow label="Licence number">
            <span className="font-mono">{driver.licenceNumber}</span>
          </KeyRow>
          <KeyRow label="Check">
            <Tag label={licence.label} tone={licence.tone} pill />
          </KeyRow>
          <KeyRow label="Holder (Sarathi)">
            {driver.licence.holderName ?? '—'}
          </KeyRow>
          <KeyRow label="Class">{licenceClass ?? '—'}</KeyRow>
          <KeyRow label="Valid until">
            {validity ? (
              <span
                className={
                  validity.tone === 'red'
                    ? 'text-red-600'
                    : validity.tone === 'amber'
                      ? 'text-amber-600'
                      : undefined
                }
              >
                {validity.label}
              </span>
            ) : (
              '—'
            )}
          </KeyRow>
          <KeyRow label="Last checked">
            {driver.licence.checkedAt
              ? formatDateTime(
                  driver.licence.checkedAt,
                  "d MMM yyyy '·' h:mm a"
                )
              : 'Not checked yet'}
          </KeyRow>
          {driver.licence.failures.length ? (
            <KeyRow label="Why it failed">
              <ul className="list-disc pl-4 font-normal text-red-600">
                {driver.licence.failures.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            </KeyRow>
          ) : null}
        </Panel>
      </div>

      <Panel
        title="Licence photos"
        note="As uploaded by Placement or the Admin team"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <LicencePhoto
            fileKey={driver.photos.front?.key ?? null}
            url={driver.photos.front?.url}
            label="Front"
            className="h-48"
          />
          <LicencePhoto
            fileKey={driver.photos.back?.key ?? null}
            url={driver.photos.back?.url}
            label="Back"
            className="h-48"
          />
        </div>
      </Panel>

      <Panel
        title="Loads"
        note={`Loads ${driver.broker.name} placed with this driver, latest first`}
        flush
      >
        {driver.loads.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left">
              <thead>
                <tr className="border-y border-border bg-head-table">
                  <th className={TH}>Load</th>
                  <th className={TH}>Route</th>
                  <th className={TH}>Truck</th>
                  <th className={TH}>Driver named</th>
                  <th className={TH}>Memo</th>
                  <th className={TH}>Load status</th>
                </tr>
              </thead>
              <tbody>
                {driver.loads.map((l) => (
                  <tr
                    key={l.id}
                    className="border-b border-border last:border-b-0"
                  >
                    <td className={TD}>
                      <Link
                        href={loadHref(l.id)}
                        className="font-semibold text-primary hover:underline"
                      >
                        {l.code}
                      </Link>
                    </td>
                    <td className={TD}>{routeLabel(l)}</td>
                    <td className={`${TD} font-mono`}>
                      {l.vehicleNumber ?? '—'}
                    </td>
                    <td className={TD}>
                      {formatDateTime(l.namedAt, 'd MMM yyyy')}
                    </td>
                    <td className={TD}>
                      {l.memoAcceptedAt ? (
                        <Tag label="Accepted" tone="green" pill />
                      ) : (
                        <Tag label="Not accepted" tone="muted" pill />
                      )}
                    </td>
                    <td className={TD}>{loadStatusLabel(l.status)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className={`${EMPTY} px-6 pb-6`}>
            Not on a load for this broker yet.
          </p>
        )}
      </Panel>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Panel title="Trucks driven" flush>
          {driver.trucks.length ? (
            <table className="w-full text-left">
              <thead>
                <tr className="border-y border-border bg-head-table">
                  <th className={TH}>Truck</th>
                  <th className={TH}>Loads</th>
                  <th className={TH}>Last used</th>
                </tr>
              </thead>
              <tbody>
                {driver.trucks.map((t) => (
                  <tr
                    key={t.vehicleNumber}
                    className="border-b border-border last:border-b-0"
                  >
                    <td className={`${TD} font-mono`}>{t.vehicleNumber}</td>
                    <td className={`${TD} tabular-nums`}>{t.loads}</td>
                    <td className={TD}>
                      {formatDateTime(t.lastUsedAt, 'd MMM yyyy')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className={`${EMPTY} px-6 pb-6`}>No trucks yet.</p>
          )}
        </Panel>

        <Panel
          title="Licence checks"
          note="Sarathi and manual checks, latest first"
        >
          {driver.checks.length ? (
            <ol className="flex flex-col">
              {driver.checks.map((c) => (
                <li
                  key={c.id}
                  className="flex flex-col gap-1 border-t border-border py-3 first:border-t-0"
                >
                  <div className="flex flex-wrap items-center gap-2 text-[14px]">
                    <Tag
                      label={CHECK_TAG[c.status].label}
                      tone={CHECK_TAG[c.status].tone}
                      pill
                    />
                    <span className="text-muted-foreground">
                      {c.source === 'manual' ? 'Manual' : 'Sarathi'} ·{' '}
                      {formatDateTime(c.checkedAt, "d MMM yyyy '·' h:mm a")}
                    </span>
                    {c.loadCode ? (
                      <Link
                        href={loadHref(c.loadId)}
                        className="text-primary hover:underline"
                      >
                        {c.loadCode}
                      </Link>
                    ) : null}
                  </div>
                  {[...c.failures, ...c.notes].map((line) => (
                    <div
                      key={line}
                      className={
                        c.failures.includes(line)
                          ? 'text-[13px] text-red-600'
                          : 'text-[13px] text-muted-foreground'
                      }
                    >
                      {line}
                    </div>
                  ))}
                </li>
              ))}
            </ol>
          ) : (
            <p className={EMPTY}>This licence hasn’t been checked yet.</p>
          )}
        </Panel>
      </div>

      <BrokerDriverDrawer
        open={editOpen}
        onClose={() => setEditOpen(false)}
        driver={driver}
      />
    </div>
  );
}
