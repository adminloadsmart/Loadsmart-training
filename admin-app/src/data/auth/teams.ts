import { AUTH_ROLES, type AuthRole } from '@/data/auth/roles';

// The console's teams (load-module spec, "Admin console · roles and shared
// rules"). Each user belongs to exactly one team and the team decides what
// they see. `sales` is not a console team — it keeps its existing seat.
export const CONSOLE_TEAMS = {
  approval: 'approval',
  placement: 'placement',
  tracking: 'tracking',
  payables: 'payables',
  receivables: 'receivables',
  cs: 'cs',
  superAdmin: 'super_admin',
  sales: 'sales',
} as const;

export type ConsoleTeam = (typeof CONSOLE_TEAMS)[keyof typeof CONSOLE_TEAMS];

// Every screen (or screen-to-be) a team can be granted. One key per sidebar
// item; `console` is the shell itself.
export const CONSOLE_ACCESS = {
  console: 'console',
  analytics: 'analytics',
  allLoads: 'allLoads',
  liveMap: 'liveMap',
  verificationQueue: 'verificationQueue',
  postLoad: 'postLoad',
  shippers: 'shippers',
  fleetOwners: 'fleetOwners',
  brokers: 'brokers',
  drivers: 'drivers',
  placementLoads: 'placementLoads',
  trackingLoads: 'trackingLoads',
  trackingDocuments: 'trackingDocuments',
  receivables: 'receivables',
  payables: 'payables',
  originalPod: 'originalPod',
  approvals: 'approvals',
  masters: 'masters',
  teamMembers: 'teamMembers',
  settings: 'settings',
  referralCodes: 'referralCodes',
  blacklist: 'blacklist',
} as const;

export type ConsoleAccessKey =
  (typeof CONSOLE_ACCESS)[keyof typeof CONSOLE_ACCESS];

const A = CONSOLE_ACCESS;

// Rules for every team (call with Umar): All Loads is read-only for every
// team except Placement, which only sees its own queue (without bids, with
// bids, placed, my loads, pickup today, memo sent/confirmed — nothing else);
// Masters, Analytics, Approvals, Settings and Team Members are Super Admin
// only. CS is on hold for this build, so it gets All Loads only.
export const TEAM_ACCESS: Record<ConsoleTeam, readonly ConsoleAccessKey[]> = {
  approval: [
    A.console,
    A.allLoads,
    A.verificationQueue,
    A.postLoad,
    A.shippers,
    A.fleetOwners,
    A.brokers,
    A.drivers,
  ],
  placement: [A.console, A.placementLoads],
  tracking: [
    A.console,
    A.allLoads,
    A.trackingLoads,
    A.liveMap,
    A.trackingDocuments,
  ],
  receivables: [A.console, A.allLoads, A.receivables],
  payables: [A.console, A.allLoads, A.payables, A.originalPod],
  cs: [A.console, A.allLoads],
  super_admin: Object.values(CONSOLE_ACCESS),
  sales: [A.console, A.analytics, A.referralCodes],
};

// Backend team permissions (Loadsmart-V2-Backend
// src/shared/constants/permissions.ts) → console team. First match wins, so
// a seat carrying several keeps the order below.
export const TEAM_PERMISSIONS: readonly [string, ConsoleTeam][] = [
  ['loadsmart.approval', CONSOLE_TEAMS.approval],
  ['loadsmart.verification', CONSOLE_TEAMS.approval],
  ['loadsmart.placement', CONSOLE_TEAMS.placement],
  ['loadsmart.tracking', CONSOLE_TEAMS.tracking],
  ['loadsmart.pod', CONSOLE_TEAMS.payables],
  ['loadsmart.receivables', CONSOLE_TEAMS.receivables],
  ['loadsmart.cs', CONSOLE_TEAMS.cs],
];

// The seat's role decides its team. ls_admin is the backend's "Admin" team
// (the design's Super Admin); pre-teams seats map onto the closest team.
export const ROLE_TEAM: Record<AuthRole, ConsoleTeam> = {
  [AUTH_ROLES.platformAdmin]: CONSOLE_TEAMS.superAdmin,
  [AUTH_ROLES.lsAdmin]: CONSOLE_TEAMS.superAdmin,
  [AUTH_ROLES.lsApproval]: CONSOLE_TEAMS.approval,
  [AUTH_ROLES.lsPlacement]: CONSOLE_TEAMS.placement,
  [AUTH_ROLES.lsTracking]: CONSOLE_TEAMS.tracking,
  [AUTH_ROLES.lsCs]: CONSOLE_TEAMS.cs,
  [AUTH_ROLES.lsReceivables]: CONSOLE_TEAMS.receivables,
  [AUTH_ROLES.lsPayables]: CONSOLE_TEAMS.payables,
  [AUTH_ROLES.onlineKycDesk]: CONSOLE_TEAMS.approval,
  [AUTH_ROLES.offlineKycDesk]: CONSOLE_TEAMS.approval,
  [AUTH_ROLES.loadConsole]: CONSOLE_TEAMS.placement,
  [AUTH_ROLES.sales]: CONSOLE_TEAMS.sales,
};

// Where each team lands after login / on `/`, and where a seat is sent when
// it opens a screen its team can't see: the first item of its sidebar
// (NAV_BY_TEAM in src/data/common/nav-links.ts).
export const TEAM_HOME_ROUTE: Record<ConsoleTeam, string> = {
  approval: '/verification-queue',
  placement: '/placement',
  tracking: '/tracking',
  receivables: '/receivables',
  payables: '/payables',
  cs: '/all-loads',
  super_admin: '/overview',
  sales: '/overview',
};

// Placement works from one Loads screen only; these are its sections, in
// work order. Shipper confirmed is Placement's last stage.
export const PLACEMENT_LOAD_SECTIONS = [
  { id: 'bids-sent', label: 'Bids Sent' },
  { id: 'without-bids', label: 'Without Bids' },
  { id: 'approved', label: 'Approved (Placed)' },
  { id: 'my-loads', label: 'My Loads' },
  { id: 'pickup-today', label: 'Pickup Today' },
  { id: 'memo-sent', label: 'Memo Sent' },
  { id: 'shipper-confirmed', label: 'Shipper Confirmed' },
] as const;
