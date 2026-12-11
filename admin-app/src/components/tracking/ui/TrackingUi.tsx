'use client';

import type * as React from 'react';
import { Copy } from 'lucide-react';

import { copyText } from '@/lib/loadsmart-ops/files';
import {
  BUTTON,
  CARD,
  EMPTY_STATE_CLASSES,
  GATE,
  LAYOUT,
  SECTION_HEADING_CLASSES,
} from '@/data/console-ui';
import { cn } from '@/lib/utils';

/** The design's card with a title row. */
export function TrackingCard({
  title,
  action,
  bodyClassName,
  children,
}: {
  title: string;
  action?: React.ReactNode;
  bodyClassName?: string;
  children: React.ReactNode;
}) {
  return (
    <section className={CARD.base}>
      <div className={CARD.head}>
        <h2>{title}</h2>
        <div className={LAYOUT.spacer} />
        {action}
      </div>
      <div className={cn(CARD.body, bodyClassName)}>{children}</div>
    </section>
  );
}

/** A small uppercase section heading with an optional action on the right. */
export function TrackingSectionHeader({
  title,
  action,
  className,
}: {
  title: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn(GATE.head, className)}>
      <h3 className={cn(SECTION_HEADING_CLASSES, '!m-0')}>{title}</h3>
      <div className={LAYOUT.spacer} />
      {action}
    </div>
  );
}

/** The design's empty state: an icon, a heading and an optional line. */
export function TrackingEmpty({
  icon,
  title,
  text,
  className,
  children,
}: {
  icon?: React.ReactNode;
  title: string;
  text?: React.ReactNode;
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className={cn(EMPTY_STATE_CLASSES, 'px-2 py-7', className)}>
      {icon}
      <h3>{title}</h3>
      {text ? <p>{text}</p> : null}
      {children}
    </div>
  );
}

/** The small ghost copy button beside an address or number. */
export function TrackingCopyButton({
  text,
  label,
}: {
  text: string;
  label: string;
}) {
  return (
    <button
      type="button"
      className={cn(BUTTON.base, BUTTON.ghost, BUTTON.small, BUTTON.copy)}
      aria-label={`Copy the ${label}`}
      title="Copy"
      onClick={() => void copyText(text)}
    >
      <Copy />
    </button>
  );
}
