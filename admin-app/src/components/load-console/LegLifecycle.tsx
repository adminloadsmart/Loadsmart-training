'use client';

import * as React from 'react';
import { ArrowLeft, Check } from 'lucide-react';

import { Button } from '@/components/admin/ui/Button';
import {
  DocLine,
  LegPipBadge,
  Pip,
  TrailBar,
  formatCurrency,
} from '@/components/load-console/LoadConsoleUi';
import {
  EXECUTION_STEPS,
  findLeg,
  getNextStage,
  calculatePayout,
  getLegProvider,
  isLegReady,
  getLegTrail,
  findLoadForLeg,
} from '@/data/load-console-data';
import { cn } from '@/lib/utils';
import { LEG_CTA } from '@/data/load-console-ui';
import type { Leg } from '@/types/load-console';
import type {
  LegLifecycleProps,
  StepBodyProps,
} from '@/types/components/load-console';

export function LegLifecycle({
  legId,
  loads,
  onBack,
  onOpenSourcing,
  onLegDoc,
  onLegPing,
  onLegAdvance,
  onLegRunAll,
}: LegLifecycleProps) {
  const [utrNumber, setUtr] = React.useState('');
  const leg = findLeg(loads, legId);

  if (!leg) {
    return (
      <div className="rounded-xl border border-border bg-card p-10 text-center">
        <b className="text-sm text-foreground">Leg Not Found</b>
      </div>
    );
  }

  const load = findLoadForLeg(loads, leg);
  if (!load) return null;

  const nextStage = getNextStage(leg);
  const P = calculatePayout(leg);
  const provider = getLegProvider(leg);
  const trail = getLegTrail(leg);

  // Build the progress bar steps
  const barSteps = [
    { label: 'Requisition', subtitle: load.po || load.id },
    {
      label: leg.source === 'market' ? 'Confirmed' : 'Booked',
      subtitle:
        leg.truckNo || (leg.source === 'market' ? 'sourcing' : 'pending'),
    },
    ...EXECUTION_STEPS.map((e) => ({ label: e.shortLabel, subtitle: e.label })),
  ];
  const barCurrent = isLegReady(leg)
    ? Math.min(2 + leg.stageIndex + 1, barSteps.length - 1)
    : 1;

  // Gate: is the action button blocked?
  const gated =
    nextStage?.stepKey === 'loading'
      ? !(leg.docs.inv && leg.docs.eway && leg.docs.elr)
      : nextStage?.stepKey === 'pod'
        ? !leg.docs.pod
        : false;

  return (
    <div className="flex flex-col gap-4">
      {/* Progress bar */}
      <div className="overflow-x-auto rounded-xl border border-border bg-card px-4 py-4 shadow-sm">
        <TrailBar steps={barSteps} current={barCurrent} />
      </div>

      {/* 2-col grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Left column */}
        <div className="flex flex-col gap-4">
          {/* Provider card */}
          <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-poppins text-[15px] font-bold">{provider}</h3>
              <LegPipBadge leg={leg} />
            </div>
            <div className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-[13px]">
              <span className="font-semibold text-muted-foreground">Truck</span>
              <span>{leg.truckNo || leg.carrier?.truckNo || 'pending'}</span>
              <span className="font-semibold text-muted-foreground">
                Driver
              </span>
              <span>
                {leg.driver || leg.carrier?.driver || (
                  <span className="text-muted-foreground">not assigned</span>
                )}
                {leg.driverPhone || leg.carrier?.driverPhone
                  ? ' · ' + (leg.driverPhone || leg.carrier?.driverPhone)
                  : ''}
              </span>
              <span className="font-semibold text-muted-foreground">Cargo</span>
              <span>
                {load.cargo.commodity} · {leg.tons} MT of {load.cargo.tonnage}{' '}
                MT
              </span>
              <span className="font-semibold text-muted-foreground">Route</span>
              <span>
                {load.from.city} → {load.to.city} · {load.km} kms
              </span>
              <span className="font-semibold text-muted-foreground">
                Customer
              </span>
              <span>
                {load.customer || load.shipper.name}
                {load.po ? ' · PO ' + load.po : ''}
              </span>
              <span className="font-semibold text-muted-foreground">
                Freight
              </span>
              <span className="font-semibold">
                {P.total
                  ? formatCurrency(P.total) + ' · ' + P.advancePct + '% advance'
                  : '—'}
              </span>
            </div>
          </div>

          {/* Audit trail */}
          {trail.length > 0 && (
            <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="font-poppins text-[15px] font-bold">
                  Live Audit Trail
                </h3>
                <Pip text="every step · every actor" tone="teal" />
              </div>
              <div className="flex flex-col">
                {trail.map((e, i) => {
                  const isPing = e.text.startsWith('📍');
                  const isLast = i === trail.length - 1;

                  return (
                    <div key={e.sequence} className="flex gap-3.5">
                      {/* Timeline Icon + Vertical Connector Line */}
                      <div className="flex flex-col items-center">
                        {isPing ? (
                          /* Blue ring with centered dot for location ping entries */
                          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-[2.5px] border-primary bg-primary/10">
                            <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                          </span>
                        ) : (
                          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-button-bg text-primary-foreground">
                            <Check className="h-3 w-3 stroke-[2.5]" />
                          </span>
                        )}

                        {/* Connecting Vertical Line */}
                        {!isLast && (
                          <span className="my-0.5 w-[1.5px] flex-1 bg-primary/40" />
                        )}
                      </div>

                      {/* Event Content */}
                      <div className="pb-5">
                        <div className="text-[13px] font-bold leading-tight text-foreground">
                          {e.text}
                        </div>
                        <div className="mt-1 text-[11.5px] font-medium text-muted-foreground">
                          {e.timestamp} · {e.by}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Right column — next step or closed */}
        <div className="flex flex-col gap-4">
          {!isLegReady(leg) ? (
            <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
              <h3 className="mb-3 font-poppins text-[15px] font-bold">
                Not on the Road Yet
              </h3>
              <div className="flex items-center gap-2 text-[13px]">
                <span className="h-2 w-2 shrink-0 rounded-full bg-brand-orange" />
                Quote is with the Shipper for Approval.
              </div>
            </div>
          ) : nextStage ? (
            <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
              <div className="mb-1 flex items-center justify-between">
                <h3 className="font-poppins text-[15px] font-bold">
                  Next: {nextStage.label}
                </h3>
                <Pip
                  text={`step ${leg.stageIndex + 2} of ${EXECUTION_STEPS.length}`}
                  tone="blue"
                />
              </div>
              <p className="mb-4 text-[12.5px] text-muted-foreground">
                {nextStage.subtitle}
              </p>

              {/* Step body */}
              <StepBody
                leg={leg}
                load={load}
                nxKey={nextStage.stepKey}
                P={P}
                utrNumber={utrNumber}
                setUtr={setUtr}
                onLegDoc={onLegDoc}
                onLegPing={onLegPing}
              />

              <Button
                type="button"
                disabled={gated}
                onClick={() => onLegAdvance(legId, utrNumber)}
                className="mt-4 w-full"
              >
                {LEG_CTA[nextStage.stepKey] ?? nextStage.label}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => onLegRunAll(legId)}
                className="mt-2 w-full"
              >
                Run to Close
              </Button>
            </div>
          ) : (
            <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
              <h3 className="mb-3 font-poppins text-[15px] font-bold">
                Closed
              </h3>
              <div className="flex items-center gap-2 text-[13px]">
                <span className="h-2 w-2 shrink-0 rounded-full bg-primary" />
                Delivered, proven and settled — {formatCurrency(P.total)} paid
                to {provider}.
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Pagebar */}
      <div className="sticky bottom-0 z-10 flex items-center gap-3 rounded-xl  bg-card px-4 py-3 shadow-md">
        <Button type="button" variant="outline" size="sm" onClick={onBack}>
          <ArrowLeft className="h-4 w-4" />
          Back
        </Button>
        <span className="flex-1" />
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onOpenSourcing(legId)}
        >
          Open Sourcing
        </Button>
      </div>
    </div>
  );
}

// ── Step body (per-step content) ─────────────────────────────────────────

function StepBody({
  leg,
  load,
  nxKey,
  P,
  utrNumber,
  setUtr,
  onLegDoc,
  onLegPing,
}: StepBodyProps) {
  switch (nxKey) {
    case 'placed':
      return (
        <div className="rounded-lg bg-muted/40 p-3 text-[12.5px]">
          <div className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5">
            <span className="font-semibold text-muted-foreground">Pick Up</span>
            <span>
              {load.from.area ? load.from.area + ', ' : ''}
              {load.from.city}
            </span>
            <span className="font-semibold text-muted-foreground">
              Scheduled
            </span>
            <span>{load.pickAt}</span>
            <span className="font-semibold text-muted-foreground">Driver</span>
            <span>
              {leg.driver || leg.carrier?.driver || 'not assigned'}
              {leg.driverPhone ? ' · ' + leg.driverPhone : ''}
            </span>
          </div>
          <p className="mt-2 text-muted-foreground">
            Confirm Once the Truck Reports at the Pick-Up Point.
          </p>
        </div>
      );

    case 'loading':
      return (
        <div>
          <p className="mb-3 text-[12px] text-muted-foreground">
            All Three Documents Are Needed Before Loading is Confirmed.
          </p>
          {(
            [
              ['inv', 'Tax Invoice'],
              ['eway', 'E-Way Bill'],
              ['elr', 'E-LR / Consignment Note'],
            ] as [keyof Leg['docs'], string][]
          ).map(([k, label]) => (
            <DocLine
              key={k}
              label={label}
              attached={!!leg.docs[k]}
              onAttach={() => onLegDoc(leg.id, k)}
            />
          ))}
        </div>
      );

    case 'transit':
      return (
        <div className="rounded-lg bg-muted/40 p-3 text-[12.5px]">
          <div className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5">
            <span className="font-semibold text-muted-foreground">Route</span>
            <span>
              {load.from.city} → {load.to.city} · {load.km} kms
            </span>
            <span className="font-semibold text-muted-foreground">
              Tracking On
            </span>
            <span>
              {leg.driverPhone || leg.carrier?.driverPhone ? (
                (leg.driverPhone || leg.carrier?.driverPhone) +
                ' · ' +
                (leg.driver || leg.carrier?.driver || 'driver')
              ) : (
                <span className="text-muted-foreground">no driver number</span>
              )}
            </span>
            <span className="font-semibold text-muted-foreground">
              Advance Due
            </span>
            <span className="font-semibold">
              {formatCurrency(P.advance)} ({P.advancePct}%)
            </span>
          </div>
          <p className="mt-2 text-muted-foreground">
            Starting Transit Releases the Advance and Begins Pinging the
            Driver&apos;s Number.
          </p>
        </div>
      );

    case 'reached':
      return (
        <div>
          {leg.pings.length ? (
            leg.pings.map((p, idx) => (
              <div
                key={idx}
                className="flex items-start gap-2 py-1.5 text-[12.5px]"
              >
                <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-primary" />
                <div>
                  <div className="font-medium">{p.location}</div>
                  <div className="text-muted-foreground">{p.timestamp}</div>
                </div>
              </div>
            ))
          ) : (
            <p className="mb-2 text-[12px] text-muted-foreground">
              No Position Updates Yet.
            </p>
          )}
          <Button
            type="button"
            variant="outline"
            onClick={() => onLegPing(leg.id)}
            className="mt-2 w-full"
          >
            + Add a position update
          </Button>
        </div>
      );

    case 'pod':
      return (
        <div>
          <div
            className={cn(
              'cursor-pointer rounded-lg border-2 border-dashed p-4 text-center transition-colors hover:bg-muted',
              leg.docs.pod ? 'border-primary bg-primary/10' : 'border-border'
            )}
            onClick={() => onLegDoc(leg.id, 'pod')}
          >
            <b className="block text-[13px] font-semibold">
              {leg.docs.pod ? '✓ e-POD Attached' : 'Upload the Signed e-POD'}
            </b>
            <p className="text-[12px] text-muted-foreground">
              {leg.docs.pod
                ? 'Delivery Proven — The Balance Can Be Released.'
                : 'Photo of the Signed POD, or Fill it Digitally.'}
            </p>
          </div>
          <div className="mt-3 flex justify-between text-[13px]">
            <span className="font-semibold text-muted-foreground">
              Balance Due
            </span>
            <span className="font-semibold">{formatCurrency(P.balance)}</span>
          </div>
        </div>
      );

    case 'settled':
      return (
        <div>
          <div className="rounded-lg bg-muted/40 p-3 text-[12.5px]">
            <div className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5">
              <span className="font-semibold text-muted-foreground">Total</span>
              <span className="font-semibold">{formatCurrency(P.total)}</span>
              <span className="font-semibold text-muted-foreground">
                Advance Released
              </span>
              <span className="font-semibold text-primary">
                {formatCurrency(P.advance)}
              </span>
              <span className="font-semibold text-muted-foreground">
                Balance Now
              </span>
              <span className="font-semibold">{formatCurrency(P.balance)}</span>
            </div>
          </div>
          <div className="mt-3">
            <label className="mb-1 block text-[12px] font-semibold text-muted-foreground">
              UTR / Payment Reference
            </label>
            <input
              type="text"
              value={utrNumber}
              onChange={(e) => setUtr(e.target.value)}
              placeholder="e.g. HDFC0092817364"
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[13px] outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
        </div>
      );

    default:
      return null;
  }
}
