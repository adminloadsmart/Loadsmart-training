'use client';

import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';

import { CommonLoadingState } from '@/components/admin/ui/CommonLoadingState';
import { ForbiddenState } from '@/components/auth/guards/ForbiddenState';
import { TEAM_HOME_ROUTE } from '@/data/auth/teams';
import { useConsoleAccess } from '@/hooks/useConsoleAccess';
import { clearRefreshTokenCookie } from '@/lib/api/refreshTokenCookie';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { clearSession } from '@/store/slices/authSlice';
import type { RoleGuardProps } from '@/types/components/guards';

export function RoleGuard({ access, children }: RoleGuardProps) {
  const router = useRouter();
  const pathname = usePathname();
  const dispatch = useAppDispatch();
  const role = useAppSelector((state) => state.auth.role);
  const isAuthenticated = useAppSelector((state) => state.auth.isAuthenticated);
  const isBootstrapping = useAppSelector((state) => state.auth.isBootstrapping);
  const { team, can } = useConsoleAccess();
  const isAllowed = can(access);
  // A seat that opens a screen its team can't see (a stale `redirectTo` from
  // another login, an old bookmark) goes to its own home screen instead of a
  // dead end. Only a seat with no team, or a home it can't open, sees
  // ForbiddenState.
  const homeRoute = team ? TEAM_HOME_ROUTE[team] : null;
  const shouldRedirectHome =
    !!role && !isAllowed && !!homeRoute && homeRoute !== pathname;

  useEffect(() => {
    if (isBootstrapping) {
      return;
    }

    if (!isAuthenticated) {
      dispatch(clearSession());
      router.replace(`/auth?redirectTo=${encodeURIComponent(pathname)}`);
      return;
    }

    if (shouldRedirectHome && homeRoute) {
      router.replace(homeRoute);
    }
  }, [
    dispatch,
    homeRoute,
    isAuthenticated,
    isBootstrapping,
    pathname,
    router,
    shouldRedirectHome,
  ]);

  const handleBackToAuth = () => {
    clearRefreshTokenCookie();
    dispatch(clearSession());
    router.push('/auth');
  };

  return (
    <CommonLoadingState
      isLoading={
        isBootstrapping || !isAuthenticated || !role || shouldRedirectHome
      }
      fullScreen
      label="Loading Your Workspace…"
    >
      {!isAllowed ? (
        <ForbiddenState onBackToAuth={handleBackToAuth} />
      ) : (
        children
      )}
    </CommonLoadingState>
  );
}
