'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

import { CommonLoadingState } from '@/components/admin/ui/CommonLoadingState';
import { getAuthRedirectPath } from '@/lib/auth/redirect';
import { useAppSelector } from '@/store/hooks';
import type { GuestGuardProps } from '@/types/components/guards';

export function GuestGuard({ children }: GuestGuardProps) {
  const router = useRouter();
  const isAuthenticated = useAppSelector((state) => state.auth.isAuthenticated);
  const isBootstrapping = useAppSelector((state) => state.auth.isBootstrapping);

  useEffect(() => {
    if (isBootstrapping || !isAuthenticated) {
      return;
    }

    router.replace(getAuthRedirectPath());
  }, [isAuthenticated, isBootstrapping, router]);

  return (
    <CommonLoadingState
      isLoading={isBootstrapping || isAuthenticated}
      fullScreen
      label="Loading…"
    >
      {children}
    </CommonLoadingState>
  );
}
