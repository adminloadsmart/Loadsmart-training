'use client';

import * as React from 'react';
import { Star } from 'lucide-react';

import {
  EXECUTION_STAGE_KEYS,
  EXECUTION_STAGE_LABELS,
  PIP_BORDERS,
  PIP_COLORS,
  PIP_DOTS,
} from '@/data/load-console-ui';
import { isLegReady } from '@/data/load-console-data';
import { cn } from '@/lib/utils';
import type { PipTone } from '@/types/load-console';
import type {
  DocLineProps,
  LegPipBadgeProps,
  LoadConsolePipProps,
  RateStarsProps,
  RouteCellProps,
  TrailBarProps,
} from '@/types/components/load-console';

// ── Pip badge ─────────────────────────────────────────────────────────────

export function Pip({ text, tone, nodot = false }: LoadConsolePipProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 border whitespace-nowrap rounded-full px-3 py-2 text-[11.5px] font-semibold leading-none',
        PIP_COLORS[tone],
        PIP_BORDERS[tone]
      )}
    >
      {!nodot && (
        <span className={cn('h-1.5 w-1.5 rounded-full', PIP_DOTS[tone])} />
      )}
      {text}
    </span>
  );
}

// ── Route cell ────────────────────────────────────────────────────────────

export function RouteCell({ from, to, km }: RouteCellProps) {
  return (
    <div className="flex flex-col gap-1 text-[13px]">
      <div className="flex items-center gap-1.5">
        <span className="h-2 w-2 shrink-0 rounded-full bg-success" />
        <span>
          <b className="font-semibold text-green-700">{from.city}</b>
          <span className="text-muted-foreground">, {from.state}</span>
        </span>
      </div>
      <div className="flex items-center gap-1.5">
        <span className="h-2 w-2 shrink-0 rounded-full bg-red-500" />
        <span>
          <b className="font-semibold text-red-600">{to.city}</b>
          <span className="text-muted-foreground">, {to.state}</span>
        </span>
      </div>
      <div className="pl-3.5 text-[11.5px] text-muted-foreground">
        {km} kms · {from.area}
      </div>
    </div>
  );
}

// ── Rate stars ────────────────────────────────────────────────────────────

export function RateStars({ rating }: RateStarsProps) {
  const full = Math.round(rating);
  return (
    <span className="inline-flex items-center gap-0.5 text-amber-500">
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          className="h-3 w-3"
          fill={i < full ? 'currentColor' : 'none'}
        />
      ))}
      <span className="ml-1 text-[11px] text-muted-foreground">{rating}</span>
    </span>
  );
}

// ── Trail bar ─────────────────────────────────────────────────────────────

export function TrailBar({ steps, current }: TrailBarProps) {
  return (
    <div className=" flex items-center  overflow-x-auto pb-1 gap-0" id="legbar">
      {steps.map((s, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <React.Fragment key={i}>
            <div className="flex items-center gap-2 shrink-0">
              <div
                className={cn(
                  'flex h-7 w-7 items-center justify-center rounded-full text-[12px] font-bold shrink-0',
                  done
                    ? 'bg-button-bg text-primary-foreground'
                    : active
                      ? 'border-2 border-primary bg-card text-primary'
                      : 'border-2 border-muted text-muted-foreground/70'
                )}
              >
                {done ? '✓' : i + 1}
              </div>
              <div className="leading-tight">
                <div
                  className={cn(
                    'whitespace-nowrap text-[12.5px] font-bold leading-tight',
                    done || active
                      ? 'text-foreground'
                      : 'text-muted-foreground/80'
                  )}
                >
                  {s.label}
                </div>
                {active && s.subtitle && (
                  <div className="mt-0.5 whitespace-nowrap text-[11px] font-semibold leading-tight text-primary">
                    {s.subtitle}
                  </div>
                )}
              </div>
            </div>
            {i < steps.length - 1 && (
              <div
                className={cn(
                  'mx-2 h-[3px] w-6 shrink-0 rounded-full',
                  i < current ? 'bg-button-bg' : 'bg-border'
                )}
              />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}

// ── Doc line ──────────────────────────────────────────────────────────────

export function DocLine({ label, attached, onAttach }: DocLineProps) {
  return (
    <div className="flex items-center gap-3 py-2 border-b border-border last:border-0">
      <span
        className={cn(
          'h-2 w-2 rounded-full shrink-0',
          attached ? 'bg-green-500' : 'bg-slate-300'
        )}
      />
      <div className="flex-1 min-w-0">
        <div className="text-[13px] font-medium">{label}</div>
        <div className="text-[11px] text-muted-foreground">
          {attached ? 'Attached' : 'Not Attached'}
        </div>
      </div>
      <button
        type="button"
        onClick={onAttach}
        className={cn(
          'rounded-md border px-3 py-1 text-[12px] font-semibold transition-colors',
          attached
            ? 'border-border text-muted-foreground hover:bg-muted'
            : 'border-primary text-primary hover:bg-primary/10'
        )}
      >
        {attached ? 'Replace' : 'Attach'}
      </button>
    </div>
  );
}

// ── Leg pip helper (composite) ────────────────────────────────────────────

export function LegPipBadge({ leg }: LegPipBadgeProps) {
  if (leg.source === 'market' && !leg.carrier)
    return <Pip text="Sourcing Carrier" tone="blue" />;
  if (leg.source === 'market' && leg.quote && leg.quote.status === 'pending')
    return <Pip text="Quote Sent to Shipper" tone="amber" />;
  if (!isLegReady(leg)) return <Pip text="Awaiting Truck" tone="muted" />;
  if (leg.stageIndex < 0) return <Pip text="Ready to Dispatch" tone="blue" />;
  const stepKey = EXECUTION_STAGE_KEYS[leg.stageIndex] ?? 'placed';
  const info = EXECUTION_STAGE_LABELS[stepKey] ?? {
    label: stepKey,
    tone: 'teal' as PipTone,
  };
  return <Pip text={info.label} tone={info.tone} />;
}

// ── formatCurrency helper export (re-export for component use) ───────────────────────
export { formatCurrency } from '@/data/load-console-data';
