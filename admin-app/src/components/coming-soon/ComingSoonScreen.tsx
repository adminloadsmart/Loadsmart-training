'use client';

import { Hammer } from 'lucide-react';

import { RoleGuard } from '@/components/auth/guards/RoleGuard';
import {
  COMING_SOON_SCREENS,
  type ComingSoonScreenKey,
} from '@/data/coming-soon-screens';

export function ComingSoonScreen({ screen }: { screen: ComingSoonScreenKey }) {
  const { title, description, access } = COMING_SOON_SCREENS[screen];

  return (
    <RoleGuard access={access}>
      <div className="flex flex-1 items-center justify-center">
        <div className="flex w-full max-w-md flex-col items-center rounded-2xl border border-dashed border-border bg-card px-6 py-10 text-center shadow-sm">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <Hammer className="h-6 w-6" />
          </span>
          <h1 className="mt-4 font-poppins text-lg font-bold text-foreground">
            {title} Is Coming Soon
          </h1>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            {description}
          </p>
        </div>
      </div>
    </RoleGuard>
  );
}
