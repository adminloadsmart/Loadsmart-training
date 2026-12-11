'use client';

import * as React from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';

import { CommonButton } from '@/components/admin/ui/CommonButton';
import { CommonInputText } from '@/components/admin/ui/CommonInputText';
import { CommonSearchableSelect } from '@/components/admin/ui/CommonSearchableSelect';
import { Label } from '@/components/admin/ui/Label';
import {
  getIndianCityOptions,
  INDIAN_STATE_OPTIONS,
} from '@/data/common/indian-locations';
import {
  EMPLOYEE_COVERAGE_REGEX,
  EMPLOYEE_EMAIL_REGEX,
  EMPLOYEE_NAME_REGEX,
  EMPLOYEE_PHONE_REGEX,
  STAFF_ASSIGNABLE_ROLES,
  STAFF_ROLE_META,
  STAFF_ROLE_PICKER_DESCRIPTIONS,
  toMobileDigits,
} from '@/data/employees-data';
import { useStateCitySearch } from '@/hooks/useStateCitySearch';
import { getOrderedRevealMotion } from '@/lib/animations';
import { cn } from '@/lib/utils';
import type { StaffRole } from '@/types/organisation';
import type {
  EmployeeFormFieldErrors,
  EmployeeFormProps,
  SectionCardProps,
  StaffFormValues,
} from '@/types/components/employees';

// Coverage is stored as a single "State, City" string — split back into the
// two picker fields when editing an existing employee.
function splitCoverage(raw: string): [state: string, city: string] {
  const idx = raw.indexOf(',');
  if (idx === -1) return [raw.trim(), ''];
  return [raw.slice(0, idx).trim(), raw.slice(idx + 1).trim()];
}

function SectionCard({
  step,
  title,
  sub,
  required,
  children,
}: SectionCardProps) {
  return (
    <div className="mb-[18px] rounded-2xl border border-border bg-card p-5 shadow-sm">
      <div className="mb-4 flex items-center gap-2.5">
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-[11px] font-bold text-primary-foreground">
          {step}
        </span>
        <h4 className="font-poppins text-[14.5px] font-bold">
          {title}
          {required && (
            <span className="text-destructive font-bold" aria-hidden="true">
              {' '}
              *
            </span>
          )}
        </h4>
        <span className="ml-auto text-[12.5px] text-muted-foreground">
          {sub}
        </span>
      </div>
      {children}
    </div>
  );
}

export function EmployeeForm({
  roles,
  submitting,
  employee,
  lockRole,
  onCancel,
  onSave,
}: EmployeeFormProps) {
  const isEditing = !!employee;
  const isRoleLocked = isEditing || !!lockRole;

  const [fullName, setFullName] = React.useState(employee?.fullName ?? '');
  const [phoneNumber, setPhoneNumber] = React.useState(
    employee?.phoneNumber ?? ''
  );
  const [email, setEmail] = React.useState(employee?.email ?? '');
  const [roleName, setRoleName] = React.useState<StaffRole | ''>(
    employee?.role ?? lockRole ?? ''
  );
  const [initialCoverageState, initialCoverageCity] = splitCoverage(
    employee?.coverage ?? ''
  );
  const [coverageState, setCoverageState] =
    React.useState(initialCoverageState);
  const [coverageCity, setCoverageCity] = React.useState(initialCoverageCity);
  const citySearch = useStateCitySearch(coverageState, coverageCity);
  const coverage = [coverageState, coverageCity]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(', ');
  const [touched, setTouched] = React.useState<Record<string, boolean>>({});
  const [submitAttempted, setSubmitAttempted] = React.useState(false);

  const assignableRoles = roles.filter((role) =>
    STAFF_ASSIGNABLE_ROLES.includes(role.name as StaffRole)
  );
  const selectedRole = assignableRoles.find((role) => role.name === roleName);
  const roleChoices = lockRole
    ? STAFF_ASSIGNABLE_ROLES.filter((role) => role === lockRole)
    : STAFF_ASSIGNABLE_ROLES;

  const errors: EmployeeFormFieldErrors = {};
  if (!fullName.trim()) {
    errors.fullName = 'Full Name is Required';
  } else if (!EMPLOYEE_NAME_REGEX.test(fullName.trim())) {
    errors.fullName = 'Letters and Spaces Only, at Least 2 Characters';
  }
  if (!phoneNumber.trim()) {
    errors.phoneNumber = 'Phone Number is Required';
  } else if (!EMPLOYEE_PHONE_REGEX.test(phoneNumber.trim())) {
    errors.phoneNumber = 'Enter a Valid 10-Digit Phone Number';
  }
  if (email.trim() && !EMPLOYEE_EMAIL_REGEX.test(email.trim())) {
    errors.email = 'Enter a Valid Email Address';
  }
  if (!roleName) {
    errors.roleName = 'Pick a Role';
  } else if (!selectedRole) {
    errors.roleName =
      "This Role Isn't Available from the Server Yet — Try Again in a Moment.";
  }
  if (!coverageState) {
    errors.coverage = 'Pick a State';
  } else if (!coverageCity.trim()) {
    errors.coverage = 'Pick a City';
  } else if (!EMPLOYEE_COVERAGE_REGEX.test(coverage)) {
    errors.coverage = 'Letters, Spaces and Commas Only';
  }

  const isValid = Object.keys(errors).length === 0;
  const showError = (field: keyof EmployeeFormFieldErrors) =>
    (touched[field] || submitAttempted) && errors[field];

  const markTouched = (field: string) =>
    setTouched((prev) => ({ ...prev, [field]: true }));

  const handleSave = () => {
    setSubmitAttempted(true);
    if (!isValid || !selectedRole) return;

    const values: StaffFormValues = {
      fullName: fullName.trim(),
      phoneNumber: phoneNumber.trim(),
      email: email.trim(),
      roleId: selectedRole.id,
      coverage: coverage.trim(),
    };
    onSave(values);
  };

  return (
    <div className="flex flex-col gap-0">
      <CommonButton
        label={
          <>
            <ArrowLeft className="h-4 w-4" />
            Back to Employees
          </>
        }
        variant="outline"
        size="sm"
        onClick={onCancel}
        className="mb-4 self-start bg-card"
      />

      <div className="sticky top-0 z-10 mb-4 flex items-center gap-3 rounded-2xl  py-3 shadow-sm">
        {/* <CommonButton label="Cancel" variant="outline" className="bg-card px-5 py-5 " onClick={onCancel} /> */}
        <CommonButton
          label={isEditing ? 'Save Changes' : 'Add Employee'}
          isLoading={submitting}
          loadingText={isEditing ? 'Saving…' : 'Adding…'}
          className="flex-1 bg-orange-600 px-5 hover:bg-orange-700  text-16px text-white py-5"
          onClick={handleSave}
        />
      </div>

      <motion.div {...getOrderedRevealMotion(1)}>
        <SectionCard
          step={1}
          title="Who is Joining?"
          sub="Name and Mobile Are Must-Fill"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <CommonInputText
              labelClassName="text-foreground"
              id="employee-name"
              label="Full Name"
              required
              placeholder="John Doe"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              onBlur={() => markTouched('fullName')}
              error={showError('fullName') || undefined}
            />
            <CommonInputText
              labelClassName="text-foreground"
              id="employee-phone"
              label="Phone Number"
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"
              placeholder="10-Digit Mobile Number"
              required
              leadingAddon="+91"
              className="h-12 rounded-xl"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(toMobileDigits(e.target.value))}
              onBlur={() => markTouched('phoneNumber')}
              error={showError('phoneNumber') || undefined}
            />
          </div>
          <div className="mt-4 max-w-[420px]">
            <CommonInputText
              labelClassName="text-foreground"
              id="employee-email"
              label="Email"
              type="email"
              placeholder="joe@gmail.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onBlur={() => markTouched('email')}
              error={showError('email') || undefined}
            />
          </div>
        </SectionCard>
      </motion.div>

      <motion.div {...getOrderedRevealMotion(2)}>
        <SectionCard
          step={2}
          title="What is Their Job?"
          sub="This Decides Their Whole Journey"
          required
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {roleChoices.map((role) => {
              const meta = STAFF_ROLE_META[role];
              return (
                <button
                  key={role}
                  type="button"
                  disabled={isRoleLocked}
                  onClick={() => {
                    setRoleName(role);
                    markTouched('roleName');
                  }}
                  className={cn(
                    'flex flex-col gap-1.5 rounded-xl border px-3.5 py-3 text-left transition-colors',
                    roleName === role
                      ? 'border-primary bg-primary/5'
                      : 'border-border hover:bg-muted',
                    isRoleLocked &&
                      'cursor-not-allowed opacity-60 hover:bg-transparent'
                  )}
                >
                  <b className="text-[13px] font-bold">{meta.label}</b>
                  <span className="text-[11.5px] text-muted-foreground">
                    {STAFF_ROLE_PICKER_DESCRIPTIONS[role]}
                  </span>
                </button>
              );
            })}
          </div>
          {isEditing ? (
            <p className="mt-3 text-[11.5px] text-muted-foreground">
              Role Can&apos;t Be Changed After Hire — Remove and Re-Hire to
              Switch Roles.
            </p>
          ) : lockRole ? (
            <p className="mt-3 text-[11.5px] text-muted-foreground">
              Hiring a Salesperson — Role is Fixed for this Flow. Go to
              Employees to Hire for a Different Role.
            </p>
          ) : showError('roleName') ? (
            <p className="mt-3 text-[11.5px] font-semibold text-destructive">
              {errors.roleName}
            </p>
          ) : null}
        </SectionCard>
      </motion.div>

      <motion.div {...getOrderedRevealMotion(3)}>
        <SectionCard
          step={3}
          title="Coverage"
          sub="Which State & City They Work"
          required
        >
          <div className="grid max-w-[520px] grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label className="flex items-center gap-1 text-foreground">
                <span>State</span>
                <span className="text-destructive font-bold" aria-hidden="true">
                  *
                </span>
              </Label>
              <CommonSearchableSelect
                value={coverageState}
                onValueChange={(nextState) => {
                  setCoverageState(nextState);
                  // A city only survives the switch if it's also in the new state's list.
                  if (
                    !getIndianCityOptions(nextState).some(
                      (option) => option.value === coverageCity
                    )
                  ) {
                    setCoverageCity('');
                  }
                  markTouched('coverage');
                }}
                options={INDIAN_STATE_OPTIONS}
                placeholder="Select a State"
                searchPlaceholder="Search a State"
                ariaLabel="Coverage State"
                invalid={Boolean(showError('coverage')) && !coverageState}
                triggerClassName="h-10"
              />
              {showError('coverage') && !coverageState ? (
                <p className="text-[11.5px] font-semibold text-destructive">
                  {errors.coverage}
                </p>
              ) : null}
            </div>
            <div className="flex flex-col gap-1.5">
              <Label
                htmlFor="employee-coverage-city"
                className="flex items-center gap-1 text-foreground"
              >
                <span>City</span>
                <span className="text-destructive font-bold" aria-hidden="true">
                  *
                </span>
              </Label>
              <CommonSearchableSelect
                id="employee-coverage-city"
                value={coverageCity}
                onValueChange={(nextCity) => {
                  setCoverageCity(nextCity);
                  markTouched('coverage');
                }}
                options={citySearch.options}
                onSearchChange={citySearch.onSearchChange}
                loading={citySearch.loading}
                disabled={!coverageState}
                placeholder={
                  coverageState ? 'Select a City' : 'Pick a State First'
                }
                searchPlaceholder="Search a City"
                ariaLabel="Coverage City"
                invalid={
                  Boolean(coverageState) && Boolean(showError('coverage'))
                }
                onBlur={() => markTouched('coverage')}
                triggerClassName="h-10"
              />
              {coverageState && showError('coverage') ? (
                <p className="text-[11.5px] font-semibold text-destructive">
                  {errors.coverage}
                </p>
              ) : null}
            </div>
          </div>
          {showError('coverage') ? null : (
            <p className="mt-2 text-[11.5px] text-muted-foreground">
              Pick the State First — City Lists its Major Cities, and Typing 3+
              Letters Searches Every City in that State.
            </p>
          )}
        </SectionCard>
      </motion.div>
    </div>
  );
}
