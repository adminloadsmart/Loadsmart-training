'use client';

import * as React from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';

import { TrackingDrawer } from '@/components/tracking/ui/TrackingDrawer';
import { cn } from '@/lib/utils';
import {
  CONSOLE_ROOT_CLASSES,
  FIELD,
  MODAL,
  RADIO_CARDS_CLASSES,
} from '@/data/console-ui';

// Payables' small pieces, styled with the consoles' shared class names (data/console-ui.ts).

const I = {
  back: '<path d="M15 18l-6-6 6-6"/>',
  chev: '<path d="M9 18l6-6-6-6"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
  x: '<path d="M18 6L6 18M6 6l12 12"/>',
  doc: '<path d="M14 3H6a2 2 0 00-2 2v14a2 2 0 002 2h12a2 2 0 002-2V9z"/><path d="M14 3v6h6"/>',
  img: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>',
  dl: '<path d="M12 4v11m0 0l-4-4m4 4l4-4M5 20h14"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  phone:
    '<path d="M22 16.9v3a2 2 0 01-2.2 2 19.8 19.8 0 01-8.6-3.1 19.5 19.5 0 01-6-6A19.8 19.8 0 012.1 4.2 2 2 0 014.1 2h3a2 2 0 012 1.7c.1 1 .4 1.9.7 2.8a2 2 0 01-.5 2.1L8 9.9a16 16 0 006 6l1.3-1.3a2 2 0 012.1-.4c.9.3 1.8.6 2.8.7a2 2 0 011.7 2z"/>',
  truck:
    '<path d="M3 7h11v9H3zM14 10h4l3 3v3h-7"/><circle cx="7" cy="18" r="1.8"/><circle cx="17" cy="18" r="1.8"/>',
  check: '<path d="M20 6L9 17l-5-5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/>',
  alert:
    '<path d="M10.3 3.9L1.8 18a2 2 0 001.7 3h17a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  pencil:
    '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z"/>',
  trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0116 0"/>',
  inbox:
    '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.5 5h13L22 12v6a2 2 0 01-2 2H4a2 2 0 01-2-2v-6z"/>',
  rupee: '<path d="M6 3h12M6 8h12M6 13l8.5 8M6 13h3a5 5 0 000-10"/>',
  send: '<path d="M22 2L11 13M22 2l-7 20-4-9-9-4z"/>',
  upload: '<path d="M12 16V4m0 0l-4 4m4-4l4 4M5 20h14"/>',
  shield:
    '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/>',
  cal: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  l: '<path d="m15 6-6 6 6 6"/>',
  r: '<path d="m9 6 6 6-6 6"/>',
} as const;

export type IcName = keyof typeof I;

/** One of the prototype's icons (stroke SVG, 24px grid). */
export function Ic({ n, className }: { n: IcName; className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={n === 'cal' ? 1.8 : n === 'l' || n === 'r' ? 2 : 1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: I[n] }}
    />
  );
}

/** A form field (.fld): label, the control, a hint and the error message. */
export function Fld({
  id,
  label,
  req,
  hint,
  err,
  group,
  className,
  children,
}: {
  id?: string;
  label: React.ReactNode;
  req?: boolean;
  hint?: React.ReactNode;
  err?: string;
  /** A radio group: the label is a .lab heading instead of a <label>. */
  group?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  const star = req ? (
    <span className={FIELD.requiredStar} aria-hidden="true">
      *
    </span>
  ) : null;
  const labId = id ? `${id}-lab` : undefined;
  return (
    <div className={cn(FIELD.base, err && FIELD.invalid, className)}>
      {group ? (
        <div data-slot="label" id={labId}>
          {label}
          {star}
        </div>
      ) : (
        <label data-slot="label" htmlFor={id}>
          {label}
          {star}
        </label>
      )}
      {children}
      {hint ? <div className={FIELD.hint}>{hint}</div> : null}
      {err ? <div className={FIELD.error}>{err}</div> : null}
    </div>
  );
}

/** Label-wrapped radio cards (.radios). */
export function Radios<T extends string>({
  name,
  labelledBy,
  value,
  options,
  onChange,
}: {
  name: string;
  labelledBy?: string;
  value: T | '';
  options: readonly (readonly [T, string])[];
  onChange: (value: T) => void;
}) {
  return (
    <div
      className={RADIO_CARDS_CLASSES}
      role="radiogroup"
      aria-labelledby={labelledBy}
    >
      {options.map(([v, text]) => (
        <label key={v}>
          <input
            type="radio"
            name={name}
            value={v}
            checked={value === v}
            onChange={() => onChange(v)}
          />
          {text}
        </label>
      ))}
    </div>
  );
}

/** The side drawer: the console's own (as on Tracking). */
export function ApDrawer({
  open,
  title,
  sub,
  foot,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  sub?: string;
  foot: React.ReactNode;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <TrackingDrawer
      open={open}
      onClose={onClose}
      title={title}
      subtitle={sub}
      footer={foot}
    >
      {children}
    </TrackingDrawer>
  );
}

/** The centred modal (MODAL), as on Tracking. */
export function ApModal({
  open,
  wide,
  onClose,
  children,
}: {
  open: boolean;
  wide?: boolean;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className={MODAL.scrim} />
        <DialogPrimitive.Content
          className={cn(CONSOLE_ROOT_CLASSES, MODAL.base, wide && MODAL.wide)}
          aria-describedby={undefined}
        >
          <DialogPrimitive.Title className="sr-only">
            Payables
          </DialogPrimitive.Title>
          {children}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

/** A date field: the browser's date input, as on Tracking's drawers. */
export function DatePick({
  id,
  value,
  onChange,
  min,
  max,
  label,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  min?: string;
  max?: string;
  clearable?: boolean;
  label?: string;
}) {
  return (
    <input
      id={id}
      type="date"
      aria-label={label}
      value={value}
      min={min}
      max={max}
      onChange={(event) => onChange(event.target.value)}
    />
  );
}
