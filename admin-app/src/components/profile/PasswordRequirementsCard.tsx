import { Check, X } from 'lucide-react';

import { cn } from '@/lib/utils';

export type PasswordRequirement = {
  label: string;
  test: (value: string) => boolean;
};

export const PASSWORD_REQUIREMENTS: PasswordRequirement[] = [
  { label: 'At least 8 characters long', test: (value) => value.length >= 8 },
  {
    label: 'Contains at least one uppercase letter (A–Z)',
    test: (value) => /[A-Z]/.test(value),
  },
  {
    label: 'Contains at least one number (0–9)',
    test: (value) => /\d/.test(value),
  },
  {
    label: 'Contains at least one special character (!@#$%^&*)',
    test: (value) => /[!@#$%^&*]/.test(value),
  },
];

export function passwordMeetsRequirements(value: string) {
  return PASSWORD_REQUIREMENTS.every((req) => req.test(value));
}

export function PasswordRequirementsCard({ password }: { password: string }) {
  return (
    <div className="w-full rounded-xl border border-[#E2E8F0] bg-white p-6">
      <h2 className="text-[16px] leading-6 font-semibold text-[#0F172A]">
        Password requirements
      </h2>
      <p className="mt-1 text-[12px] leading-4 font-normal text-[#64748B]">
        Your new password must meet all of the following criteria:
      </p>
      <ul className="mt-3 flex flex-col gap-2.5">
        {PASSWORD_REQUIREMENTS.map((req) => {
          const met = req.test(password);
          return (
            <li key={req.label} className="flex items-center gap-2">
              {met ? (
                <Check
                  className="size-4 shrink-0 text-[#059669]"
                  strokeWidth={2}
                />
              ) : (
                <X className="size-4 shrink-0 text-[#94A3B8]" strokeWidth={2} />
              )}
              <span
                className={cn(
                  'text-[12px] leading-4 font-normal',
                  met ? 'text-[#059669]' : 'text-[#475569]'
                )}
              >
                {req.label}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
