'use client';

import { use } from 'react';

import { RoleGuard } from '@/components/auth/guards/RoleGuard';
import { BrokerDetail } from '@/components/brokers/BrokerDetail';
import { CONSOLE_ACCESS } from '@/data/auth/teams';

export default function BrokerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  return (
    <RoleGuard access={CONSOLE_ACCESS.brokers}>
      <BrokerDetail id={id} />
    </RoleGuard>
  );
}
