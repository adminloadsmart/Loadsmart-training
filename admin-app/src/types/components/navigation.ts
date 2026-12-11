import type { DeskApplication, NavItem } from '@/types/common';

export type NavigationListProps = {
  applications: DeskApplication[];
  onNavigate?: () => void;
  collapsed?: boolean;
};

export type NavLinkProps = {
  item: NavItem;
  active: boolean;
  disabled: boolean;
  badge?: number | undefined;
  onNavigate?: () => void;
  collapsed?: boolean;
};

export type ReceivablesNavProps = Pick<
  NavLinkProps,
  'item' | 'onNavigate' | 'collapsed'
>;
