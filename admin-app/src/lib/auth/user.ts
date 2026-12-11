import type { AuthUser } from '@/types/auth';

export function getAuthUserDisplayName(user: AuthUser | null | undefined) {
  return user?.fullName?.trim() || user?.name?.trim() || 'User';
}

/** "Rohit Verma" -> "RV"; one word -> its first two letters. */
export function getInitials(name: string | null | undefined) {
  const parts = name?.trim().split(/\s+/).filter(Boolean) ?? [];
  if (parts.length === 0) return null;
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/** "ls_super_admin" -> "Super Admin". */
export function formatRole(role: string) {
  return role
    .replace(/^ls[_\s]/i, '')
    .split('_')
    .filter(Boolean)
    .map((word) => word[0].toUpperCase() + word.slice(1))
    .join(' ');
}
