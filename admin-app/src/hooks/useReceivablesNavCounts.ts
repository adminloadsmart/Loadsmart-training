'use client';

import { useGetArAllTicketsQuery } from '@/store/api/arApi';
import { useAppSelector } from '@/store/hooks';

/** The sidebar's Receivables counts. Reads the same cached tickets as the screen. */
export function useReceivablesNavCounts() {
  const userId = useAppSelector((state) => state.auth.user?.id);
  const { data } = useGetArAllTicketsQuery();
  if (!data)
    return {
      mine: undefined,
      readyToInvoice: undefined,
      originalPod: undefined,
    };

  const balance = data.filter((ticket) => ticket.kind === 'balance');
  return {
    /** Open tickets I own. */
    mine: data.filter(
      (ticket) => ticket.ownerId === userId && !ticket.closedHow
    ).length,
    readyToInvoice: balance.filter((ticket) => ticket.stage === 'pod_image_in')
      .length,
    originalPod: balance.filter(
      (ticket) =>
        ticket.stage === 'awaiting_original_pod' ||
        ticket.stage === 'pod_in_transit'
    ).length,
  };
}
