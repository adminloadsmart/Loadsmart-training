import * as React from 'react';

import { cn } from '@/lib/utils';

// One Settings section: a titled card that the left section nav scrolls to.
export function SettingsCard({
  id,
  title,
  subtitle,
  action,
  children,
  className,
}: {
  id?: string;
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      id={id}
      className={cn(
        'scroll-mt-4 rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5',
        className
      )}
    >
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-poppins text-[15px] font-bold">{title}</h3>
          {subtitle ? (
            <p className="mt-0.5 text-[12px] text-muted-foreground">
              {subtitle}
            </p>
          ) : null}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

// A label + hint on the left, its control on the right (stacks on mobile).
export function SettingsRow({
  label,
  hint,
  htmlFor,
  children,
}: {
  label: string;
  hint?: string;
  htmlFor?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2 border-t border-border py-3.5 first:border-t-0 first:pt-0 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
      <label htmlFor={htmlFor} className="min-w-0">
        <span className="block text-[13.5px] font-semibold text-foreground">
          {label}
        </span>
        {hint ? (
          <span className="mt-0.5 block text-[12px] text-muted-foreground">
            {hint}
          </span>
        ) : null}
      </label>
      <div className="shrink-0">{children}</div>
    </div>
  );
}
