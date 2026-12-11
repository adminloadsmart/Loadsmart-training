'use client';

import { ChevronLeft } from 'lucide-react';

import { CommonButton } from '@/components/admin/ui/CommonButton';
import { DeskProfileCard } from '@/components/view/NavSection/DeskProfileCard';
import { NavigationList } from '@/components/view/NavSection/NavigationList';
import { CONSOLE_ACCESS } from '@/data/auth/teams';
import { DEFAULT_DATE_RANGE } from '@/data/common/admin-ui';
import { SIDEBAR_TOGGLE_LABELS } from '@/data/common/nav-links';
import { useConsoleAccess } from '@/hooks/useConsoleAccess';
import { useOrganisationApps } from '@/hooks/useOrganisationApps';
import { cn } from '@/lib/utils';
import type { SidebarContentProps } from '@/types/components/layout';

export function SidebarContent({
  onNavigate,
  collapsed,
  onToggleCollapse,
  pinned = !collapsed,
}: SidebarContentProps) {
  const { can } = useConsoleAccess();
  const canSeeVerificationQueue = can(CONSOLE_ACCESS.verificationQueue);
  // Matches the Verification Queue screen's own default window, so the
  // sidebar badge and the "Pending Verification" tab agree on the same count
  // when the screen hasn't been given a different range yet.
  const { apps } = useOrganisationApps(
    DEFAULT_DATE_RANGE,
    '',
    !canSeeVerificationQueue
  );

  return (
    <>
      {onToggleCollapse && (
        <CommonButton
          type="button"
          variant="ghost"
          size="icon"
          onClick={onToggleCollapse}
          data-sidebar-toggle=""
          aria-label={
            pinned ? SIDEBAR_TOGGLE_LABELS.collapse : SIDEBAR_TOGGLE_LABELS.pin
          }
          aria-pressed={pinned}
          title={
            pinned ? SIDEBAR_TOGGLE_LABELS.collapse : SIDEBAR_TOGGLE_LABELS.pin
          }
          label={
            <ChevronLeft
              className={cn(
                'transition-transform duration-[400ms] ease-out',
                !pinned && 'rotate-180'
              )}
              strokeWidth={2}
            />
          }
          className="absolute right-0 top-6 z-10 size-6 translate-x-1/2 rounded-full border border-border bg-surface text-muted-foreground shadow-sm hover:bg-muted hover:text-foreground"
        />
      )}

      <div
        className={cn(
          'px-5 pb-3 pt-5',
          collapsed && 'flex justify-center px-0'
        )}
      >
        <div
          className={cn(
            'relative h-7 overflow-hidden transition-[width] duration-300 ease-out',
            collapsed ? 'w-7' : 'w-[132px]'
          )}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- static vector logo, raster optimization doesn't apply */}
          <img
            src="/logo/LoadSmart Icon_SVG.svg"
            alt="Loadsmart"
            className={cn(
              'absolute inset-0 block h-7 w-7 object-contain object-left transition-all duration-300 ease-out',
              collapsed
                ? 'scale-100 opacity-100'
                : 'pointer-events-none scale-95 opacity-0'
            )}
          />
          {/* eslint-disable-next-line @next/next/no-img-element -- static vector logo, raster optimization doesn't apply */}
          <img
            src="/logo/LoadSmart Coloured_SVG.svg"
            alt="Loadsmart"
            className={cn(
              'absolute inset-0 block h-7 w-full object-contain object-left transition-all duration-300 ease-out',
              collapsed
                ? 'pointer-events-none scale-95 opacity-0'
                : 'scale-100 opacity-100'
            )}
          />
        </div>
      </div>

      {/* Only the profile card and menu scroll — logo and footer stay put, so
          a long team menu never pushes items out of reach. */}
      <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden pt-1 [scrollbar-color:hsl(var(--sidebar-border))_transparent] [scrollbar-width:thin]">
        <DeskProfileCard collapsed={collapsed} />
        <NavigationList
          applications={apps}
          onNavigate={onNavigate}
          collapsed={collapsed}
        />
      </div>

      <div
        className={cn(
          'shrink-0 overflow-hidden border-t border-sidebar-border px-5 py-3.5 transition-all duration-300 ease-out',
          collapsed && 'flex justify-center px-2'
        )}
      >
        <p
          className={cn(
            'flex items-center gap-1.5 overflow-hidden whitespace-nowrap text-[12px] font-medium leading-4 text-sidebar-muted transition-all duration-300 ease-out',
            collapsed
              ? 'max-h-0 max-w-0 translate-x-2 opacity-0'
              : 'max-h-16 max-w-[232px] translate-x-0 opacity-100'
          )}
        >
          <span aria-hidden>🇮🇳</span>
          Made in India · Loadsmart
        </p>
      </div>
    </>
  );
}
