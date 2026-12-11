'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

import { TEAM_HOME_ROUTE } from '@/data/auth/teams';
import { DEFAULT_ROUTE } from '@/data/common/nav-links';
import { useConsoleAccess } from '@/hooks/useConsoleAccess';
import { useAppSelector } from '@/store/hooks';

export default function HomePage() {
  const router = useRouter();
  const isBootstrapping = useAppSelector((state) => state.auth.isBootstrapping);
  const isAuthenticated = useAppSelector((state) => state.auth.isAuthenticated);
  const { team } = useConsoleAccess();

  useEffect(() => {
    if (isBootstrapping) {
      return;
    }

    if (!isAuthenticated) {
      router.replace('/auth');
      return;
    }

    router.replace(team ? TEAM_HOME_ROUTE[team] : DEFAULT_ROUTE);
  }, [isBootstrapping, isAuthenticated, team, router]);

  return null;
}
