import { AUTH_ROLES, type AuthRole } from '@/data/auth/roles';
import type { ConsoleRole } from '@/types/common';

export const CONSOLE_ROLE_TABS: Array<{ id: ConsoleRole; label: string }> = [
  { id: 'super', label: 'Owner View' },
  { id: 'desk', label: 'KYC Desk' },
  { id: 'field', label: 'Field' },
  { id: 'sales', label: 'Sales' },
];

export const DEFAULT_CONSOLE_ROLE: ConsoleRole = 'super';

export const CONSOLE_ROLE_COPY: Record<
  ConsoleRole,
  { crumb: string; rangeTitle: string }
> = {
  super: {
    crumb: 'Customers, Users and What Each of Them is Billed',
    rangeTitle: 'Customers & Billing',
  },
  desk: {
    crumb:
      'Verification Desk View — Queue Focus (Money Analytics Are Super Admin Only)',
    rangeTitle: 'Console Activity',
  },
  field: {
    crumb:
      'Verification Desk View — Queue Focus (Money Analytics Are Super Admin Only)',
    rangeTitle: 'My Visits',
  },
  sales: {
    crumb:
      'Verification Desk View — Queue Focus (Money Analytics Are Super Admin Only)',
    rangeTitle: 'My Referrals',
  },
};

export const FIELD_AGENT_NAME = 'Ravi Kumar';
export const SALES_OWNER_NAME = 'Sameer Shetty';

// Maps the signed-in seat's real role to the overview content it sees.
// online_kyc_desk and offline_kyc_desk get the same desk-focused queue view
// (no "Open queue" button, review stays) per the access spec; load_console
// never reaches /overview at all — it's route-guarded out — so its entry
// here is unreachable and just needs to satisfy the exhaustive Record.
export const AUTH_ROLE_TO_CONSOLE_ROLE: Record<AuthRole, ConsoleRole> = {
  [AUTH_ROLES.platformAdmin]: 'super',
  [AUTH_ROLES.lsAdmin]: 'super',
  [AUTH_ROLES.lsApproval]: 'desk',
  [AUTH_ROLES.lsPlacement]: 'super',
  [AUTH_ROLES.lsTracking]: 'super',
  [AUTH_ROLES.lsCs]: 'super',
  [AUTH_ROLES.lsReceivables]: 'super',
  [AUTH_ROLES.lsPayables]: 'super',
  [AUTH_ROLES.onlineKycDesk]: 'desk',
  [AUTH_ROLES.offlineKycDesk]: 'desk',
  [AUTH_ROLES.sales]: 'sales',
  [AUTH_ROLES.loadConsole]: 'super',
};
