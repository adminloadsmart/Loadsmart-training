'use client';

import * as React from 'react';

import { Button } from '@/components/admin/ui/Button';
import { CommonInputText } from '@/components/admin/ui/CommonInputText';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { DATE_RANGE_PRESETS } from '@/data/common/admin-ui';
import { cn } from '@/lib/utils';
import type { CommonDateRangeFilterProps } from '@/types/components/admin';

const isoDaysAgo = (days: number) =>
  new Date(Date.now() - days * 864e5).toISOString().slice(0, 10);

export function CommonDateRangeFilter({
  title,
  range,
  onChange,
  onNotify,
}: CommonDateRangeFilterProps) {
  const [open, setOpen] = React.useState(false);
  const [from, setFrom] = React.useState(isoDaysAgo(14));
  const [to, setTo] = React.useState(isoDaysAgo(0));

  const applyCustom = () => {
    const fromDate = new Date(from);
    const toDate = new Date(to);
    if (
      Number.isNaN(fromDate.getTime()) ||
      Number.isNaN(toDate.getTime()) ||
      toDate < fromDate
    ) {
      onNotify?.('Pick a valid from-to range');
      return;
    }
    const format: Intl.DateTimeFormatOptions = {
      day: 'numeric',
      month: 'short',
    };
    const label = `${fromDate.toLocaleDateString(
      'en-IN',
      format
    )} - ${toDate.toLocaleDateString('en-IN', format)}`;
    onChange({
      days: Math.max(
        1,
        Math.round((toDate.getTime() - fromDate.getTime()) / 864e5) + 1
      ),
      label,
      custom: true,
      from,
      to,
    });
    setOpen(false);
    onNotify?.(`Range applied - ${label}`);
  };

  return (
    <div className="mb-1 flex flex-wrap items-center gap-3">
      <span className="text-[13px] font-medium text-muted-text">
        {title} · {range.label}
      </span>
      <div className="ml-auto flex flex-wrap gap-1 rounded-xl border border-border bg-muted/70 p-1">
        {DATE_RANGE_PRESETS.map((preset) => {
          const active = !range.custom && range.days === preset.days;
          return (
            <button
              key={preset.days}
              type="button"
              onClick={() =>
                onChange({
                  days: preset.days,
                  label: preset.label,
                  custom: false,
                  from: isoDaysAgo(preset.days - 1),
                  to: isoDaysAgo(0),
                })
              }
              className={cn(
                'rounded-lg px-3.5 py-2 text-[13px] font-semibold transition-colors',
                active
                  ? 'border border-border bg-card text-foreground shadow-sm'
                  : 'border border-transparent text-muted-foreground hover:text-foreground'
              )}
            >
              {preset.label}
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setOpen(true)}
          className={cn(
            'rounded-lg px-3.5 py-2 text-[13px] font-semibold transition-colors',
            range.custom
              ? 'border border-border bg-card text-foreground shadow-sm'
              : 'border border-transparent text-muted-foreground hover:text-foreground'
          )}
        >
          {range.custom ? `▣ ${range.label}` : 'Custom Range ⌄'}
        </button>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="w-[min(92vw,500px)] max-w-none gap-0 p-0">
          <DialogHeader className="border-b border-border px-5 py-4 pr-12">
            <DialogTitle>Custom Date Range</DialogTitle>
            <DialogDescription>
              Applies Across Every Dashboard, List and Report
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-1 gap-3 px-5 pt-5 sm:grid-cols-2">
            <CommonInputText
              id="dr-from"
              label="From"
              type="date"
              value={from}
              max={isoDaysAgo(0)}
              onChange={(event) => setFrom(event.target.value)}
            />
            <CommonInputText
              id="dr-to"
              label="To"
              type="date"
              value={to}
              max={isoDaysAgo(0)}
              onChange={(event) => setTo(event.target.value)}
            />
          </div>
          <p className="px-5 pt-3 text-[11px] text-muted-foreground">
            All Figures on this Screen Recalculate for the Selected Window.
          </p>
          <Button className="mx-5 mb-5 mt-4 w-auto" onClick={applyCustom}>
            Apply Range
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}
