'use client';

import { CommonButton } from '@/components/admin/ui/CommonButton';
import { useAp } from '@/components/payables/ApStore';

// The Payables drawers and modals. Each saves through the API and stays open if it fails.

export type Errs = Record<string, string | undefined>;

export const hasErr = (errors: Errs) => Object.values(errors).some(Boolean);

export const Cancel = () => {
  const { closeAll } = useAp();
  return (
    <CommonButton
      variant="outline"
      size="lg"
      label="Cancel"
      onClick={closeAll}
    />
  );
};
