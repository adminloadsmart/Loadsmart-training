'use client';

import { RoleGuard } from '@/components/auth/guards/RoleGuard';
import { PostAsShipperScreen } from '@/components/post-as-shipper/PostAsShipperScreen';
import { CONSOLE_ACCESS } from '@/data/auth/teams';

export default function PostAsShipperPage() {
  return (
    <RoleGuard access={CONSOLE_ACCESS.postLoad}>
      <PostAsShipperScreen />
    </RoleGuard>
  );
}
