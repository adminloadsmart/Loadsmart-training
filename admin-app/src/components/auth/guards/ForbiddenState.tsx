'use client';

import { ShieldAlert } from 'lucide-react';

import { CommonButton } from '@/components/admin/ui/CommonButton';
import type { ForbiddenStateProps } from '@/types/components/guards';

export function ForbiddenState({ onBackToAuth }: ForbiddenStateProps) {
  return (
    <div className="flex min-h-full items-center justify-center bg-background px-4 py-10">
      <div className="flex w-full max-w-md flex-col items-center rounded-lg border border-border bg-card px-6 py-8 text-center shadow-sm">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
          <ShieldAlert className="h-6 w-6" />
        </span>
        <h1 className="mt-4 font-poppins text-lg font-bold text-foreground">
          Access Restricted
        </h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          Your Account Role Does Not Have Permission to View this Area.
        </p>
        <CommonButton
          type="button"
          label="Back to Login"
          className="mt-5"
          onClick={onBackToAuth}
        />
      </div>
    </div>
  );
}
