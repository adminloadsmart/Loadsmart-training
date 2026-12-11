'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';

import type { LeaveTarget } from '@/types/components/post-load-form';

/**
 * While `active` (unsaved changes), holds the user on the page and reports
 * where they tried to go so the page can ask first. Covers in-app links (the
 * sidebar), the browser back button and, with the browser's own prompt,
 * reload and tab close.
 *
 * The App Router has no "before navigate" hook, so a copy of the current
 * history entry is pushed on top. Pressing back pops only that copy: the page
 * stays put and `pending` is set.
 */
export function useLeaveGuard(active: boolean) {
  const router = useRouter();
  const [pending, setPending] = React.useState<LeaveTarget | null>(null);
  const activeRef = React.useRef(active);
  const sentinelRef = React.useRef(false);

  React.useEffect(() => {
    activeRef.current = active;
    if (!active || sentinelRef.current) return;
    window.history.pushState(window.history.state, '', window.location.href);
    sentinelRef.current = true;
  }, [active]);

  React.useEffect(() => {
    const onPopState = () => {
      if (!sentinelRef.current) return;
      sentinelRef.current = false;
      if (activeRef.current) setPending({ kind: 'back' });
      else window.history.back();
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  React.useEffect(() => {
    if (!active) return;

    // Capture phase runs before React's own listener, so <Link> never sees it.
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
        return;
      }
      const anchor = (event.target as Element | null)?.closest?.('a[href]');
      if (!(anchor instanceof HTMLAnchorElement)) return;
      if (
        (anchor.target && anchor.target !== '_self') ||
        anchor.hasAttribute('download')
      ) {
        return;
      }
      const url = new URL(anchor.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      if (
        url.pathname === window.location.pathname &&
        url.search === window.location.search
      ) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      setPending({
        kind: 'link',
        href: `${url.pathname}${url.search}${url.hash}`,
      });
    };

    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };

    document.addEventListener('click', onClick, true);
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => {
      document.removeEventListener('click', onClick, true);
      window.removeEventListener('beforeunload', onBeforeUnload);
    };
  }, [active]);

  /** Stay on the page; a cancelled back puts the history copy back. */
  const stay = React.useCallback(() => {
    if (pending?.kind === 'back' && activeRef.current && !sentinelRef.current) {
      window.history.pushState(window.history.state, '', window.location.href);
      sentinelRef.current = true;
    }
    setPending(null);
  }, [pending]);

  /** Go where the user was heading, without asking again. */
  const leave = React.useCallback(
    (target: LeaveTarget) => {
      activeRef.current = false;
      setPending(null);
      if (target.kind === 'link') router.push(target.href);
      else window.history.back();
    },
    [router]
  );

  return { pending, stay, leave };
}
