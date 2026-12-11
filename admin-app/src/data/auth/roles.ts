import type { StaffRole } from '@/types/organisation';

// Every role a signed-in seat can carry: platform_admin (the owner account),
// the backend's staff teams (ls_* and sales — one team per person), and the
// pre-teams seats kept until old accounts are migrated. Screen access is
// decided per team — see TEAM_ACCESS / ROLE_TEAM in src/data/auth/teams.ts.
export const AUTH_ROLES = {
  platformAdmin: 'platform_admin',
  lsAdmin: 'ls_admin',
  lsApproval: 'ls_approval',
  lsPlacement: 'ls_placement',
  lsTracking: 'ls_tracking',
  lsCs: 'ls_cs',
  lsReceivables: 'ls_receivables',
  lsPayables: 'ls_payables',
  sales: 'sales',
  onlineKycDesk: 'online_kyc_desk',
  offlineKycDesk: 'offline_kyc_desk',
  loadConsole: 'load_console',
} as const;

export type AuthRole = StaffRole | 'platform_admin';

export const ALL_AUTH_ROLES: AuthRole[] = Object.values(AUTH_ROLES);
