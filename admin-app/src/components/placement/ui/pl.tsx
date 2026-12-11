'use client';

import * as React from 'react';
import { Clock, X } from 'lucide-react';

import { Button, type ButtonProps } from '@/components/admin/ui/Button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from '@/components/admin/ui/Sheet';
import { cn } from '@/lib/utils';
import type { MarginTone } from '@/types/placement-v2';

/*
 * Placement console v2 — the building blocks of the handover prototype ("Placement · Loadsmart
 * Admin"): cards, pills, plates, ranks, margins, countdowns, segmented tabs, key-value boxes,
 * alerts, the WhatsApp preview and the right-hand drawer. Every Placement screen is made of these,
 * so the look stays the prototype's in one place.
 */

// --- Buttons ----------------------------------------------------------------------------------

type PlButtonKind = 'pri' | 'line' | 'ghost' | 'dgr' | 'red' | 'grn';

const KIND_CLASSES: Record<PlButtonKind, string> = {
  pri: 'bg-gradient-to-b from-[#2F6FEE] to-primary text-white shadow-[0_6px_16px_-6px_rgba(37,99,235,0.55)] hover:brightness-105',
  line: 'border-[1.5px] border-[#E8EDF4] bg-white text-foreground hover:border-[#BFD3F5] hover:bg-white',
  ghost:
    'bg-transparent text-[#5C6779] hover:bg-slate-100 hover:text-foreground',
  dgr: 'border-[1.5px] border-red-200 bg-red-50 text-red-700 hover:bg-red-50 hover:brightness-[0.98]',
  red: 'bg-[#C81E1E] text-white hover:brightness-105',
  grn: 'bg-gradient-to-b from-[#22A06B] to-green-600 text-white shadow-[0_6px_16px_-6px_rgba(21,128,61,0.45)] hover:brightness-105',
};

/** The prototype's .btn: 38 px, 11 px radius (32 px with `small`). */
export function PlButton({
  kind = 'line',
  small = false,
  className,
  ...props
}: Omit<ButtonProps, 'variant' | 'size'> & {
  kind?: PlButtonKind;
  small?: boolean;
}) {
  return (
    <Button
      variant="ghost"
      className={cn(
        'gap-2 whitespace-nowrap font-semibold [&_svg]:size-4',
        small
          ? 'h-8 rounded-[10px] px-3 text-[12.5px]'
          : 'h-[38px] rounded-[11px] px-4 text-[13.5px]',
        KIND_CLASSES[kind],
        className
      )}
      {...props}
    />
  );
}

/** The prototype's .lnk: a text button in brand blue. */
export function PlLink({
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={cn(
        'bg-transparent p-0 font-semibold text-[#1D4FD8] hover:underline',
        className
      )}
      {...props}
    />
  );
}

// --- Cards ------------------------------------------------------------------------------------

export function PlCard({
  title,
  actions,
  children,
  className,
  bodyClassName,
  style,
}: {
  title?: React.ReactNode;
  actions?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
  bodyClassName?: string;
  style?: React.CSSProperties;
}) {
  return (
    <section
      style={style}
      className={cn(
        'rounded-[15px] border border-[#E8EDF4] bg-white shadow-[0_1px_2px_rgba(17,24,39,0.05),0_6px_20px_-6px_rgba(30,58,138,0.08)]',
        className
      )}
    >
      {title || actions ? (
        <div className="flex flex-wrap items-center gap-3 px-5 pt-4">
          {title ? (
            <h3 className="font-poppins text-[15px] font-semibold text-foreground">
              {title}
            </h3>
          ) : null}
          <span className="flex-1" />
          {actions}
        </div>
      ) : null}
      {children !== undefined ? (
        <div className={cn('px-5 pb-5 pt-4', bodyClassName)}>{children}</div>
      ) : null}
    </section>
  );
}

/** "Nothing here": an icon, a title and a line, centred. */
export function PlEmpty({
  icon,
  title,
  children,
  action,
  className,
}: {
  icon?: React.ReactNode;
  title: string;
  children?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('px-5 py-14 text-center', className)}>
      {icon ? (
        <div className="mb-3 flex justify-center text-slate-300 [&_svg]:size-11">
          {icon}
        </div>
      ) : null}
      <h3 className="mb-1.5 font-poppins text-[16px] font-semibold text-foreground">
        {title}
      </h3>
      {children ? (
        <p className="mx-auto max-w-[44ch] text-[14px] text-[#64748B]">
          {children}
        </p>
      ) : null}
      {action ? (
        <div className="mt-4 flex justify-center gap-2.5">{action}</div>
      ) : null}
    </div>
  );
}

// --- Pills, tags, plates, ranks, margins -----------------------------------------------------

export type PlTone = 'blue' | 'green' | 'red' | 'amber' | 'teal' | 'grey';

const PILL_TONES: Record<PlTone, string> = {
  blue: 'border-blue-100 bg-blue-50 text-[#1D4FD8]',
  green: 'border-green-200 bg-green-50 text-green-700',
  red: 'border-red-200 bg-red-50 text-red-700',
  amber: 'border-orange-200 bg-orange-50 text-amber-700',
  teal: 'border-teal-200 bg-teal-50 text-teal-700',
  grey: 'border-[#E8EDF4] bg-slate-100 text-[#5C6779]',
};

/** The prototype's .pill: a rounded tag with a dot (no dot with `plain`). */
export function PlPill({
  tone,
  children,
  plain = false,
  className,
}: {
  tone: PlTone;
  children: React.ReactNode;
  plain?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-[3px] text-[12px] font-semibold leading-[1.4]',
        PILL_TONES[tone],
        className
      )}
    >
      {plain ? null : (
        <span className="size-1.5 shrink-0 rounded-full bg-current" />
      )}
      {children}
    </span>
  );
}

/** The red RECREATED tag next to a load ID. */
export function RecreatedTag() {
  return (
    <span className="ml-1.5 inline-flex items-center rounded-md border border-red-200 bg-red-50 px-1.5 py-px align-middle text-[11px] font-bold uppercase tracking-[0.06em] text-red-700">
      Recreated
    </span>
  );
}

/** A truck number plate: yellow, monospace. */
export function Plate({
  children,
  large = false,
}: {
  children: React.ReactNode;
  large?: boolean;
}) {
  return (
    <span
      className={cn(
        'inline-block whitespace-nowrap rounded-md border-[1.5px] border-[#D9A400] bg-[#FDE68A] px-[7px] py-px font-mono font-bold tracking-[0.04em] text-foreground',
        large ? 'text-[15px]' : 'text-[12.5px]'
      )}
    >
      {children}
    </span>
  );
}

/** P1, P2 … — P1 is navy. */
export function Rank({ rank }: { rank: number | null }) {
  if (!rank) return <span className="text-[12px] text-[#64748B]">—</span>;
  return (
    <span
      className={cn(
        'inline-flex h-6 min-w-[30px] items-center justify-center rounded-[7px] border-[1.5px] font-poppins text-[12px] font-bold tabular-nums',
        rank === 1
          ? 'border-[#0B1E4B] bg-[#0B1E4B] text-white'
          : 'border-slate-300 text-[#5C6779]'
      )}
    >
      P{rank}
    </span>
  );
}

const MARGIN_CLASSES: Record<MarginTone, string> = {
  green: 'text-green-700',
  amber: 'text-amber-700',
  red: 'text-red-700',
};

/** A margin as the prototype prints it: "6.8%" in green, amber or red; "—" when unknown (or
 *  hidden from a team without margin view). */
export function Margin({
  percent,
  tone,
}: {
  percent: number | null | undefined;
  tone: MarginTone | null | undefined;
}) {
  if (percent === null || percent === undefined || !tone) {
    return <span className="text-[12px] text-[#64748B]">—</span>;
  }
  return (
    <span className={cn('font-bold tabular-nums', MARGIN_CLASSES[tone])}>
      {percent}%
    </span>
  );
}

// --- Clocks -----------------------------------------------------------------------------------

/** "2 h 40 m" — the prototype's dur(). */
export function duration(minutes: number): string {
  const total = Math.max(0, Math.round(minutes));
  const hours = Math.floor(total / 60);
  const rest = total % 60;
  return hours ? `${hours} h${rest ? ` ${rest} m` : ''}` : `${rest} m`;
}

/** The countdown pill: grey, amber at 60 minutes, red at 15; "Closed" (or `passed`) after. */
export function Countdown({
  at,
  now,
  passed = 'Closed',
}: {
  at: string | null;
  now: Date;
  passed?: string;
}) {
  if (!at) return null;
  const minutes = (new Date(at).getTime() - now.getTime()) / 60_000;
  const tone =
    minutes <= 15
      ? 'bg-red-50 text-red-700'
      : minutes <= 60
        ? 'bg-orange-50 text-amber-700'
        : 'bg-slate-100 text-[#5C6779]';
  return (
    <span
      className={cn(
        'inline-flex items-center gap-[5px] whitespace-nowrap rounded-full px-[9px] py-0.5 text-[12px] font-semibold tabular-nums',
        tone
      )}
    >
      <Clock className="size-3" />
      {minutes <= 0 ? passed : `${duration(minutes)} left`}
    </span>
  );
}

// --- Tabs -------------------------------------------------------------------------------------

/** The prototype's .seg-tabs: a grey track with the picked option raised. */
export function SegTabs<T extends string>({
  items,
  value,
  onChange,
  label,
}: {
  items: readonly { id: T; label: string }[];
  value: T;
  onChange: (next: T) => void;
  label: string;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="inline-flex gap-1 rounded-[11px] bg-slate-100 p-1"
    >
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          onClick={() => onChange(item.id)}
          className={cn(
            'rounded-lg px-3 py-1.5 text-[12.5px] font-semibold',
            value === item.id
              ? 'bg-white text-foreground shadow-[0_1px_2px_rgba(17,24,39,0.08)]'
              : 'text-[#5C6779] hover:text-foreground'
          )}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}

/** The prototype's .ptabs: underlined tabs with an optional count. */
export function PageTabs<T extends string>({
  items,
  value,
  onChange,
  className,
}: {
  items: readonly { id: T; label: string; count?: number }[];
  value: T;
  onChange: (next: T) => void;
  className?: string;
}) {
  return (
    <div
      role="tablist"
      className={cn('flex gap-1 border-b-[1.5px] border-[#E8EDF4]', className)}
    >
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          role="tab"
          aria-selected={value === item.id}
          onClick={() => onChange(item.id)}
          className={cn(
            '-mb-[1.5px] inline-flex items-center gap-2 border-b-[2.5px] px-3.5 py-2.5 text-[13.5px] font-semibold',
            value === item.id
              ? 'border-primary text-[#1D4FD8]'
              : 'border-transparent text-[#5C6779] hover:text-foreground'
          )}
        >
          {item.label}
          {item.count !== undefined ? (
            <span className="rounded-full bg-slate-100 px-[7px] py-px text-[11px] font-bold text-[#5C6779]">
              {item.count}
            </span>
          ) : null}
        </button>
      ))}
    </div>
  );
}

// --- Labels and key-value blocks -----------------------------------------------------------------

export const PL_LABEL =
  'text-[11px] font-bold uppercase tracking-[0.08em] text-[#64748B]';
export const PL_MUTED = 'text-[12px] text-[#64748B]';

/** The prototype's .kv: boxed facts in a grid (3 across by default). */
export function KvGrid({
  items,
  columns = 3,
}: {
  items: { label: string; value: React.ReactNode; mono?: boolean }[];
  columns?: 2 | 3;
}) {
  return (
    <div
      className={cn(
        'grid gap-2.5',
        columns === 3 ? 'grid-cols-3' : 'grid-cols-2'
      )}
    >
      {items.map((item) => (
        <div
          key={item.label}
          className="min-w-0 rounded-xl border border-[#E8EDF4] bg-[#FBFCFE] px-3 py-2.5"
        >
          <div className={PL_LABEL}>{item.label}</div>
          <div
            className={cn(
              'mt-[3px] break-words font-semibold',
              item.mono && 'font-mono text-[13px]'
            )}
          >
            {item.value}
          </div>
        </div>
      ))}
    </div>
  );
}

/** The prototype's .kvl: label left, value right. */
export function KvList({
  items,
}: {
  items: { label: string; value: React.ReactNode }[];
}) {
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-3.5 gap-y-[9px] text-[13.5px]">
      {items.map((item) => (
        <React.Fragment key={item.label}>
          <dt className="text-[#64748B]">{item.label}</dt>
          <dd className="m-0 break-words text-right font-semibold">
            {item.value}
          </dd>
        </React.Fragment>
      ))}
    </dl>
  );
}

/** A small uppercase section heading inside a drawer. */
export function SubHead({ children }: { children: React.ReactNode }) {
  return (
    <div className="mb-1 mt-4 text-[11px] font-bold uppercase tracking-[0.09em] text-[#64748B]">
      {children}
    </div>
  );
}

// --- Alerts -----------------------------------------------------------------------------------

const ALERT_TONES = {
  amber: 'border-orange-200 bg-orange-50 text-[#92400E]',
  red: 'border-red-200 bg-red-50 text-red-700',
  blue: 'border-blue-100 bg-blue-50 text-[#1D4FD8]',
  green: 'border-green-200 bg-green-50 text-green-700',
} as const;

export function PlAlert({
  tone,
  icon,
  children,
  className,
}: {
  tone: keyof typeof ALERT_TONES;
  icon?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex gap-2.5 rounded-xl border px-3.5 py-3 text-[13.5px] [&>svg]:mt-px [&>svg]:size-[18px] [&>svg]:shrink-0',
        ALERT_TONES[tone],
        className
      )}
    >
      {icon}
      <div className="min-w-0">{children}</div>
    </div>
  );
}

// --- WhatsApp preview -----------------------------------------------------------------------

/** "What the broker / shipper gets": a WhatsApp bubble with *bold* runs, its buttons, a note. */
export function WhatsAppPreview({
  template,
  text,
  buttons,
  document,
  note,
}: {
  template: string;
  text: string;
  buttons?: string[];
  document?: { name: string; detail: string };
  note?: React.ReactNode;
}) {
  return (
    <div className="rounded-xl bg-[#EEF5EE] p-3.5">
      <div className={cn(PL_LABEL, 'mb-2')}>WhatsApp · {template}</div>
      <div className="max-w-[360px] rounded-[4px_12px_12px_12px] bg-white px-3 py-2.5 text-[13.5px] shadow-[0_1px_1px_rgba(0,0,0,0.06)]">
        {document ? (
          <div className="mb-2 flex items-center gap-2.5 rounded-lg bg-slate-100 px-2.5 py-2">
            <span className="rounded bg-red-600 px-1.5 py-2 text-[10px] font-bold text-white">
              PDF
            </span>
            <div>
              <b className="block text-[12.5px]">{document.name}</b>
              <small className="text-[11px] text-[#64748B]">
                {document.detail}
              </small>
            </div>
          </div>
        ) : null}
        {text.split('\n').map((line, index) =>
          line ? (
            <p key={index} className="mb-1">
              {line
                .split(/(\*[^*\n]+\*)/g)
                .map((part, partIndex) =>
                  part.startsWith('*') && part.endsWith('*') ? (
                    <b key={partIndex}>{part.slice(1, -1)}</b>
                  ) : (
                    <React.Fragment key={partIndex}>{part}</React.Fragment>
                  )
                )}
            </p>
          ) : (
            <p key={index} className="h-1.5" />
          )
        )}
      </div>
      {buttons?.length ? (
        <div className="mt-1.5 flex max-w-[360px] gap-1.5">
          {buttons.map((label) => (
            <span
              key={label}
              className="flex-1 rounded-lg bg-white p-[7px] text-center text-[13px] font-semibold text-[#0B7A5A] shadow-[0_1px_1px_rgba(0,0,0,0.06)]"
            >
              {label}
            </span>
          ))}
        </div>
      ) : null}
      {note ? <div className={cn(PL_MUTED, 'mt-2')}>{note}</div> : null}
    </div>
  );
}

// --- Pick rows (radio / checkbox lists in drawers) -----------------------------------------------

export function PickRow({
  control,
  title,
  sub,
  aside,
  disabled = false,
  as = 'label',
}: {
  control?: React.ReactNode;
  title: React.ReactNode;
  sub?: React.ReactNode;
  aside?: React.ReactNode;
  disabled?: boolean;
  as?: 'label' | 'div';
}) {
  const Tag = as;
  return (
    <Tag
      className={cn(
        'mt-2 flex items-center gap-3 rounded-[11px] border-[1.5px] border-[#E8EDF4] px-3 py-2.5',
        as === 'label' && !disabled && 'cursor-pointer hover:border-[#BFD3F5]',
        disabled && 'opacity-60',
        '[&:has(input:checked)]:border-primary [&:has(input:checked)]:bg-blue-50'
      )}
    >
      {control}
      <div className="min-w-0 flex-1">
        <div className="font-semibold">{title}</div>
        {sub ? <div className={PL_MUTED}>{sub}</div> : null}
      </div>
      {aside}
    </Tag>
  );
}

// --- Drawer -----------------------------------------------------------------------------------

/** The prototype's right-hand drawer: 520 px, a title and a grey sub-line, a scrolling body and a
 *  footer of buttons on the right. */
export function PlDrawer({
  open,
  onClose,
  title,
  sub,
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: React.ReactNode;
  sub?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <Sheet open={open} onOpenChange={(next) => !next && onClose()}>
      <SheetContent className="flex w-full flex-col gap-0 overflow-hidden p-0 sm:max-w-[520px] [&>button:last-child]:hidden">
        <div className="flex items-start gap-3 border-b border-[#E8EDF4] px-[22px] py-5">
          <div className="min-w-0">
            <SheetTitle className="font-poppins text-[18px] font-semibold text-foreground">
              {title}
            </SheetTitle>
            {sub ? (
              <SheetDescription className="mt-[3px] text-[13px] text-[#64748B]">
                {sub}
              </SheetDescription>
            ) : (
              <SheetDescription className="sr-only">{title}</SheetDescription>
            )}
          </div>
          <span className="flex-1" />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="inline-flex size-10 items-center justify-center rounded-xl border-[1.5px] border-[#E8EDF4] bg-white hover:bg-slate-50"
          >
            <X className="size-[18px]" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-[22px] py-5 text-[14px]">
          {children}
        </div>
        {footer ? (
          <div className="flex shrink-0 justify-end gap-2.5 border-t border-[#E8EDF4] bg-[#FBFCFE] px-[22px] py-3.5">
            {footer}
          </div>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}

// --- Form fields ----------------------------------------------------------------------------------

const FIELD_INPUT =
  'w-full min-h-[42px] rounded-[11px] border-[1.5px] border-[#E8EDF4] bg-white px-3 py-2.5 text-[14px] outline-none focus:border-primary focus:shadow-[0_0_0_4px_#DBEAFE]';

/** The prototype's .fld: a label (with a red star when required), the control, a hint or error. */
export function Field({
  label,
  required,
  hint,
  error,
  htmlFor,
  children,
  className,
}: {
  label: React.ReactNode;
  required?: boolean;
  hint?: React.ReactNode;
  error?: string | null;
  htmlFor?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('mt-4 first:mt-0', className)}>
      <label
        htmlFor={htmlFor}
        className="mb-[7px] flex gap-1 text-[12.5px] font-semibold"
      >
        {label}
        {required ? <span className="text-red-600">*</span> : null}
      </label>
      <div
        className={cn(
          error &&
            '[&_input]:border-red-500 [&_select]:border-red-500 [&_textarea]:border-red-500'
        )}
      >
        {children}
      </div>
      {error ? (
        <div className="mt-1.5 text-[12.5px] font-medium text-red-700">
          {error}
        </div>
      ) : hint ? (
        <div className="mt-1.5 text-[12.5px] text-[#64748B]">{hint}</div>
      ) : null}
    </div>
  );
}

export function TextInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={cn(FIELD_INPUT, props.className)} />;
}

export function TextArea(
  props: React.TextareaHTMLAttributes<HTMLTextAreaElement>
) {
  return (
    <textarea
      {...props}
      className={cn(FIELD_INPUT, 'min-h-[84px] resize-y', props.className)}
    />
  );
}

/** A native select, as the prototype uses; `placeholder` adds an empty first option. */
export function Select({
  value,
  onChange,
  options,
  placeholder,
  id,
  disabled,
}: {
  value: string;
  onChange: (next: string) => void;
  options: readonly { value: string; label: string }[];
  placeholder?: string;
  id?: string;
  disabled?: boolean;
}) {
  return (
    <select
      id={id}
      value={value}
      disabled={disabled}
      onChange={(event) => onChange(event.target.value)}
      className={cn(FIELD_INPUT, 'appearance-auto')}
    >
      {placeholder !== undefined ? (
        <option value="">{placeholder}</option>
      ) : null}
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}

/** The prototype's .radios: boxed radio options in a grid. */
export function RadioBoxes<T extends string>({
  name,
  value,
  onChange,
  options,
  className,
}: {
  name: string;
  value: T;
  onChange: (next: T) => void;
  options: readonly { value: T; label: string }[];
  className?: string;
}) {
  return (
    <div
      className={cn(
        'grid grid-cols-[repeat(auto-fit,minmax(110px,1fr))] gap-2',
        className
      )}
    >
      {options.map((option) => (
        <label
          key={option.value}
          className="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-[11px] border-[1.5px] border-[#E8EDF4] px-3 py-2.5 text-[13.5px] font-semibold [&:has(input:checked)]:border-primary [&:has(input:checked)]:bg-blue-50"
        >
          <input
            type="radio"
            name={name}
            className="size-4 accent-primary"
            checked={value === option.value}
            onChange={() => onChange(option.value)}
          />
          {option.label}
        </label>
      ))}
    </div>
  );
}
