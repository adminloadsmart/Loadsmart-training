'use client';

import { BrokerAdvanceCard } from '@/components/tracking/detail/charges/BrokerAdvanceCard';
import { ChargesSection } from '@/components/tracking/detail/charges/ChargesSection';
import type { ChargesAdvanceTabProps } from '@/types/components/tracking';

/** Charges and advance: the broker advance, then every charge on the trip and where it stands. */
export function ChargesAdvanceTab(props: ChargesAdvanceTabProps) {
  return (
    <div>
      <BrokerAdvanceCard {...props} />
      <ChargesSection {...props} />
    </div>
  );
}
