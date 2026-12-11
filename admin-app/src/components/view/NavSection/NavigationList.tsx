'use client';

import { usePathname } from 'next/navigation';

import { NavLink } from '@/components/view/NavSection/NavLink';
import { ReceivablesNav } from '@/components/view/NavSection/ReceivablesNav';
import { NAV_BY_TEAM } from '@/data/common/nav-links';
import { useConsoleAccess } from '@/hooks/useConsoleAccess';
import { cn } from '@/lib/utils';
import type { NavigationListProps } from '@/types/components/navigation';

// A nav item stays highlighted on its own child routes too (e.g.
// /employees/new, /employees/[id]/edit, /verification-queue/[id]) — not
// just an exact pathname match.
const isActiveRoute = (pathname: string, href: string) =>
  pathname === href || pathname.startsWith(`${href}/`);

export function NavigationList({
  applications,
  onNavigate,
  collapsed,
}: NavigationListProps) {
  const pathname = usePathname();
  const { team, can } = useConsoleAccess();

  const visibleGroups = (team ? NAV_BY_TEAM[team] : [])
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => can(item.access)),
    }))
    .filter((group) => group.items.length > 0);

  return (
    <nav className="flex flex-col gap-1 px-3 py-2">
      {visibleGroups.map((group) => (
        <div key={group.group} className="flex flex-col gap-1">
          <span
            className={cn(
              'overflow-hidden px-3 text-[11.5px] font-bold uppercase tracking-[0.14em] text-sidebar-muted transition-all duration-300 ease-out',
              collapsed
                ? 'max-h-0 -translate-x-2 pt-0 pb-0 opacity-0'
                : 'max-h-10 translate-x-0 pb-2 pt-4 opacity-100'
            )}
          >
            {group.group}
          </span>
          {group.items.map((item) =>
            item.href === '/receivables' && pathname === item.href ? (
              <ReceivablesNav
                key={item.id}
                item={item}
                onNavigate={onNavigate}
                collapsed={collapsed}
              />
            ) : (
              <NavLink
                key={item.id}
                item={item}
                active={!!item.href && isActiveRoute(pathname, item.href)}
                disabled={!item.href}
                badge={item.badge?.(applications)}
                onNavigate={onNavigate}
                collapsed={collapsed}
              />
            )
          )}
        </div>
      ))}
    </nav>
  );
}
