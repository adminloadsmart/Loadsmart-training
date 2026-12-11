'use client';

import * as React from 'react';
import { usePathname } from 'next/navigation';
import { Menu } from 'lucide-react';

import { RoleGuard } from '@/components/auth/guards/RoleGuard';
import { StaffAlertsBell } from '@/components/placement/alerts/StaffAlertsBell';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from '@/components/admin/ui/Sheet';
import { ProfileMenu } from '@/components/view/NavSection/ProfileMenu';
import { SidebarContent } from '@/components/view/NavSection/SidebarContent';
import { CONSOLE_ACCESS } from '@/data/auth/teams';
import { CONSOLE_ROLE } from '@/data/common/nav-links';
import { ALL_LOADS_PAGE } from '@/data/all-loads-content';
import { BLACKLIST_PAGE } from '@/data/blacklist-content';
import { POST_AS_SHIPPER_PAGE } from '@/data/post-as-shipper-content';
import { ANALYTICS_PAGE } from '@/data/analytics-content';
import { findComingSoonScreen } from '@/data/coming-soon-screens';
import { SETTINGS_PAGE } from '@/data/settings-data';
import { TRACKING_PAGE } from '@/data/tracking-content';
import { PAYABLES_PAGE } from '@/data/payables-data';
import { useGetApLoadQuery } from '@/store/api/payablesApi';
import { RECEIVABLES_PAGE } from '@/data/receivables-data';
import { getAuthUserDisplayName } from '@/lib/auth/user';
import { cn } from '@/lib/utils';
import { useGetCurrentUserQuery } from '@/store/api/authApi';
import { useAppSelector } from '@/store/hooks';
import type { ConsoleLayoutProps } from '@/types/components/layout';

function usePageMeta(pathname: string) {
  // A Payables load's page shows its LR and route, as in the design.
  const apLoadId = pathname.startsWith('/payables/')
    ? decodeURIComponent(pathname.split('/')[2] ?? '')
    : '';
  const { currentData: apLoad } = useGetApLoadQuery(apLoadId, {
    skip: !apLoadId,
  });
  const comingSoon = findComingSoonScreen(pathname);
  if (comingSoon) {
    return {
      title: comingSoon.title,
      subtitle: `${CONSOLE_ROLE.role} · ${comingSoon.crumb}`,
    };
  }
  if (pathname === '/blacklist') {
    return {
      title: BLACKLIST_PAGE.title,
      subtitle: `${CONSOLE_ROLE.role} · ${BLACKLIST_PAGE.crumb}`,
    };
  }
  if (pathname === '/all-loads') {
    return {
      title: ALL_LOADS_PAGE.title,
      subtitle: `${CONSOLE_ROLE.role} · ${ALL_LOADS_PAGE.crumb}`,
    };
  }
  if (pathname === '/tracking') {
    return {
      title: TRACKING_PAGE.title,
      subtitle: `${CONSOLE_ROLE.role} · ${TRACKING_PAGE.crumb}`,
    };
  }
  if (pathname === '/placement') {
    return { title: 'Placement', subtitle: 'ADM-PLC-001 · work queue' };
  }
  if (pathname.startsWith('/placement/')) {
    return { title: 'Placement', subtitle: 'ADM-PLC-010 · load page' };
  }
  if (pathname.startsWith('/tracking/')) {
    return {
      title: pathname.endsWith('/edit') ? 'Edit Load' : 'Load Detail',
      subtitle: `${CONSOLE_ROLE.role} · Tracking desk`,
    };
  }
  if (pathname.startsWith('/receivables')) {
    return {
      title: RECEIVABLES_PAGE.title,
      subtitle: `${CONSOLE_ROLE.role} · Advances and balances to collect`,
    };
  }
  if (pathname.startsWith('/payables')) {
    if (apLoad) {
      const { load, shipperName, route } = apLoad;
      return {
        title: load.lrNumber ?? load.code,
        subtitle: `${load.code} · ${shipperName ?? '—'} · ${route.from ?? '—'} → ${route.to ?? '—'}`,
      };
    }
    return {
      title: PAYABLES_PAGE.nav,
      subtitle: 'Carrier balance, from the POD image to the last payment',
    };
  }
  if (pathname === '/shippers') {
    return {
      title: 'Shippers',
      subtitle:
        'Companies that post loads · Verified via GST & PAN at onboarding',
    };
  }
  if (pathname.startsWith('/shippers/')) {
    return {
      title: 'Shippers',
      subtitle: `${CONSOLE_ROLE.role} · Shipper account`,
    };
  }
  if (pathname.startsWith('/fleet-owners')) {
    return {
      title: 'Fleet Owners',
      subtitle:
        pathname === '/fleet-owners'
          ? 'Carriers who own trucks · Verified via Vahan & Sarathi daily'
          : `${CONSOLE_ROLE.role} · Fleet owner account`,
    };
  }
  if (pathname.startsWith('/brokers')) {
    return {
      title: 'Brokers',
      subtitle:
        pathname === '/brokers'
          ? 'Carriers who source trucks from others · Escalation contact on loads they place'
          : `${CONSOLE_ROLE.role} · Broker account`,
    };
  }
  if (pathname.startsWith('/drivers')) {
    return {
      title: 'Drivers',
      subtitle:
        pathname === '/drivers'
          ? 'Drivers brokers put on Loadsmart loads · Licence checked on Sarathi'
          : `${CONSOLE_ROLE.role} · Driver`,
    };
  }
  if (pathname === '/post-as-shipper') {
    return {
      title: POST_AS_SHIPPER_PAGE.title,
      subtitle: `${CONSOLE_ROLE.role} · ${POST_AS_SHIPPER_PAGE.crumb}`,
    };
  }
  if (pathname.startsWith('/verification-queue/')) {
    return {
      title: 'Review Application',
      subtitle: `${CONSOLE_ROLE.role} · Verification queue`,
    };
  }
  if (pathname === '/verification-queue') {
    return {
      title: 'Verification Queue',
      subtitle: `${CONSOLE_ROLE.role} · Applications waiting on the verification desk`,
    };
  }
  if (pathname === '/employees/new') {
    return {
      title: 'Add Team Member',
      subtitle: `${CONSOLE_ROLE.role} · Loadsmart employees`,
    };
  }
  if (pathname.endsWith('/edit') && pathname.startsWith('/employees/')) {
    return {
      title: 'Edit Employee',
      subtitle: `${CONSOLE_ROLE.role} · Loadsmart employees`,
    };
  }
  if (pathname === '/employees') {
    return {
      title: 'Team Members',
      subtitle: `${CONSOLE_ROLE.role} · Hire by role — the role defines the access for every seat`,
    };
  }
  if (pathname === '/settings') {
    return {
      title: SETTINGS_PAGE.title,
      subtitle: `${CONSOLE_ROLE.role} · ${SETTINGS_PAGE.crumb}`,
    };
  }
  if (pathname === '/referral-codes') {
    return {
      title: 'Referral Code Master',
      subtitle: `${CONSOLE_ROLE.role} · Every code belongs to a salesperson, issued when they are hired`,
    };
  }
  if (pathname === '/profile') {
    return {
      title: 'My Profile',
      subtitle: `${CONSOLE_ROLE.role} · Manage your personal information and profile photo`,
    };
  }
  if (pathname === '/profile/change-password') {
    return {
      title: 'Change Password',
      subtitle: `${CONSOLE_ROLE.role} · Update your password to keep your account secure`,
    };
  }
  return {
    title: ANALYTICS_PAGE.title,
    subtitle: `${CONSOLE_ROLE.role} · ${ANALYTICS_PAGE.crumb}`,
  };
}

export default function ConsoleLayout({ children }: ConsoleLayoutProps) {
  const pathname = usePathname().replace(/(.)\/$/, '$1');
  const isPayablesRoute = pathname.startsWith('/payables');
  const user = useAppSelector((state) => state.auth.user);
  const isAuthenticated = useAppSelector((state) => state.auth.isAuthenticated);
  const { data: currentUser } = useGetCurrentUserQuery(undefined, {
    skip: !isAuthenticated,
  });
  const displayName =
    currentUser?.fullName?.trim() || getAuthUserDisplayName(user);
  const [navOpen, setNavOpen] = React.useState(false);
  // Desktop sidebar (same as the shipper app): starts pinned open. The arrow
  // unpins it — then it opens while hovered — or pins it again. Either way the
  // page resizes to the width the sidebar leaves free.
  const [isSidebarPinned, setIsSidebarPinned] = React.useState(true);
  const [isSidebarHovered, setIsSidebarHovered] = React.useState(false);
  const isSidebarExpanded = isSidebarPinned || isSidebarHovered;

  const { title, subtitle } = usePageMeta(pathname);

  React.useEffect(() => {
    if (!isPayablesRoute) return;

    const scrollRoots = [document.documentElement, document.body];
    const changedRoots = scrollRoots.filter(
      (root) => !root.classList.contains('no-scrollbar')
    );
    changedRoots.forEach((root) => root.classList.add('no-scrollbar'));

    return () => {
      changedRoots.forEach((root) => root.classList.remove('no-scrollbar'));
    };
  }, [isPayablesRoute]);

  return (
    <RoleGuard access={CONSOLE_ACCESS.console}>
      <div className="flex h-full w-full bg-background overflow-hidden">
        {/* Reserves the sidebar's width in the row so the content next to it doesn't sit under
            it — the sidebar itself is rendered `fixed` below, pinned to the viewport, not this
            row, so it can never be carried off by a page's own scroll. */}
        <div
          aria-hidden
          className={cn(
            'hidden h-full shrink-0 transition-[width] duration-[400ms] ease-out lg:block',
            isSidebarExpanded ? 'w-[272px]' : 'w-[84px]'
          )}
        />
        <aside
          // Hover-to-open ignores the arrow: it pokes out past the edge, and
          // pointing at it shouldn't pop the sidebar open. mouseover (not
          // mouseenter) so moving on from the arrow into the sidebar still opens it.
          onMouseOver={(event) => {
            if ((event.target as HTMLElement).closest('[data-sidebar-toggle]'))
              return;
            setIsSidebarHovered(true);
          }}
          onMouseLeave={() => setIsSidebarHovered(false)}
          className={cn(
            // `fixed` to the viewport (not a flex sibling sized by the row) so no page's content
            // can ever drag it along in a scroll — it simply can't move.
            'fixed inset-y-0 left-0 z-20 hidden flex-col border-r border-sidebar-border bg-sidebar-gradient text-sidebar-foreground transition-[width] duration-[400ms] ease-out lg:flex',
            isSidebarExpanded ? 'w-[272px]' : 'w-[84px]'
          )}
        >
          <SidebarContent
            collapsed={!isSidebarExpanded}
            pinned={isSidebarPinned}
            onToggleCollapse={() => {
              // Unpinning collapses straight away rather than waiting for the
              // pointer to leave.
              if (isSidebarPinned) setIsSidebarHovered(false);
              setIsSidebarPinned((prev) => !prev);
            }}
          />
        </aside>

        <Sheet open={navOpen} onOpenChange={setNavOpen}>
          <SheetContent
            side="left"
            className="flex w-[272px] flex-col border-sidebar-border bg-sidebar-gradient text-sidebar-foreground lg:hidden"
          >
            <SheetTitle className="sr-only">Navigation</SheetTitle>
            <SheetDescription className="sr-only">
              Loadsmart Admin Console Menu
            </SheetDescription>
            <SidebarContent onNavigate={() => setNavOpen(false)} />
          </SheetContent>
        </Sheet>

        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <header className="flex shrink-0 items-center gap-2.5 border-b border-border bg-card px-3.5 py-2 sm:gap-3 sm:px-6 sm:py-2.5">
            <button
              type="button"
              aria-label="Open navigation"
              onClick={() => setNavOpen(true)}
              className="rounded-lg border border-border p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground lg:hidden"
            >
              <Menu className="h-[18px] w-[18px]" />
            </button>

            <div className="min-w-0 flex-1">
              <h2 className="truncate font-poppins text-[15px] font-bold tracking-tight text-foreground sm:text-[19px]">
                {title}
              </h2>
              <p className="mt-0.5 truncate text-[11px] text-muted-foreground sm:text-[12.5px]">
                {subtitle}
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-2 sm:gap-3">
              <span
                className="max-w-[96px] truncate text-[12px] font-semibold text-foreground sm:max-w-[180px] sm:text-[13px]"
                title={displayName}
              >
                {displayName}
              </span>
              {/* Placement console v2: the staff inbox behind the bell (ADM-PLC-002). */}
              <StaffAlertsBell />
              <ProfileMenu />
            </div>
          </header>

          <main
            className={cn(
              'flex min-h-0 flex-1 flex-col overflow-y-auto px-4 py-4 sm:px-6 sm:py-6',
              isPayablesRoute && 'no-scrollbar'
            )}
          >
            {children}
          </main>
        </div>
      </div>
    </RoleGuard>
  );
}
