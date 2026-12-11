'use client';

import { ApOverlays } from '@/components/payables/drawers/ApOverlays';
import { ApProvider } from '@/components/payables/ApStore';

// Payables keeps its screen state here (search, filters, the open drawer), so it lasts while
// moving between the list and a load.
export default function PayablesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ApProvider>
      {children}
      <ApOverlays />
    </ApProvider>
  );
}
