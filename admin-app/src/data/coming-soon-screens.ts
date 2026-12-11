import { CONSOLE_ACCESS as A, type ConsoleAccessKey } from '@/data/auth/teams';

// Sidebar screens that are enabled but not built yet. Each one opens a
// placeholder page at `href` (guarded by `access`) until its real screen lands.
export type ComingSoonScreen = {
  href: string;
  title: string;
  crumb: string;
  description: string;
  access: ConsoleAccessKey;
};

export const COMING_SOON_SCREENS = {
  placement: {
    href: '/placement',
    title: 'Placement',
    crumb: 'ADM-PLC-001 · work queue',
    description:
      'Bids sent, loads without bids, placed loads and memos will show up here.',
    access: A.placementLoads,
  },
  support: {
    href: '/support',
    title: 'Support',
    crumb: 'Claims and tickets',
    description: 'Claims and tickets are on hold for this build.',
    access: A.allLoads,
  },
  liveMap: {
    href: '/live-map',
    title: 'Live Map',
    crumb: 'Every truck on the road',
    description: 'Live truck locations for loads in transit will show up here.',
    access: A.liveMap,
  },
  trackingDocuments: {
    href: '/tracking-documents',
    title: 'Documents',
    crumb: 'E-LRs, PODs and load papers',
    description: 'Load papers collected by Tracking will show up here.',
    access: A.trackingDocuments,
  },
} as const satisfies Record<string, ComingSoonScreen>;

export type ComingSoonScreenKey = keyof typeof COMING_SOON_SCREENS;

export const findComingSoonScreen = (pathname: string) =>
  Object.values(COMING_SOON_SCREENS).find((screen) => screen.href === pathname);
