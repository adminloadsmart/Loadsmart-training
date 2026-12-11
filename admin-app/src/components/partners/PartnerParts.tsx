import type { ReactNode } from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

import { CommonSkeleton } from '@/components/admin/ui/CommonSkeleton';
import { Pip } from '@/components/admin/ui/Pip';
import { cn } from '@/lib/utils';
import type { Tone } from '@/data/fleet-owners-data';

const TAG_TONE: Record<Tone, string> = {
  green: 'border-green-200 bg-green-50 text-green-700',
  amber: 'border-amber-200 bg-amber-50 text-amber-700',
  red: 'border-red-200 bg-red-50 text-red-700',
  blue: 'border-blue-200 bg-blue-50 text-blue-700',
  orange: 'border-orange-200 bg-orange-50 text-orange-700',
  muted: 'border-border bg-muted/60 text-muted-foreground',
};

/** Small status label: rounded pill for statuses, square-ish for papers. */
export function Tag({
  label,
  tone,
  pill = false,
  className,
}: {
  label: string;
  tone: Tone;
  pill?: boolean;
  className?: string;
}) {
  // Statuses use the same Pip as the Shippers list, so all three look alike.
  if (pill) {
    return <Pip label={label} tone={tone} dot={false} className={className} />;
  }
  return (
    <span
      className={cn(
        'inline-flex items-center whitespace-nowrap rounded-md border px-3 py-1 text-[12.5px] font-medium',
        TAG_TONE[tone],
        className
      )}
    >
      {label}
    </span>
  );
}

export const DOT_CLASS: Record<Tone, string> = {
  green: 'bg-emerald-600',
  amber: 'bg-amber-500',
  red: 'bg-red-500',
  blue: 'bg-blue-600',
  orange: 'bg-orange-500',
  muted: 'bg-slate-400',
};

export function SummaryCards({
  cards,
  loading = false,
}: {
  cards: { label: string; value: string; note: string; accent?: boolean }[];
  /** Keep the labels and show skeletons in place of the numbers and notes. */
  loading?: boolean;
}) {
  return (
    <div
      className={cn(
        'grid grid-cols-1 gap-5 md:grid-cols-2',
        cards.length === 5 ? 'xl:grid-cols-5' : 'xl:grid-cols-4'
      )}
    >
      {cards.map((card) => (
        <div
          key={card.label}
          className="rounded-2xl border border-border bg-card px-6 py-5 shadow-sm"
        >
          <div className="text-[14px] text-muted-foreground">{card.label}</div>
          {loading ? (
            <>
              <CommonSkeleton className="mt-3 h-9 w-14" />
              <CommonSkeleton className="mt-4 h-3.5 w-[70%]" />
            </>
          ) : (
            <>
              <div
                className={cn(
                  'mt-3 font-poppins text-[36px] font-bold leading-none tabular-nums',
                  card.accent && 'text-orange-600'
                )}
              >
                {card.value}
              </div>
              <div className="mt-4 text-[14px] text-muted-foreground/80">
                {card.note}
              </div>
            </>
          )}
        </div>
      ))}
    </div>
  );
}

export function Panel({
  title,
  note,
  aside,
  children,
  flush = false,
  upper = false,
  className,
}: {
  title: string;
  note?: string;
  aside?: ReactNode;
  children: ReactNode;
  flush?: boolean;
  upper?: boolean;
  className?: string;
}) {
  return (
    <section
      className={cn(
        'overflow-hidden rounded-2xl border border-border bg-card shadow-sm',
        className
      )}
    >
      <header
        className={cn(
          'flex flex-wrap items-center justify-between gap-3 px-6 pt-5',
          flush ? 'pb-4' : 'pb-3'
        )}
      >
        <div>
          <h3
            className={cn(
              upper
                ? 'text-[13.5px] font-bold uppercase tracking-[0.08em]'
                : 'font-poppins text-[18px] font-bold'
            )}
          >
            {title}
          </h3>
          {note ? (
            <p className="mt-1 text-[13px] text-muted-foreground">{note}</p>
          ) : null}
        </div>
        {aside}
      </header>
      <div className={flush ? '' : 'px-6 pb-6'}>{children}</div>
    </section>
  );
}

/** Label left, value right (the Figma key/value rows). */
export function KeyRow({
  label,
  children,
  sub,
}: {
  label: string;
  children: ReactNode;
  sub?: ReactNode;
}) {
  return (
    <div className="grid grid-cols-[150px_1fr] items-start gap-4 border-t border-border py-3.5 text-[14.5px] first:border-t-0">
      <div className="text-muted-foreground">{label}</div>
      <div className="min-w-0 text-left">
        <div className="font-medium">{children}</div>
        {sub ? <div className="mt-0.5 text-[13px]">{sub}</div> : null}
      </div>
    </div>
  );
}

export function KpiTiles({
  items,
}: {
  items: { label: string; value: string; note: string }[];
}) {
  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
      {items.map((item) => (
        <div
          key={item.label}
          className="rounded-2xl border border-border bg-card px-6 py-5 shadow-sm"
        >
          <div className="text-[14px] text-muted-foreground">{item.label}</div>
          <div className="mt-2.5 font-poppins text-[32px] font-bold leading-none tabular-nums">
            {item.value}
          </div>
          <div className="mt-3 text-[13.5px] text-muted-foreground/80">
            {item.note}
          </div>
        </div>
      ))}
    </div>
  );
}

export function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-2 text-[13.5px] font-medium hover:text-primary"
    >
      <ArrowLeft className="size-4" />
      {label}
    </Link>
  );
}

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

export function DetailHeader({
  name,
  tag,
  extraTag,
  meta,
  actions,
}: {
  name: string;
  tag: ReactNode;
  extraTag?: ReactNode;
  meta: string;
  actions: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="flex min-w-0 items-start gap-4">
        <div className="flex size-14 shrink-0 items-center justify-center rounded-full bg-primary text-[16px] font-bold text-primary-foreground">
          {initials(name)}
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="font-poppins text-[26px] font-bold leading-tight">
              {name}
            </h2>
            {tag}
            {extraTag}
          </div>
          <p className="mt-1.5 max-w-[760px] text-[14px] text-muted-foreground">
            {meta}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">{actions}</div>
    </div>
  );
}

export const ACTION_BTN =
  'inline-flex items-center gap-2 whitespace-nowrap rounded-xl border border-border bg-card px-4 py-2.5 text-[13.5px] font-medium hover:bg-muted/50';

export const TH =
  'px-6 py-4 text-[12px] font-extrabold uppercase tracking-[0.99px] text-foreground';

export function ListFooter({
  text,
  note,
  pages,
}: {
  text: ReactNode;
  note?: string;
  pages: number;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-6 py-4 text-[14px] text-muted-foreground">
      <span>
        {text}
        {note ? <span className="ml-2 text-[13px]">· {note}</span> : null}
      </span>
      <div className="flex items-center gap-3">
        <button
          type="button"
          disabled
          className="rounded-xl border border-border px-4 py-2 opacity-50"
        >
          Previous
        </button>
        <span className="text-foreground">Page 1 of {pages}</span>
        <button
          type="button"
          disabled={pages <= 1}
          className="rounded-xl border border-border px-4 py-2 text-foreground disabled:opacity-50"
        >
          Next
        </button>
      </div>
    </div>
  );
}
