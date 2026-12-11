import type * as React from 'react';

import type { ConsoleAccessKey } from '@/data/auth/teams';

export type AuthSessionBootstrapProps = {
  children: React.ReactNode;
};

export type ForbiddenStateProps = {
  onBackToAuth: () => void;
};

export type GuestGuardProps = {
  children: React.ReactNode;
};

export type RoleGuardProps = {
  access: ConsoleAccessKey;
  children: React.ReactNode;
};
