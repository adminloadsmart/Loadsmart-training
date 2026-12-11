import type { AuthSession, BackendAuthSession } from '@/types/auth';

export const stripRefreshToken = (
  session: BackendAuthSession
): AuthSession => ({
  accessToken: session.accessToken,
  role: session.role,
  portal: session.portal,
  permissions: session.permissions,
  user: session.user,
  onboardingStatus: session.onboardingStatus,
  onboardingStep: session.onboardingStep,
  nextStep: session.nextStep,
});
