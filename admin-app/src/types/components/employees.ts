import type * as React from 'react';

import type {
  Staff,
  StaffRole,
  StaffSalesType,
  StaffSummary,
  StaffTeam,
  StaffTeamRole,
} from '@/types/organisation';
import type { Role } from '@/types/roles';

export type StaffFormValues = {
  fullName: string;
  phoneNumber: string;
  email: string;
  roleId: string;
  coverage: string;
};

export type EmployeeFormProps = {
  roles: Role[];
  submitting: boolean;
  employee?: Staff | null;
  // Restricts role selection to a single role and locks it in — used when
  // arriving from a flow that only makes sense for that role (e.g. "Hire a
  // Salesperson" from Referral Codes).
  lockRole?: StaffRole;
  onCancel: () => void;
  onSave: (values: StaffFormValues) => void;
};

export type SectionCardProps = {
  step: number;
  title: string;
  sub: string;
  required?: boolean;
  children: React.ReactNode;
};

export type EmployeeFormFieldErrors = {
  fullName?: string;
  phoneNumber?: string;
  email?: string;
  roleName?: string;
  coverage?: string;
};

export type EmployeeFormScreenProps = {
  employeeId?: string;
  // ?role=sales on /employees/new locks the role picker to that role — used
  // by "Hire a Salesperson" on Referral Codes so that flow can only create
  // salespeople. Read server-side by the page and passed down as a plain
  // prop, since useSearchParams() would force a Suspense boundary here.
  initialRole?: string;
};

export type EmployeesListProps = {
  // The current server-side page for the active role tab.
  staff: Staff[];
  total: number;
  summary: StaffSummary | undefined;
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  teamFilter: StaffTeam | 'all';
  onTeamFilterChange: (team: StaffTeam | 'all') => void;
  search: string;
  onSearchChange: (value: string) => void;
  isLoading: boolean;
  onHire: () => void;
  onEdit: (employee: Staff) => void;
  onDelete: (employee: Staff) => void;
};

// ── Add Team Member drawer ─────────────────────────────────────────────────

/** The form's Role — the backend's teamRole (job title within the team). */
export type TeamMemberRole = StaffTeamRole;

export type SalesType = StaffSalesType;

/** The ops team a Team member joins; Salesperson/ASM join `sales`, Admin joins `ls_admin`. */
export type TeamMemberTeam = Exclude<StaffTeam, 'ls_admin' | 'sales'>;

export type TeamMemberFormValues = {
  fullName: string;
  employeeId: string;
  /** Set on add (required) or to reset it on edit (blank keeps the current one). */
  password: string;
  mobile: string;
  email: string;
  /** Staff user id, or '' for none. */
  reportsTo: string;
  region: string;
  role: TeamMemberRole;
  salesType: SalesType;
  state: string;
  /** ASM's staff user id (salesperson only). */
  asm: string;
  team: TeamMemberTeam;
};

export type TeamMemberFormErrors = Partial<
  Record<keyof TeamMemberFormValues, string>
>;

/** Opens the drawer prefilled for a specific flow (e.g. Add a Salesperson). */
export type TeamMemberPreset = {
  title: string;
  values: Partial<TeamMemberFormValues>;
  /** Fields shown with their preset value and not editable. */
  locked: ReadonlyArray<keyof TeamMemberFormValues>;
  successDescription?: (name: string, mobile: string) => string;
};

export type AddTeamMemberDrawerProps = {
  open: boolean;
  onClose: () => void;
  preset?: TeamMemberPreset;
  /** Set to edit this member (PATCH) instead of adding one (POST). */
  member?: Staff | null;
};
