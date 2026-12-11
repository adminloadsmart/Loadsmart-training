'use client';

import { RoleGuard } from '@/components/auth/guards/RoleGuard';
import { BrokersList } from '@/components/brokers/BrokersList';
import { CONSOLE_ACCESS } from '@/data/auth/teams';

export default function BrokersPage() {
  return (
    <RoleGuard access={CONSOLE_ACCESS.brokers}>
      <BrokersList />
    </RoleGuard>
  );
}
