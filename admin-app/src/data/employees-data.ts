import { INDIAN_STATE_OPTIONS } from '@/data/common/indian-locations';
import type { PipTone } from '@/types/common';
import type {
  SalesType,
  TeamMemberFormErrors,
  TeamMemberFormValues,
  TeamMemberPreset,
  TeamMemberRole,
  TeamMemberTeam,
} from '@/types/components/employees';
import type {
  CreateTeamMemberBody,
  Staff,
  StaffRole,
  StaffTeam,
} from '@/types/organisation';

export const EMPLOYEES_PAGE_SIZE = 10;

// 10-digit Indian mobile number, matching the phone format used on login
// (auth.validation.ts's PHONE_REGEX) and the field's placeholder.
export const EMPLOYEE_PHONE_REGEX = /^[6-9]\d{9}$/;

// What the phone field keeps as it's typed or pasted into: digits only, at most 10 — a pasted
// "+91 …" or leading "0" is trimmed off so the 10-digit number survives. (The input has no
// maxLength: the browser would cut a pasted "+91 98765 43210" short before this runs.)
export const toMobileDigits = (value: string): string => {
  let digits = value.replace(/\D/g, '');
  if (digits.length > 10 && digits.startsWith('91')) digits = digits.slice(2);
  else if (digits.length > 10 && digits.startsWith('0'))
    digits = digits.slice(1);
  return digits.slice(0, 10);
};

// Letters, spaces, and the odd apostrophe/hyphen/period (O'Brien, Anne-Marie).
export const EMPLOYEE_NAME_REGEX = /^[A-Za-z][A-Za-z\s'.-]{1,49}$/;

// Deliberately simple (not full RFC 5322) — good enough to catch typos
// without rejecting valid real-world addresses.
export const EMPLOYEE_EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Team member employee ID: "LS" + exactly 4 digits (e.g. LS5678) — same rule as the backend.
export const EMPLOYEE_ID_REGEX = /^LS\d{4}$/;

// Place names — letters, spaces, and commas for multi-place coverage
// ("Gujarat, Maharashtra").
export const EMPLOYEE_COVERAGE_REGEX = /^[A-Za-z][A-Za-z\s,.-]{1,99}$/;

// Only these four roles can be handed out through POST /admin/staff —
// platform_admin and org_admin are deliberately excluded server-side.
export const STAFF_ASSIGNABLE_ROLES: StaffRole[] = [
  'sales',
  'online_kyc_desk',
  'offline_kyc_desk',
  'load_console',
];

export const STAFF_ROLE_META: Record<
  StaffRole,
  {
    label: string;
    accentClassName: string;
    valueClassName: string;
    pipTone: PipTone;
  }
> = {
  sales: {
    label: 'Sales',
    accentClassName: 'bg-sky-500',
    valueClassName: 'text-sky-600',
    pipTone: 'blue',
  },
  online_kyc_desk: {
    label: 'Online KYC Desk',
    accentClassName: 'bg-teal-500',
    valueClassName: 'text-teal-600',
    pipTone: 'teal',
  },
  offline_kyc_desk: {
    label: 'Physical KYC — Field',
    accentClassName: 'bg-orange-500',
    valueClassName: 'text-orange-600',
    pipTone: 'orange',
  },
  load_console: {
    label: 'Load Console',
    accentClassName: 'bg-violet-500',
    valueClassName: 'text-violet-600',
    pipTone: 'purple',
  },
  ls_admin: {
    label: 'Admin',
    accentClassName: 'bg-slate-700',
    valueClassName: 'text-slate-700',
    pipTone: 'muted',
  },
  ls_approval: {
    label: 'Approval',
    accentClassName: 'bg-teal-500',
    valueClassName: 'text-teal-600',
    pipTone: 'teal',
  },
  ls_placement: {
    label: 'Placement',
    accentClassName: 'bg-violet-500',
    valueClassName: 'text-violet-600',
    pipTone: 'purple',
  },
  ls_tracking: {
    label: 'Tracking',
    accentClassName: 'bg-blue-500',
    valueClassName: 'text-blue-600',
    pipTone: 'blue',
  },
  ls_cs: {
    label: 'CS',
    accentClassName: 'bg-red-500',
    valueClassName: 'text-red-600',
    pipTone: 'red',
  },
  ls_receivables: {
    label: 'Receivables',
    accentClassName: 'bg-green-500',
    valueClassName: 'text-green-600',
    pipTone: 'green',
  },
  ls_payables: {
    label: 'Payables',
    accentClassName: 'bg-amber-500',
    valueClassName: 'text-amber-600',
    pipTone: 'amber',
  },
};

const UNKNOWN_ROLE_META = {
  label: 'Unknown Team',
  accentClassName: 'bg-muted-foreground',
  valueClassName: 'text-muted-foreground',
  pipTone: 'muted' as PipTone,
};

/** Role display meta that never throws on a role the backend adds before the console does. */
export const getStaffRoleMeta = (role: string) =>
  STAFF_ROLE_META[role as StaffRole] ?? {
    ...UNKNOWN_ROLE_META,
    label: humanizeRole(role),
  };

const humanizeRole = (role: string) =>
  role
    .replace(/^ls_/, '')
    .split('_')
    .filter(Boolean)
    .map((word) => word[0].toUpperCase() + word.slice(1))
    .join(' ') || UNKNOWN_ROLE_META.label;

export const STAFF_ROLE_PICKER_DESCRIPTIONS: Partial<
  Record<StaffRole, string>
> = {
  sales: 'Owns a Referral Code · Signups Attribute to Them',
  online_kyc_desk: 'Judges Documents · Source Verifier · Final Approval',
  offline_kyc_desk: 'Visits Premises · Files the Report · Never Approves',
  load_console: 'Prices Loads · Runs Bidding · Sends Memos',
};

// The team whose members take the online KYC review (backend KYC_REVIEWER_TEAMS). The old
// online_kyc_desk / offline_kyc_desk roles no longer exist.
export const KYC_REVIEWER_TEAM: StaffTeam = 'ls_approval';

// The physical KYC field agent is a Sales team member — a salesperson or an ASM (backend
// PHYSICAL_KYC_AGENT_TEAMS).
export const FIELD_AGENT_TEAM: StaffTeam = 'sales';

// ── Team members (spec M01, design ADMIN-M01) ──────────────────────────────
// Backed by the teams staff API: POST/PATCH /admin/staff, GET /admin/staff,
// GET /admin/staff/teams (roleId per team) and GET /admin/staff/summary.

export const TEAM_MEMBER_LIST_COPY = {
  title: 'Team Members',
  subtitle: 'One team per person. The team decides what they see and do.',
  add: '+ Add Team Member',
  search: 'Search Name, Mobile, Email or Employee ID',
  emptyTitle: 'No Team Members Yet',
  emptyDescription: 'Add someone to see them here.',
  loading: 'Loading Team Members…',
  footnote: 'Deactivating a salesperson asks who takes over their accounts.',
  webLabel: 'Web',
  mobileWebLabel: 'Mobile Web',
  neverActive: 'Never',
  signups: (count: number) => `${count} signups`,
  invited: 'Invited',
  active: 'Active',
  edit: (name: string) => `Edit ${name}`,
  remove: (name: string) => `Delete ${name}`,
} as const;

export const TEAM_FILTER_TABS: ReadonlyArray<{
  id: StaffTeam | 'all';
  label: string;
}> = [
  { id: 'all', label: 'All' },
  { id: 'ls_admin', label: 'Admin' },
  { id: 'ls_approval', label: 'Approval' },
  { id: 'ls_placement', label: 'Placement' },
  { id: 'ls_tracking', label: 'Tracking' },
  { id: 'ls_cs', label: 'CS' },
  { id: 'ls_receivables', label: 'Receivables' },
  { id: 'ls_payables', label: 'Payables' },
  { id: 'sales', label: 'Sales' },
];

export const TEAM_MEMBER_TABLE_HEADERS = [
  'Name',
  'Employee ID',
  'Mobile',
  'Team',
  'Role',
  'Reports To',
  'Works On',
  'Accounts',
  'Status',
  'Last Active',
  'Actions',
];

export const TEAM_MEMBER_TABLE_COLUMN_WIDTHS = [
  '230px',
  '120px',
  '160px',
  '150px',
  '130px',
  '180px',
  '110px',
  '120px',
  '110px',
  '130px',
  '100px',
] as const;

export const TEAM_ROLE_LABELS: Record<TeamMemberRole, string> = {
  admin: 'Admin',
  team_member: 'Team Member',
  salesperson: 'Salesperson',
  asm: 'ASM',
};

export const SALES_TYPE_LABELS: Record<SalesType, string> = {
  shipper_sales: 'Shipper Sales',
  tracker_sales: 'Trucker Sales',
};

export const TEAM_MEMBER_COPY = {
  title: 'Add Team Member',
  editTitle: 'Edit Team Member',
  fullName: 'Full Name',
  fullNamePlaceholder: 'e.g. Asha Rao',
  employeeId: 'Employee ID',
  employeeIdPlaceholder: 'e.g. LS5678',
  password: 'Password',
  passwordPlaceholder: 'Leave empty to generate one',
  passwordHint:
    'Emailed to the work email with the login link. Leave empty and we generate a strong one.',
  showPassword: 'Show Password',
  hidePassword: 'Hide Password',
  resetPassword: 'Reset Password',
  resetTitle: 'Reset Password',
  resetDescription: (name: string, email: string) =>
    `Set a new password for ${name}. It is emailed to ${email || 'their work email'}, and they are signed out everywhere.`,
  resetPasswordLabel: 'New Password',
  resetPasswordHint: 'Leave empty and we generate a strong one.',
  resetConfirm: 'Reset and Email',
  resetting: 'Resetting…',
  resetSuccessTitle: 'Password reset',
  resetSuccessDescription: (email: string | null, generated: boolean) =>
    `${generated ? 'A new password was generated and ' : 'The new password was '}emailed to ${email ?? 'their work email'}.`,
  resetFailedTitle: 'Could not reset the password',
  mobile: 'Mobile',
  mobilePlaceholder: '98765 43210',
  mobileHint: 'Signs in with a one time code or the password',
  email: 'Work Email',
  emailPlaceholder: 'name@loadsmart.in',
  reportsTo: 'Reports To',
  reportsToPlaceholder: 'Select manager',
  noManager: 'No manager',
  region: 'Region',
  regionPlaceholder: 'Select region',
  role: 'Role',
  salesDetails: 'Sales Details · Sales Roles Only',
  salesType: 'Sales Type',
  state: 'State',
  statePlaceholder: 'Select state',
  asm: 'ASM',
  asmPlaceholder: 'Select ASM',
  team: 'Team',
  teamHint: 'One team per person',
  adminNote:
    'Admin approves payments, changes the margin and manages people. Keep it to very few.',
  canDoTitle: (who: string) => `What ${who} Can Do`,
  adminWho: 'an Admin',
  teamWho: (team: string) => `the ${team} Team`,
  salesWho: (salesType: string) => `${salesType}`,
  canDoCount: (allowed: number, total: number, platform: string) =>
    `${allowed} of ${total} · works on ${platform}`,
  web: 'web',
  mobileWeb: 'mobile web',
  cancel: 'Cancel',
  submit: 'Create and Send Invite',
  saveChanges: 'Save Changes',
  submitting: 'Saving…',
  successTitle: 'Invite Sent',
  successDescription: (name: string) =>
    `${name} is added. Their password is emailed to their work email.`,
  updatedTitle: 'Team Member Updated',
  updatedDescription: (name: string) => `${name}'s details are saved.`,
  failedTitle: 'Could Not Save Team Member',
  teamsUnavailable: 'Teams could not be loaded. Try again in a moment.',
} as const;

export const TEAM_MEMBER_ERRORS = {
  fullName: 'Enter a Full Name (Letters Only).',
  employeeIdRequired: 'Enter the Employee ID',
  employeeId: 'Enter an Employee ID as LS + 4 Digits (e.g. LS5678).',
  employeeIdTaken: 'This Employee ID is already used',
  password: 'Enter a Password of 8 to 72 Characters.',
  mobile: 'Enter a Valid 10-Digit Mobile Number.',
  email: 'Enter a Valid Work Email.',
  region: 'Select a Region.',
  state: 'Select a State.',
  asm: 'Select an ASM.',
} as const;

export const TEAM_MEMBER_ROLES = [
  { id: 'team_member', label: TEAM_ROLE_LABELS.team_member },
  { id: 'salesperson', label: TEAM_ROLE_LABELS.salesperson },
  { id: 'asm', label: TEAM_ROLE_LABELS.asm },
  { id: 'admin', label: TEAM_ROLE_LABELS.admin },
] as const satisfies ReadonlyArray<{ id: TeamMemberRole; label: string }>;

export const SALES_ROLES: readonly TeamMemberRole[] = ['salesperson', 'asm'];

export const SALES_TYPES = [
  { id: 'shipper_sales', label: SALES_TYPE_LABELS.shipper_sales },
  { id: 'tracker_sales', label: SALES_TYPE_LABELS.tracker_sales },
] as const satisfies ReadonlyArray<{ id: SalesType; label: string }>;

export const TEAM_MEMBER_TEAMS = [
  { id: 'ls_approval', label: 'Approval' },
  { id: 'ls_placement', label: 'Placement' },
  { id: 'ls_tracking', label: 'Tracking' },
  { id: 'ls_cs', label: 'CS' },
  { id: 'ls_receivables', label: 'Receivables' },
  { id: 'ls_payables', label: 'Payables' },
] as const satisfies ReadonlyArray<{ id: TeamMemberTeam; label: string }>;

const OPS_TEAMS: readonly StaffTeam[] = TEAM_MEMBER_TEAMS.map(
  (team) => team.id
);

// "What … can do", word for word from the design (ADMIN-M01). An Admin can do
// all of it; everyone else gets the lines their team is listed on.
export const TEAM_CAPABILITIES: ReadonlyArray<{
  label: string;
  teams: readonly StaffTeam[];
}> = [
  { label: 'Read any load and its history', teams: OPS_TEAMS },
  {
    label:
      'Review onboarded shippers, fleet owners, brokers, trucks and drivers; add what onboarding does not capture',
    teams: ['ls_approval'],
  },
  {
    label: 'Post a load from inside a shipper’s account',
    teams: ['ls_approval'],
  },
  {
    label: 'Send the requirement to matched brokers, record and negotiate bids',
    teams: ['ls_placement'],
  },
  {
    label:
      'Offer the best bid to the shipper on a call, then send the load memo',
    teams: ['ls_placement'],
  },
  { label: 'Extend a bid window', teams: ['ls_placement'] },
  {
    label:
      'Call the driver and send the consent link, verify loading papers and the POD, make the e-LR, add charges, raise the broker advance',
    teams: ['ls_tracking'],
  },
  { label: 'Update a truck’s location by hand', teams: ['ls_tracking'] },
  { label: 'Handle claims and shipper tickets', teams: ['ls_cs'] },
  {
    label: 'Issue invoices, record shipper receipts',
    teams: ['ls_receivables'],
  },
  {
    label:
      'Record advance UTRs, pay the balance on the original POD, log original PODs',
    teams: ['ls_payables'],
  },
  {
    label: 'See rates and margin',
    teams: ['ls_placement', 'ls_receivables', 'ls_payables'],
  },
  { label: 'See assigned accounts and their live loads', teams: ['sales'] },
  { label: 'Submit shippers or carriers for onboarding', teams: ['sales'] },
  {
    label:
      'Approve broker advances and balances, change settings, manage people',
    teams: [],
  },
];

// Every Indian state and union territory. Free text on the backend, so a
// member saved with an older region (e.g. 'Punjab and Chandigarh') keeps it —
// see getRegionOptions.
export const REGION_OPTIONS = INDIAN_STATE_OPTIONS;

export const getRegionOptions = (current: string) =>
  current && !REGION_OPTIONS.some((option) => option.value === current)
    ? [{ value: current, label: current }, ...REGION_OPTIONS]
    : REGION_OPTIONS;

export const STAFF_PICKER_LIMIT = 100;

export const TEAM_MEMBER_DEFAULTS: TeamMemberFormValues = {
  fullName: '',
  employeeId: '',
  password: '',
  mobile: '',
  email: '',
  reportsTo: '',
  region: '',
  role: 'team_member',
  salesType: 'shipper_sales',
  state: '',
  asm: '',
  team: 'ls_tracking',
};

/** The team a form's Role puts the member in. */
export const teamForMember = (values: TeamMemberFormValues): StaffTeam => {
  if (values.role === 'admin') return 'ls_admin';
  if (SALES_ROLES.includes(values.role)) return 'sales';
  return values.team;
};

/** The backend's password rule (POST /admin/staff, reset-password). */
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 72;

export function validateTeamMember(
  values: TeamMemberFormValues,
  isEdit = false
): TeamMemberFormErrors {
  const errors: TeamMemberFormErrors = {};
  if (!EMPLOYEE_NAME_REGEX.test(values.fullName.trim()))
    errors.fullName = TEAM_MEMBER_ERRORS.fullName;
  if (!values.employeeId.trim())
    errors.employeeId = TEAM_MEMBER_ERRORS.employeeIdRequired;
  else if (!EMPLOYEE_ID_REGEX.test(values.employeeId.trim()))
    errors.employeeId = TEAM_MEMBER_ERRORS.employeeId;
  // Optional when adding (empty = the backend generates one); rules apply only if typed.
  if (
    !isEdit &&
    values.password &&
    (values.password.length < PASSWORD_MIN ||
      values.password.length > PASSWORD_MAX)
  )
    errors.password = TEAM_MEMBER_ERRORS.password;
  if (!EMPLOYEE_PHONE_REGEX.test(values.mobile))
    errors.mobile = TEAM_MEMBER_ERRORS.mobile;
  if (!EMPLOYEE_EMAIL_REGEX.test(values.email.trim()))
    errors.email = TEAM_MEMBER_ERRORS.email;
  if (!values.region) errors.region = TEAM_MEMBER_ERRORS.region;
  if (SALES_ROLES.includes(values.role)) {
    if (!values.state) errors.state = TEAM_MEMBER_ERRORS.state;
    if (values.role === 'salesperson' && !values.asm)
      errors.asm = TEAM_MEMBER_ERRORS.asm;
  }
  return errors;
}

/** POST /admin/staff body for the form; `roleId` is the team's id from /admin/staff/teams. */
export function toTeamMemberBody(
  values: TeamMemberFormValues,
  roleId: string
): CreateTeamMemberBody {
  const isSales = SALES_ROLES.includes(values.role);
  return {
    fullName: values.fullName.trim(),
    employeeId: values.employeeId.trim(),
    ...(values.password ? { password: values.password } : {}),
    phoneNumber: values.mobile,
    email: values.email.trim(),
    roleId,
    teamRole: values.role,
    reportsToUserId: values.reportsTo || null,
    region: values.region,
    ...(isSales
      ? {
          sales: {
            salesType: values.salesType,
            state: values.state,
            asmUserId: values.role === 'salesperson' ? values.asm : null,
          },
        }
      : {}),
  };
}

/** The form values for an existing member (edit mode). */
export function teamMemberToFormValues(member: Staff): TeamMemberFormValues {
  const team = member.team ?? member.role;
  return {
    ...TEAM_MEMBER_DEFAULTS,
    fullName: member.fullName,
    employeeId: member.employeeId ?? '',
    mobile: member.phoneNumber,
    email: member.email ?? '',
    reportsTo: member.reportsTo?.id ?? '',
    region: member.region ?? member.coverage ?? '',
    role:
      member.teamRole ??
      (team === 'ls_admin'
        ? 'admin'
        : team === 'sales'
          ? 'salesperson'
          : 'team_member'),
    salesType: member.sales?.salesType ?? TEAM_MEMBER_DEFAULTS.salesType,
    state: member.sales?.state ?? '',
    asm: member.sales?.asm?.id ?? '',
    team: OPS_TEAMS.includes(team as StaffTeam)
      ? (team as TeamMemberTeam)
      : TEAM_MEMBER_DEFAULTS.team,
  };
}

// Referral Codes → "Add a Salesperson": the same drawer, already set up as a
// shipper salesperson. Their referral code is generated with the seat.
export const SALESPERSON_PRESET: TeamMemberPreset = {
  title: 'Add a Salesperson',
  values: { role: 'salesperson', salesType: 'shipper_sales' },
  locked: ['role'],
  successDescription: (name) =>
    `${name} is added with a referral code. Their password is emailed to their work email.`,
};
