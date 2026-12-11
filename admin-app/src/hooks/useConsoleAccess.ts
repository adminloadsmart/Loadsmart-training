'use client';

import { useCallback, useMemo } from 'react';

import type { ConsoleAccessKey } from '@/data/auth/teams';
import { canAccess, resolveConsoleTeam } from '@/lib/console-access';
import { useAppSelector } from '@/store/hooks';

export function useConsoleAccess() {
  const role = useAppSelector((state) => state.auth.role);
  const permissions = useAppSelector((state) => state.auth.permissions);

  const team = useMemo(
    () => resolveConsoleTeam(role, permissions),
    [role, permissions]
  );
  const can = useCallback(
    (key: ConsoleAccessKey) => canAccess(team, key),
    [team]
  );

  return { team, can };
}
