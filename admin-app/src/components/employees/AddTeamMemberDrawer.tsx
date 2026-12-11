'use client';

import * as React from 'react';
import { Check, Minus } from 'lucide-react';
import { toast } from 'sonner';

import { CommonButton } from '@/components/admin/ui/CommonButton';
import { CommonDropdown } from '@/components/admin/ui/CommonDropdown';
import { CommonInputText } from '@/components/admin/ui/CommonInputText';
import { CommonSearchableSelect } from '@/components/admin/ui/CommonSearchableSelect';
import { CommonSideDrawer } from '@/components/admin/ui/CommonSideDrawer';
import { CommonTabs } from '@/components/admin/ui/CommonTabs';
import { Label } from '@/components/admin/ui/Label';
import { PasswordField } from './PasswordField';
import { ResetPasswordDialog } from './ResetPasswordDialog';
import { INDIAN_STATE_OPTIONS } from '@/data/common/indian-locations';
import {
  getRegionOptions,
  SALES_ROLES,
  SALES_TYPE_LABELS,
  SALES_TYPES,
  STAFF_PICKER_LIMIT,
  TEAM_CAPABILITIES,
  TEAM_MEMBER_COPY as COPY,
  TEAM_MEMBER_DEFAULTS,
  TEAM_MEMBER_ERRORS,
  TEAM_MEMBER_ROLES,
  TEAM_MEMBER_TEAMS,
  teamForMember,
  teamMemberToFormValues,
  toMobileDigits,
  toTeamMemberBody,
  validateTeamMember,
} from '@/data/employees-data';
import { getApiErrorMessage } from '@/lib/api/getApiErrorMessage';
import { cn } from '@/lib/utils';
import { useAppSelector } from '@/store/hooks';
import {
  useCreateTeamMemberMutation,
  useGetStaffQuery,
  useGetStaffTeamsQuery,
  useUpdateTeamMemberMutation,
} from '@/store/api/organisationsApi';
import type {
  AddTeamMemberDrawerProps,
  TeamMemberFormErrors,
  TeamMemberFormValues,
} from '@/types/components/employees';

const SECTION_CLASSES = 'flex flex-col gap-4 border-t border-border px-5 py-5';
const SECTION_TITLE_CLASSES =
  'text-[11.5px] font-bold uppercase tracking-[0.06em] text-muted-foreground';
const ERROR_CLASSES = 'text-[11.5px] font-medium text-destructive';
const SEGMENT_CLASSES = 'w-full flex-wrap';
// Radix Select can't hold an empty value, so "no manager" gets its own token.
const NO_MANAGER = '__none__';

function Field({
  label,
  htmlFor,
  error,
  required = false,
  children,
}: {
  label: string;
  htmlFor?: string;
  error?: string;
  // Same red asterisk as CommonInputText's required fields.
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={htmlFor} className="flex items-center gap-1">
        <span>{label}</span>
        {required ? (
          <span className="text-destructive font-bold" aria-hidden="true">
            *
          </span>
        ) : null}
      </Label>
      {children}
      {error ? <span className={ERROR_CLASSES}>{error}</span> : null}
    </div>
  );
}

// Add or edit a team member (spec M01, design ADMIN-M01): one team per person,
// and the team decides what they can do. Saves through POST/PATCH /admin/staff.
export function AddTeamMemberDrawer({
  open,
  onClose,
  preset,
  member,
}: AddTeamMemberDrawerProps) {
  const isEdit = !!member;
  // Only the Super Admin (the platform_admin owner account) can reset a password.
  const isSuperAdmin =
    useAppSelector((state) => state.auth.role) === 'platform_admin';
  const [resetOpen, setResetOpen] = React.useState(false);
  const initialValues = React.useMemo<TeamMemberFormValues>(
    () =>
      member
        ? teamMemberToFormValues(member)
        : { ...TEAM_MEMBER_DEFAULTS, ...preset?.values },
    [member, preset]
  );
  const [values, setValues] =
    React.useState<TeamMemberFormValues>(initialValues);
  const [errors, setErrors] = React.useState<TeamMemberFormErrors>({});

  // Each opening starts from the member, the preset, or a blank form.
  const [openedFor, setOpenedFor] = React.useState<TeamMemberFormValues | null>(
    null
  );
  if (open && openedFor !== initialValues) {
    setOpenedFor(initialValues);
    setValues(initialValues);
    setErrors({});
  }
  if (!open && openedFor !== null) setOpenedFor(null);

  const { data: teams } = useGetStaffTeamsQuery(undefined, { skip: !open });
  const { data: staffPage } = useGetStaffQuery(
    { limit: STAFF_PICKER_LIMIT },
    { skip: !open }
  );
  const { data: asmPage } = useGetStaffQuery(
    { team: 'sales', teamRole: 'asm', limit: STAFF_PICKER_LIMIT },
    { skip: !open }
  );
  const [createTeamMember, { isLoading: isCreating }] =
    useCreateTeamMemberMutation();
  const [updateTeamMember, { isLoading: isUpdating }] =
    useUpdateTeamMemberMutation();
  const isSubmitting = isCreating || isUpdating;

  const managerOptions = [
    { value: NO_MANAGER, label: COPY.noManager },
    ...(staffPage?.items ?? [])
      .filter((person) => person.id !== member?.id)
      .map((person) => ({ value: person.id, label: person.fullName })),
  ];
  const asmOptions = (asmPage?.items ?? [])
    .filter((person) => person.id !== member?.id)
    .map((person) => ({ value: person.id, label: person.fullName }));

  const isLocked = (key: keyof TeamMemberFormValues) =>
    !!preset?.locked.includes(key);

  const set = <K extends keyof TeamMemberFormValues>(
    key: K,
    value: TeamMemberFormValues[K]
  ) => {
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  };

  const close = () => {
    setValues(initialValues);
    setErrors({});
    onClose();
  };

  const isSalesRole = SALES_ROLES.includes(values.role);
  const isAdmin = values.role === 'admin';
  const team = teamForMember(values);
  const teamLabel =
    TEAM_MEMBER_TEAMS.find((item) => item.id === values.team)?.label ?? '';
  const who = isAdmin
    ? COPY.adminWho
    : COPY.teamWho(
        isSalesRole ? SALES_TYPE_LABELS[values.salesType] : teamLabel
      );
  const capabilities = TEAM_CAPABILITIES.map((item) => ({
    label: item.label,
    allowed: isAdmin || item.teams.includes(team),
  }));
  const allowedCount = capabilities.filter((item) => item.allowed).length;

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const nextErrors = validateTeamMember(values, isEdit);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const roleId = teams?.find((option) => option.name === team)?.id;
    if (!roleId) {
      toast.error(COPY.failedTitle, { description: COPY.teamsUnavailable });
      return;
    }
    const body = toTeamMemberBody(values, roleId);
    try {
      if (member) {
        // A password is set only when adding; Super Admin resets it from the edit form.
        const editBody = { ...body };
        delete editBody.password;
        await updateTeamMember({
          userId: member.id,
          ...editBody,
          sales: body.sales ?? null,
        }).unwrap();
        toast.success(COPY.updatedTitle, {
          description: COPY.updatedDescription(body.fullName),
        });
      } else {
        await createTeamMember(body).unwrap();
        toast.success(COPY.successTitle, {
          description: (preset?.successDescription ?? COPY.successDescription)(
            body.fullName,
            values.mobile
          ),
        });
        // The password goes to the work email: the one typed, or the one we generated.
      }
      close();
    } catch (error) {
      const message = getApiErrorMessage(error);
      // A taken Employee ID belongs under its own field.
      if (/employee id is already used/i.test(message)) {
        setErrors((current) => ({
          ...current,
          employeeId: TEAM_MEMBER_ERRORS.employeeIdTaken,
        }));
        return;
      }
      toast.error(COPY.failedTitle, { description: message });
    }
  };

  return (
    <CommonSideDrawer
      open={open}
      onClose={close}
      title={isEdit ? COPY.editTitle : (preset?.title ?? COPY.title)}
    >
      <form
        noValidate
        onSubmit={handleSubmit}
        className="flex min-h-full flex-col"
      >
        <div className="grid grid-cols-1 gap-4 border-t border-border px-5 py-5 sm:grid-cols-2">
          <CommonInputText
            id="tm-full-name"
            label={COPY.fullName}
            required
            placeholder={COPY.fullNamePlaceholder}
            value={values.fullName}
            onChange={(event) => set('fullName', event.target.value)}
            error={errors.fullName}
          />
          <CommonInputText
            id="tm-employee-id"
            label={COPY.employeeId}
            required
            placeholder={COPY.employeeIdPlaceholder}
            maxLength={6}
            autoCapitalize="characters"
            value={values.employeeId}
            onChange={(event) =>
              set('employeeId', event.target.value.toUpperCase())
            }
            error={errors.employeeId}
          />
          {isEdit && isSuperAdmin && member ? (
            <div className="flex flex-col gap-1.5">
              <Label>{COPY.password}</Label>
              <CommonButton
                type="button"
                variant="outline"
                label={COPY.resetPassword}
                onClick={() => setResetOpen(true)}
              />
              <ResetPasswordDialog
                member={member}
                open={resetOpen}
                onOpenChange={setResetOpen}
              />
            </div>
          ) : null}
          {isEdit ? null : (
            <PasswordField
              id="tm-password"
              label={COPY.password}
              placeholder={COPY.passwordPlaceholder}
              hint={COPY.passwordHint}
              value={values.password}
              onChange={(value) => set('password', value)}
              error={errors.password}
              showLabel={COPY.showPassword}
              hideLabel={COPY.hidePassword}
            />
          )}
          <div className="flex flex-col gap-1.5">
            <CommonInputText
              id="tm-mobile"
              label={COPY.mobile}
              required
              inputMode="numeric"
              leadingAddon="+91"
              placeholder={COPY.mobilePlaceholder}
              value={values.mobile}
              onChange={(event) =>
                set('mobile', toMobileDigits(event.target.value))
              }
              error={errors.mobile}
            />
            {!errors.mobile ? (
              <span className="text-[11.5px] text-muted-foreground">
                {COPY.mobileHint}
              </span>
            ) : null}
          </div>
          <CommonInputText
            id="tm-email"
            label={COPY.email}
            required
            type="email"
            placeholder={COPY.emailPlaceholder}
            value={values.email}
            onChange={(event) => set('email', event.target.value)}
            error={errors.email}
          />
          <Field label={COPY.reportsTo}>
            <CommonDropdown
              value={values.reportsTo || NO_MANAGER}
              onValueChange={(value) =>
                set('reportsTo', value === NO_MANAGER ? '' : value)
              }
              options={managerOptions}
              placeholder={COPY.reportsToPlaceholder}
              ariaLabel={COPY.reportsTo}
            />
          </Field>
          <Field
            label={COPY.region}
            htmlFor="tm-region"
            error={errors.region}
            required
          >
            <CommonSearchableSelect
              id="tm-region"
              value={values.region}
              onValueChange={(value) => set('region', value)}
              options={getRegionOptions(values.region)}
              placeholder={COPY.regionPlaceholder}
              ariaLabel={COPY.region}
              invalid={!!errors.region}
            />
          </Field>
        </div>

        <div className={SECTION_CLASSES}>
          <span className={SECTION_TITLE_CLASSES}>{COPY.role}</span>
          <CommonTabs
            items={
              isLocked('role')
                ? TEAM_MEMBER_ROLES.filter((role) => role.id === values.role)
                : TEAM_MEMBER_ROLES
            }
            activeId={values.role}
            onSelect={(role) => set('role', role)}
            className={SEGMENT_CLASSES}
          />
          {isAdmin ? (
            <p className="rounded-lg bg-amber-50 px-3 py-2 text-[12.5px] text-amber-900 ring-1 ring-inset ring-amber-200">
              {COPY.adminNote}
            </p>
          ) : null}
        </div>

        {isSalesRole ? (
          <div className={SECTION_CLASSES}>
            <span className={SECTION_TITLE_CLASSES}>{COPY.salesDetails}</span>
            <Field label={COPY.salesType}>
              <CommonTabs
                items={SALES_TYPES}
                activeId={values.salesType}
                onSelect={(salesType) => set('salesType', salesType)}
                className={SEGMENT_CLASSES}
              />
            </Field>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label={COPY.state} htmlFor="tm-state" error={errors.state}>
                <CommonSearchableSelect
                  id="tm-state"
                  value={values.state}
                  onValueChange={(value) => set('state', value)}
                  options={INDIAN_STATE_OPTIONS}
                  placeholder={COPY.statePlaceholder}
                  ariaLabel={COPY.state}
                  invalid={!!errors.state}
                />
              </Field>
              {values.role === 'salesperson' ? (
                <Field label={COPY.asm} error={errors.asm}>
                  <CommonDropdown
                    value={values.asm}
                    onValueChange={(value) => set('asm', value)}
                    options={asmOptions}
                    placeholder={COPY.asmPlaceholder}
                    ariaLabel={COPY.asm}
                  />
                </Field>
              ) : null}
            </div>
          </div>
        ) : null}

        {!isSalesRole && !isAdmin ? (
          <div className={SECTION_CLASSES}>
            <div className="flex items-center justify-between gap-2">
              <span className={SECTION_TITLE_CLASSES}>{COPY.team}</span>
              <span className="text-[11.5px] text-muted-foreground">
                {COPY.teamHint}
              </span>
            </div>
            <CommonTabs
              items={TEAM_MEMBER_TEAMS}
              activeId={values.team}
              onSelect={(nextTeam) => set('team', nextTeam)}
              className={SEGMENT_CLASSES}
            />
          </div>
        ) : null}

        <div className={SECTION_CLASSES}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="font-poppins text-[14px] font-bold">
              {COPY.canDoTitle(who)}
            </h4>
            <span className="text-[11.5px] text-muted-foreground">
              {COPY.canDoCount(
                allowedCount,
                capabilities.length,
                isSalesRole ? COPY.mobileWeb : COPY.web
              )}
            </span>
          </div>
          <ul className="flex flex-col gap-2">
            {capabilities.map((item) => (
              <li
                key={item.label}
                className={cn(
                  'flex items-start gap-2.5 text-[13px]',
                  item.allowed ? 'text-foreground' : 'text-muted-foreground'
                )}
              >
                {item.allowed ? (
                  <Check
                    aria-hidden="true"
                    className="mt-0.5 size-4 shrink-0 text-success"
                  />
                ) : (
                  <Minus
                    aria-hidden="true"
                    className="mt-0.5 size-4 shrink-0 text-muted-foreground/60"
                  />
                )}
                <span>{item.label}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="sticky bottom-0 mt-auto flex justify-end gap-3 border-t border-border bg-card px-5 py-4">
          <CommonButton
            type="button"
            variant="ghost"
            label={COPY.cancel}
            onClick={close}
          />
          <CommonButton
            type="submit"
            disabled={isSubmitting}
            label={
              isSubmitting
                ? COPY.submitting
                : isEdit
                  ? COPY.saveChanges
                  : COPY.submit
            }
          />
        </div>
      </form>
    </CommonSideDrawer>
  );
}
