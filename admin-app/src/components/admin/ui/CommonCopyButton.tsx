'use client';

import * as React from 'react';
import { Check, Copy } from 'lucide-react';
import { toast } from 'sonner';

import { cn } from '@/lib/utils';

// Falls back to the older execCommand technique when the async Clipboard
// API is unavailable or rejects — happens in non-secure contexts (plain
// http, not localhost) or sandboxed preview surfaces that block the
// clipboard-write permission outright.
//
// The fallback textarea is anchored next to the triggering button rather
// than appended to document.body — inside a Radix Dialog (e.g. the doc
// preview drawer), body-level elements sit outside the dialog's focus
// trap, which yanks focus straight back the instant the textarea is
// focused. That races with select()/execCommand('copy'), so the command
// still reports success while copying nothing (or stale content).
async function copyText(value: string, anchor: HTMLElement): Promise<boolean> {
  try {
    if (!navigator.clipboard?.writeText) throw new Error('unavailable');
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    try {
      const textarea = document.createElement('textarea');
      textarea.value = value;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      textarea.style.pointerEvents = 'none';
      anchor.insertAdjacentElement('afterend', textarea);
      textarea.focus();
      textarea.select();
      const ok = document.execCommand('copy');
      textarea.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

// Quick-copy for a single field value inline in a list/table — e.g. GST
// number, mobile, email — so the admin doesn't have to click through to a
// detail screen just to grab a value. Stops click propagation since it's
// meant to sit inside clickable rows.
export function CommonCopyButton({
  value,
  label,
  className,
}: {
  value: string;
  label: string;
  className?: string;
}) {
  const [copied, setCopied] = React.useState(false);

  const handleCopy = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    const ok = await copyText(value, e.currentTarget);
    if (ok) {
      setCopied(true);
      toast.success(`${label} copied`);
      window.setTimeout(() => setCopied(false), 1200);
    } else {
      toast.error(`Couldn't copy ${label.toLowerCase()}`);
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={`Copy ${label}`}
      title={`Copy ${label}`}
      className={cn(
        'inline-flex h-5 w-5 shrink-0 items-center justify-center rounded text-muted-foreground transition-colors hover:bg-muted hover:text-foreground',
        className
      )}
    >
      {copied ? (
        <Check className="h-3.5 w-3.5 text-green-600" />
      ) : (
        <Copy className="h-3.5 w-3.5" />
      )}
    </button>
  );
}
