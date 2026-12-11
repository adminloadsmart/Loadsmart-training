import type * as React from 'react';

export type ApplicationLogoProps = {
  className?: string;
  label?: string;
  showBackground?: boolean;
};

export type Notification = {
  id: number;
  title: string;
  body: string;
  time: string;
  read: boolean;
};

export type SidebarContentProps = {
  onNavigate?: () => void;
  collapsed?: boolean;
  /** Pinned open (vs. opening on hover); drives the arrow's label and direction. */
  pinned?: boolean;
  onToggleCollapse?: () => void;
};

export type StoreProviderProps = {
  children: React.ReactNode;
};

export type ConsoleLayoutProps = {
  children: React.ReactNode;
};
