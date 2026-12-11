'use client';

import * as React from 'react';

import { Button } from '@/components/receivables/ui-button';
import { CommonSkeleton } from '@/components/admin/ui/CommonSkeleton';
import { setDispatch } from '@/components/receivables/model/api';
import {
  hydrateCombined,
  hydrateCombinedDraft,
  hydrateDetail,
  hydrateRows,
  hydrateShipper,
  hydrateShippers,
  hydrateTracker,
} from '@/components/receivables/model/map';
import { setSession } from '@/components/receivables/model/session';
import {
  S,
  closeDrawer,
  overlay,
  useRoute,
  useStore,
} from '@/components/receivables/model/store';
import { PodView } from '@/components/receivables/pod/PodView';
import { QueueView } from '@/components/receivables/queue/QueueView';
import { ShipperView } from '@/components/receivables/shippers/ShipperView';
import { ShippersView } from '@/components/receivables/shippers/ShippersView';
import { TicketView } from '@/components/receivables/ticket/TicketView';
import { CombinedView } from '@/components/receivables/tracker/CombinedView';
import { TrackerView } from '@/components/receivables/tracker/TrackerView';
import { CARD } from '@/components/receivables/ui';
import { CONSOLE_TEAMS } from '@/data/auth/teams';
import { CONSOLE_ROOT_CLASSES } from '@/data/console-ui';
import { useConsoleAccess } from '@/hooks/useConsoleAccess';
import { cn } from '@/lib/utils';
import {
  useGetArActivityQuery,
  useGetArAllTicketsQuery,
  useGetArCombinedQuery,
  useGetArInvoiceTrackerQuery,
  useGetArPodTrackerQuery,
  useGetArShipperQuery,
  useGetArShippersQuery,
  useGetArTicketQuery,
} from '@/store/api/arApi';
import { useGetStaffQuery } from '@/store/api/organisationsApi';
import { useAppDispatch, useAppSelector } from '@/store/hooks';

// Receivables on the ticket API. Hash routes: #queue, #t-…, #tracker, #combined-…, #pod,
// #shippers, #shipper-…. This loads what the view needs, then the view draws it.
export function ReceivablesScreen() {
  useStore();
  const { view, arg } = useRoute();
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);
  const isSA = useConsoleAccess().team === CONSOLE_TEAMS.superAdmin;
  const staff = useGetStaffQuery({
    team: 'ls_receivables',
    status: 'active',
    limit: 100,
  });

  setDispatch(dispatch);
  setSession({
    userId: user?.id ?? '',
    userName: user?.fullName ?? 'You',
    isSA,
    members: (staff.data?.items ?? []).map((member) => ({
      id: member.id,
      name: member.fullName ?? 'Team member',
    })),
  });

  const rows = useGetArAllTicketsQuery();
  const shippers = useGetArShippersQuery();
  const ticket = useGetArTicketQuery(arg, { skip: view !== 't' });
  const activity = useGetArActivityQuery(arg, { skip: view !== 't' });
  const shipper = useGetArShipperQuery(arg, { skip: view !== 'shipper' });
  const tracker = useGetArInvoiceTrackerQuery(undefined, {
    skip: view !== 'tracker' && view !== 'combined' && view !== 't',
  });
  const pods = useGetArPodTrackerQuery(undefined, { skip: view !== 'pod' });
  const isDraft = view === 'combined' && arg === 'new';
  const combined = useGetArCombinedQuery(arg, {
    skip: view !== 'combined' || isDraft,
  });

  const needed = [
    rows,
    shippers,
    ...(view === 't' ? [ticket, activity] : []),
    ...(view === 'shipper' ? [shipper] : []),
    ...(view === 'tracker' ? [tracker] : []),
    ...(view === 'pod' ? [pods] : []),
    ...(view === 'combined' && !isDraft ? [combined] : []),
  ];
  const loading = needed.some((q) => q.currentData === undefined && !q.isError);
  const failed = needed.find((q) => q.isError);

  // Rebuilt from the latest answers on every change of data, in dependency order.
  if (!loading && !failed) {
    hydrateRows(rows.data!);
    hydrateShippers(shippers.data!);
    if (tracker.data) hydrateTracker(tracker.data);
    if (view === 't') hydrateDetail(ticket.currentData!, activity.currentData!);
    if (view === 'shipper') hydrateShipper(shipper.currentData!);
    if (isDraft) hydrateCombinedDraft();
    else if (view === 'combined') hydrateCombined(combined.currentData!);
  }

  React.useEffect(() => {
    if (overlay.drawer) closeDrawer();
    // Remembered so a ticket's back link returns to the list it came from.
    if (view === 'queue' || view === 'tracker' || view === 'pod')
      S.lastList = '#' + view;
  }, [view, arg]);

  const page = failed ? (
    <div className={cn(CARD, 'px-5 py-12 text-center')}>
      <p className="mb-3">This could not be loaded.</p>
      <Button
        variant="outline"
        size="sm"
        onClick={() => needed.forEach((q) => q.isError && q.refetch())}
      >
        Try again
      </Button>
    </div>
  ) : loading ? (
    <div className="flex flex-col gap-4" aria-busy="true">
      <CommonSkeleton className="h-24 w-full" />
      <CommonSkeleton className="h-96 w-full" />
    </div>
  ) : view === 't' ? (
    <TicketView key={arg} id={arg} />
  ) : view === 'tracker' ? (
    <TrackerView />
  ) : view === 'combined' ? (
    <CombinedView id={arg} />
  ) : view === 'pod' ? (
    <PodView />
  ) : view === 'shippers' ? (
    <ShippersView />
  ) : view === 'shipper' ? (
    <ShipperView id={arg} />
  ) : (
    <QueueView />
  );

  return (
    <div className={cn(CONSOLE_ROOT_CLASSES, 'w-full max-w-[1520px]')}>
      {page}
      {overlay.drawer}
    </div>
  );
}
