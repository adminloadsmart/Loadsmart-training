'use client';

import Link from 'next/link';

import { NAV_ICONS } from '@/data/common/nav-links';
import { cn } from '@/lib/utils';
import type { NavLinkProps } from '@/types/components/navigation';

export function NavLink({
  item,
  active,
  disabled,
  badge,
  onNavigate,
  collapsed,
}: NavLinkProps) {
  const Icon = NAV_ICONS[item.icon];

  const className = cn(
    'flex w-full items-center gap-3 overflow-hidden rounded-lg px-3 py-2.5 text-left text-[14.5px] font-semibold transition-all duration-300 ease-out',
    collapsed && 'justify-center px-0',
    active
      ? 'bg-sidebar-primary text-sidebar-primary-foreground shadow-sm'
      : 'text-sidebar-muted hover:bg-sidebar-accent hover:text-sidebar-accent-foreground',
    disabled && 'cursor-not-allowed opacity-70'
  );

  const content = (
    <>
      <Icon
        className={cn(
          'shrink-0 transition-all duration-300 ease-out',
          collapsed ? 'h-[21px] w-[21px]' : 'h-[17px] w-[17px]'
        )}
      />
      <span
        className={cn(
          'min-w-0 flex-1 overflow-hidden whitespace-nowrap transition-all duration-300 ease-out',
          collapsed
            ? 'max-w-0 translate-x-2 opacity-0'
            : 'max-w-[180px] translate-x-0 opacity-100'
        )}
      >
        {item.label}
      </span>
      {!collapsed && badge ? (
        <span className="rounded-full bg-sidebar-accent px-2 py-0.5 text-[10.5px] font-bold text-sidebar-accent-foreground">
          {badge}
        </span>
      ) : null}
    </>
  );

  if (!disabled && item.href) {
    // A hash route needs a real anchor, so the screen hears the change.
    const Anchor = item.href.startsWith('#') ? 'a' : Link;
    return (
      <Anchor
        href={item.href}
        onClick={onNavigate}
        aria-current={active ? 'page' : undefined}
        title={collapsed ? item.label : undefined}
        className={className}
      >
        {content}
      </Anchor>
    );
  }

  return (
    <button
      type="button"
      disabled={disabled}
      aria-current={active ? 'page' : undefined}
      title={collapsed ? item.label : undefined}
      className={className}
    >
      {content}
    </button>
  );
}
