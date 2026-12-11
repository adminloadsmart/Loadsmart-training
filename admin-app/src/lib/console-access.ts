import type { AuthRole } from '@/data/auth/roles';
import {
  ROLE_TEAM,
  TEAM_ACCESS,
  TEAM_PERMISSIONS,
  type ConsoleAccessKey,
  type ConsoleTeam,
} from '@/data/auth/teams';

// The seat's role decides first — ls_admin holds every loadsmart.* permission,
// so matching permissions first would wrongly make it Approval. Team
// permissions only decide for a role the console doesn't know yet.
export const resolveConsoleTeam = (
  role: string | null,
  permissions: readonly string[]
): ConsoleTeam | null => {
  if (!role) return null;
  const byRole = ROLE_TEAM[role as AuthRole];
  if (byRole) return byRole;
  const match = TEAM_PERMISSIONS.find(([permission]) =>
    permissions.includes(permission)
  );
  return match ? match[1] : null;
};

export const canAccess = (
  team: ConsoleTeam | null,
  key: ConsoleAccessKey
): boolean => !!team && TEAM_ACCESS[team].includes(key);
