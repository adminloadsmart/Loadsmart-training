'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  ArrowLeft,
  Clock,
  MessageCircle,
  Phone,
  Play,
  Repeat,
} from 'lucide-react';
import { toast } from 'sonner';

import { BrokerBidHistoryDrawer } from '@/components/placement/drawers/BrokerBidHistoryDrawer';
import { BrokersAndBidsTab } from '@/components/placement/load/brokers/BrokersAndBidsTab';
import { LoadDrawers } from '@/components/placement/load/drawers/LoadDrawers';
import { LoadHeaderCard } from '@/components/placement/load/LoadHeaderCard';
import {
  LoadPageProvider,
  type LoadDrawer,
  type LoadPageApi,
} from '@/components/placement/load/LoadPageContext';
import { LoadMemoTab } from '@/components/placement/load/memo/LoadMemoTab';
import { ShipperBidTab } from '@/components/placement/load/shipper/ShipperBidTab';
import { TimelineTab } from '@/components/placement/load/timeline/TimelineTab';
import { TruckAndDriverTab } from '@/components/placement/load/truck/TruckAndDriverTab';
import { PageTabs, PlButton, PlEmpty } from '@/components/placement/ui/pl';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { usePlacementLoadDetail } from '@/hooks/usePlacementLoadDetail';
import { LOAD_POLL_MS, LOAD_TAB_LABELS } from '@/data/placement-v2-content';
import { useNow } from '@/hooks/useNow';
import { getApiErrorMessage } from '@/lib/api/getApiErrorMessage';
import {
  useClaimLoadMutation,
  useGetPlacementHeaderQuery,
} from '@/store/api/placementApi';
import { LOAD_PAGE_TABS, type LoadPageTab } from '@/types/placement-v2';
import { PlacementLoadSkeleton } from '@/components/placement/load/PlacementLoadSkeleton';

function isTab(value: string | null): value is LoadPageTab {
  return (LOAD_PAGE_TABS as readonly string[]).includes(value ?? '');
}

/** Where a load opens without a `?tab=` (prototype defaultTab). */
function defaultTab(status: string): LoadPageTab {
  if (
    ['with_shipper', 'shipper_negotiating', 'floor_approval_pending'].includes(
      status
    )
  ) {
    return 'shipper_bid';
  }
  if (status === 'truck_and_driver') return 'truck_and_driver';
  if (['memo_sent', 'memo_expired', 'memo_accepted'].includes(status)) {
    return 'load_memo';
  }
  return 'brokers_and_bids';
}

const SIMULATE_ITEM =
  'flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13.5px] font-semibold outline-none focus:bg-slate-100 [&_svg]:size-4';

/** Prototype "Simulate reply": accepting runs the real "Mark confirmed by shipper"; the other
 *  replies have no backend yet. */
function SimulateReply({
  sourcingId,
  open,
}: {
  sourcingId: string;
  open: (drawer: LoadDrawer) => void;
}) {
  const { actions } = usePlacementLoadDetail(sourcingId);
  const onAccept = async () => {
    try {
      await actions.confirmMemo();
    } catch (error) {
      const reason = (
        error as { data?: { error?: { details?: { reason?: string } } } }
      )?.data?.error?.details?.reason;
      if (reason === 'shipper_call_required') open({ kind: 'shipper_call' });
    }
  };
  const notYet = () => toast.info('Not available yet');
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <PlButton kind="line">
          <Play />
          Simulate reply
        </PlButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="w-[260px] rounded-xl border-[#E8EDF4] p-2 shadow-[0_12px_32px_-12px_rgba(15,23,42,0.25)]"
      >
        <div className="px-2.5 pb-1.5 pt-1 text-[11px] font-bold uppercase tracking-[0.09em] text-[#64748B]">
          Prototype · simulate an inbound reply
        </div>
        <DropdownMenuItem
          className={SIMULATE_ITEM}
          onSelect={() => void onAccept()}
        >
          <MessageCircle />
          Shipper accepts the memo
        </DropdownMenuItem>
        {[
          'Shipper rejects the memo',
          'Memo expires',
          'Shipper cancels the load',
        ].map((label) => (
          <DropdownMenuItem
            key={label}
            className={SIMULATE_ITEM}
            onSelect={notYet}
          >
            <MessageCircle />
            {label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/**
 * Placement console v2 — the load page (ADM-PLC-010, handover prototype): Back to Placement, the
 * header card, five tabs (`?tab=` picks one, so alerts and the queue open the right place) and
 * every drawer. The header refreshes every 15 seconds.
 */
export function PlacementLoadScreen({ sourcingId }: { sourcingId: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const now = useNow();
  const [drawer, setDrawer] = React.useState<LoadDrawer | null>(null);
  const [pendingRevise, setPendingRevise] = React.useState<{
    partnerId: string;
    price: number;
  } | null>(null);

  const {
    data: header,
    isLoading,
    isError,
    error,
  } = useGetPlacementHeaderQuery(sourcingId, {
    pollingInterval: LOAD_POLL_MS,
    skipPollingIfUnfocused: true,
  });
  const [claim, { isLoading: claiming }] = useClaimLoadMutation();

  const requested = searchParams.get('tab');
  const tab: LoadPageTab = isTab(requested)
    ? requested
    : header
      ? defaultTab(header.status)
      : 'brokers_and_bids';

  const openTab = React.useCallback(
    (next: LoadPageTab) => {
      const params = new URLSearchParams(searchParams.toString());
      params.set('tab', next);
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    },
    [pathname, router, searchParams]
  );

  const api = React.useMemo<LoadPageApi | null>(
    () =>
      header
        ? {
            header,
            now,
            open: setDrawer,
            close: () => setDrawer(null),
            openTab,
            revise: (partnerId, price) => {
              setPendingRevise({ partnerId, price });
              openTab('brokers_and_bids');
              toast.info(
                'Edit the price in the send bar, then send the revised bid'
              );
            },
            pendingRevise,
          }
        : null,
    [header, now, openTab, pendingRevise]
  );

  const onClaim = async () => {
    try {
      await claim(sourcingId).unwrap();
      toast.success(`${header?.loadCode ?? 'The load'} is yours`);
    } catch (claimError) {
      toast.error(getApiErrorMessage(claimError));
    }
  };

  if (isLoading) {
    return <PlacementLoadSkeleton />;
  }
  if (isError || !header || !api) {
    return (
      <PlEmpty title="This load could not be opened">
        {getApiErrorMessage(error)}
      </PlEmpty>
    );
  }

  const { actions } = header;
  const accepted = header.status === 'memo_accepted';
  const open = (next: LoadDrawer) => () => setDrawer(next);

  const buttons = accepted ? (
    <>
      <PlButton kind="line" onClick={open({ kind: 'contacts' })}>
        <Phone />
        Contacts
      </PlButton>
      {actions.truckCancelled ? (
        <PlButton kind="dgr" onClick={open({ kind: 'truck_cancelled' })}>
          Truck cancelled
        </PlButton>
      ) : null}
    </>
  ) : (
    <>
      {actions.claim ? (
        <PlButton
          kind="pri"
          isLoading={claiming}
          onClick={() => void onClaim()}
        >
          Claim this load
        </PlButton>
      ) : null}
      {actions.reassign || actions.moveLoad ? (
        <PlButton kind="line" onClick={open({ kind: 'reassign' })}>
          <Repeat />
          Reassign
        </PlButton>
      ) : null}
      {actions.extendBidding ? (
        <PlButton kind="line" onClick={open({ kind: 'extend' })}>
          <Clock />
          Extend bidding
        </PlButton>
      ) : null}
      {actions.contacts ? (
        <PlButton kind="line" onClick={open({ kind: 'contacts' })}>
          <Phone />
          Contacts
        </PlButton>
      ) : null}
      {actions.markLost ? (
        <PlButton kind="dgr" onClick={open({ kind: 'lost' })}>
          Mark lost
        </PlButton>
      ) : null}
      {actions.cancelLoad ? (
        <PlButton kind="dgr" onClick={open({ kind: 'cancel' })}>
          Cancel load
        </PlButton>
      ) : null}
      {header.status === 'memo_sent' && header.canAct ? (
        <SimulateReply sourcingId={sourcingId} open={setDrawer} />
      ) : null}
    </>
  );

  const bidCount = header.stepper
    .find((step) => step.step === 'collect_bids')
    ?.summary.match(/^(\d+) bid/)?.[1];

  return (
    <LoadPageProvider value={api}>
      <div className="flex flex-col pb-16">
        <Link
          href="/placement"
          className="mb-3.5 inline-flex w-fit items-center gap-1.5 py-1 text-[13px] font-semibold text-[#5C6779] hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          Back to Placement
        </Link>

        <LoadHeaderCard
          header={header}
          now={now}
          actions={buttons}
          onOpenTab={openTab}
        />

        <PageTabs
          className="mb-[18px] mt-[22px]"
          value={tab}
          onChange={openTab}
          items={LOAD_PAGE_TABS.map((id) => ({
            id,
            label: LOAD_TAB_LABELS[id],
            ...(id === 'brokers_and_bids'
              ? { count: Number(bidCount ?? 0) }
              : {}),
          }))}
        />

        {tab === 'brokers_and_bids' ? (
          <BrokersAndBidsTab />
        ) : tab === 'shipper_bid' ? (
          <ShipperBidTab />
        ) : tab === 'truck_and_driver' ? (
          <TruckAndDriverTab />
        ) : tab === 'load_memo' ? (
          <LoadMemoTab />
        ) : (
          <TimelineTab />
        )}

        <LoadDrawers drawer={drawer} />
        {drawer?.kind === 'history' ? (
          <BrokerBidHistoryDrawer
            open
            onClose={() => setDrawer(null)}
            load={{ id: sourcingId, primaryLabel: header.loadCode }}
            bid={{ partnerId: drawer.partnerId, brokerName: drawer.name }}
          />
        ) : null}
      </div>
    </LoadPageProvider>
  );
}
