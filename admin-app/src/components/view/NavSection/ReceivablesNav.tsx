'use client';

import * as React from 'react';

import { NavLink } from '@/components/view/NavSection/NavLink';
import { RECEIVABLES_VIEWS } from '@/data/common/nav-links';
import { useReceivablesNavCounts } from '@/hooks/useReceivablesNavCounts';
import { cn } from '@/lib/utils';
import type { ReceivablesNavProps } from '@/types/components/navigation';

const subscribeToHash = (onChange: () => void) => {
  window.addEventListener('hashchange', onChange);
  return () => window.removeEventListener('hashchange', onChange);
};

/** Receivables while its screen is open: the item, and its four views under it. */
export function ReceivablesNav({
  item,
  onNavigate,
  collapsed,
}: ReceivablesNavProps) {
  // The views are hash routes (#tracker, #combined-…), so the links are plain anchors:
  // a router push would change the address without telling the screen.
  const hash = React.useSyncExternalStore(
    subscribeToHash,
    () => window.location.hash,
    () => ''
  );
  const view = hash.slice(1).split('-')[0] || 'queue';
  const counts = useReceivablesNavCounts();
  const current =
    RECEIVABLES_VIEWS.find((entry) =>
      (entry.pages as readonly string[]).includes(view)
    ) ?? RECEIVABLES_VIEWS[0];

  return (
    <>
      <NavLink
        item={{ ...item, href: '#queue' }}
        active
        disabled={false}
        badge={counts.mine}
        onNavigate={onNavigate}
        collapsed={collapsed}
      />
      {collapsed ? null : (
        <ul className="mb-1.5 ml-[30px] flex flex-col gap-px border-l-[1.5px] border-white/10 pl-2">
          {RECEIVABLES_VIEWS.map((entry) => {
            const active = entry === current;
            const count = entry.count ? counts[entry.count] : undefined;
            return (
              <li key={entry.view}>
                <a
                  href={`#${entry.view}`}
                  onClick={onNavigate}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'flex items-center gap-2 whitespace-nowrap rounded-[9px] px-2.5 py-1.5 text-[13px] transition-colors',
                    active
                      ? 'bg-white/10 font-semibold text-white'
                      : 'font-medium text-sidebar-muted hover:bg-white/5'
                  )}
                >
                  {entry.label}
                  {count !== undefined ? (
                    <span className="ml-auto text-[11px] font-bold tabular-nums">
                      {count}
                    </span>
                  ) : null}
                </a>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
