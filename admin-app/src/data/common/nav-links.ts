import {
  Ban,
  BadgeCheck,
  Building2,
  ClipboardList,
  IdCard,
  FileText,
  Handshake,
  Headset,
  LayoutDashboard,
  LocateFixed,
  Map,
  PackagePlus,
  ReceiptIndianRupee,
  Settings,
  ShieldCheck,
  Stamp,
  Truck,
  Users,
  Wallet,
} from 'lucide-react';

import {
  CONSOLE_ACCESS as A,
  CONSOLE_TEAMS,
  type ConsoleTeam,
} from '@/data/auth/teams';
import { COMING_SOON_SCREENS as S } from '@/data/coming-soon-screens';
import { openApplications } from '@/data/online-kyc-desk-data';
import type { NavGroup, NavItem } from '@/types/common';
import { EmployeesIcon } from '@/components/icons/EmployeesIcon';
import { ReferralCodesIcon } from '@/components/icons/ReferralCodesIcon';

export const NAV_ICONS = {
  dash: LayoutDashboard,
  desk: ShieldCheck,
  ref: ReferralCodesIcon,
  employees: EmployeesIcon,
  load: Truck,
  tracking: LocateFixed,
  map: Map,
  post: PackagePlus,
  queue: ClipboardList,
  docs: FileText,
  receivable: ReceiptIndianRupee,
  payable: Wallet,
  pod: Stamp,
  approve: BadgeCheck,
  support: Headset,
  shipper: Building2,
  fleet: Users,
  broker: Handshake,
  driver: IdCard,
  settings: Settings,
  blacklist: Ban,
  classic: ClipboardList,
} as const;

export const CONSOLE_ROLE = {
  name: 'Loadsmart Operations',
  role: 'Loadsmart Admin Console',
  initials: 'LO',
} as const;

// ── Items (labels as in the design, ADMIN · Variant B) ─────────────────────
// Screens not built yet link to a placeholder page (src/data/coming-soon-screens.ts).

const ALL_LOADS: NavItem = {
  id: 'loadboard',
  label: 'All Loads',
  icon: 'load',
  href: '/all-loads',
  access: A.allLoads,
};

const APPROVAL_INBOX: NavItem = {
  id: 'vqueue',
  label: 'Approval Inbox',
  icon: 'desk',
  href: '/verification-queue',
  // Same "open" definition as the Overview gauge and queue card (pending +
  // partial), so the badge never drifts from what those show.
  badge: (applications) => openApplications(applications).length,
  access: A.verificationQueue,
};

const item = (
  id: string,
  label: string,
  icon: NavItem['icon'],
  access: NavItem['access'],
  href?: string
): NavItem => ({ id, label, icon, access, href });

// ── Per seat ───────────────────────────────────────────────────────────────
// Every team gets All Loads (read only); Masters are Super Admin only; CS is
// on hold for this build, so Support has All Loads alone.

const SUPER_ADMIN_NAV: NavGroup[] = [
  {
    group: 'Workspace',
    items: [
      item('adash', 'Analytics', 'dash', A.analytics, '/overview'),
      // Super Admin's one approvals entry: the Approval team's inbox (same
      // route and open-count badge), so Teams doesn't repeat it.
      {
        ...APPROVAL_INBOX,
        id: 'approvals',
        label: 'Approvals',
        icon: 'approve',
      },
      ALL_LOADS,
    ],
  },
  {
    group: 'Teams',
    items: [
      item(
        'team-placement',
        'Placement',
        'queue',
        A.placementLoads,
        '/placement'
      ),
      item(
        'team-tracking',
        'Tracking',
        'tracking',
        A.trackingLoads,
        '/tracking'
      ),
      item('team-support', 'Support', 'support', A.allLoads, S.support.href),
      item(
        'team-receivables',
        'Receivables',
        'receivable',
        A.receivables,
        '/receivables'
      ),
      item('team-payables', 'Payables', 'payable', A.payables, '/payables'),
    ],
  },
  {
    group: 'Masters',
    items: [
      item('m-shippers', 'Shippers', 'shipper', A.shippers, '/shippers'),
      item('m-fleet', 'Fleet Owners', 'fleet', A.fleetOwners, '/fleet-owners'),
      item('m-brokers', 'Brokers', 'broker', A.brokers, '/brokers'),
      item('m-drivers', 'Drivers', 'driver', A.drivers, '/drivers'),
    ],
  },
  {
    group: 'Admin',
    items: [
      item('team', 'Team Members', 'employees', A.teamMembers, '/employees'),
      item('blacklist', 'Blacklist', 'blacklist', A.blacklist, '/blacklist'),
      item('settings', 'Settings', 'settings', A.settings, '/settings'),
      item(
        'refmaster',
        'Referral Codes',
        'ref',
        A.referralCodes,
        '/referral-codes'
      ),
    ],
  },
];

const work = (items: NavItem[]): NavGroup[] => [{ group: 'Work', items }];

// Training build: Super Admin sees only the screens being trained on.
const TRAINING_SA_NAV: NavGroup[] = [
  {
    group: 'Workspace',
    items: [
      item('adash', 'Analytics', 'dash', A.analytics, '/overview'),
      ALL_LOADS,
      item('postload', 'Post a Load', 'post', A.postLoad, '/post-as-shipper'),
    ],
  },
  {
    group: 'Teams',
    items: [
      item('team-placement', 'Placement', 'queue', A.placementLoads, '/placement'),
      item('team-tracking', 'Tracking', 'tracking', A.trackingLoads, '/tracking'),
      item('team-payables', 'Payables', 'payable', A.payables, '/payables'),
      item('team-receivables', 'Receivables', 'receivable', A.receivables, '/receivables'),
    ],
  },
  {
    group: 'Admin',
    items: [
      item('team', 'Team Members', 'employees', A.teamMembers, '/employees'),
      item('blacklist', 'Blacklist', 'blacklist', A.blacklist, '/blacklist'),
    ],
  },
];

// Screens switched on in this training build (all when unset).
const READY = (process.env.NEXT_PUBLIC_TRAINING_READY ?? '').split(',').filter(Boolean);
const trainingNav = TRAINING_SA_NAV.map((g) => ({
  ...g,
  items: READY.length ? g.items.filter((i) => READY.includes(i.id)) : g.items,
})).filter((g) => g.items.length);

export const NAV_BY_TEAM: Record<ConsoleTeam, NavGroup[]> = {
  [CONSOLE_TEAMS.superAdmin]:
    process.env.NEXT_PUBLIC_TRAINING === '1' ? trainingNav : SUPER_ADMIN_NAV,
  [CONSOLE_TEAMS.approval]: [
    ...work([
      APPROVAL_INBOX,
      item(
        'postload',
        'Post as Shipper',
        'post',
        A.postLoad,
        '/post-as-shipper'
      ),
      ALL_LOADS,
    ]),
    {
      group: 'Masters',
      items: [
        item('shippers', 'Shippers', 'shipper', A.shippers, '/shippers'),
        item(
          'fleet-owners',
          'Fleet Owners',
          'fleet',
          A.fleetOwners,
          '/fleet-owners'
        ),
        item('brokers', 'Brokers', 'broker', A.brokers, '/brokers'),
        item('drivers', 'Drivers', 'driver', A.drivers, '/drivers'),
      ],
    },
  ],
  [CONSOLE_TEAMS.placement]: work([
    item('placement', 'Placement', 'queue', A.placementLoads, '/placement'),
  ]),
  [CONSOLE_TEAMS.tracking]: work([
    item(
      'tracking',
      'Tracking Inbox',
      'tracking',
      A.trackingLoads,
      '/tracking'
    ),
    item('livemap', 'Live Map', 'map', A.liveMap, S.liveMap.href),
    item(
      'trackingdocs',
      'Documents',
      'docs',
      A.trackingDocuments,
      S.trackingDocuments.href
    ),
    ALL_LOADS,
  ]),
  [CONSOLE_TEAMS.receivables]: work([
    item(
      'receivables',
      'Receivables',
      'receivable',
      A.receivables,
      '/receivables'
    ),
    ALL_LOADS,
  ]),
  [CONSOLE_TEAMS.payables]: work([
    item('payables', 'Payables', 'payable', A.payables, '/payables'),
    ALL_LOADS,
  ]),
  [CONSOLE_TEAMS.cs]: work([ALL_LOADS]),
  // Pre-teams sales seats keep their screens until sales moves to mobile web.
  [CONSOLE_TEAMS.sales]: work([
    item('adash', 'Analytics', 'dash', A.analytics, '/overview'),
    item(
      'refmaster',
      'Referral Codes',
      'ref',
      A.referralCodes,
      '/referral-codes'
    ),
  ]),
};

/** The views listed under Receivables, as hash routes on its screen. `pages` are the routes
 *  that keep a view highlighted (a ticket belongs to the queue, a combined invoice to the
 *  invoice tracker); `count` names the number shown beside it. */
export const RECEIVABLES_VIEWS = [
  { view: 'queue', label: 'Queue', pages: ['queue', 't'], count: null },
  {
    view: 'tracker',
    label: 'Invoice tracker',
    pages: ['tracker', 'combined'],
    count: 'readyToInvoice',
  },
  {
    view: 'pod',
    label: 'Original POD tracker',
    pages: ['pod'],
    count: 'originalPod',
  },
  {
    view: 'shippers',
    label: 'Shippers',
    pages: ['shippers', 'shipper'],
    count: null,
  },
] as const;

export const SIDEBAR_TOGGLE_LABELS = {
  collapse: 'Collapse Sidebar',
  pin: 'Keep Sidebar Open',
} as const;

export const DEFAULT_ROUTE = '/all-loads';
