'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Bell } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/admin/ui/Button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from '@/components/admin/ui/Sheet';
import { ALERTS_POLL_MS } from '@/data/placement-v2-content';
import { getApiErrorMessage } from '@/lib/api/getApiErrorMessage';
import { cn } from '@/lib/utils';
import {
  useClaimLoadMutation,
  useGetStaffAlertsQuery,
  useMarkAllStaffAlertsReadMutation,
  useMarkStaffAlertReadMutation,
} from '@/store/api/placementApi';
import { useAppSelector } from '@/store/hooks';
import type { StaffAlert } from '@/types/placement-v2';

const ACTION_LABELS: Record<string, string> = {
  claim: 'Claim',
  call_shipper: 'Call shipper',
  call_broker: 'Call broker',
};

const IST_DAY = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' });
const TIME = new Intl.DateTimeFormat('en-IN', {
  hour: '2-digit',
  minute: '2-digit',
  hour12: true,
  timeZone: 'Asia/Kolkata',
});

/**
 * The bell in the top bar and its alerts panel (ADM-PLC-002, Figma 1:2379): "Needs you first"
 * (unread), then "Earlier today", each with a button that opens the load at the right place.
 * Read from the member's own inbox, every 30 seconds.
 */
export function StaffAlertsBell() {
  const router = useRouter();
  const isAuthenticated = useAppSelector((state) => state.auth.isAuthenticated);
  const [open, setOpen] = React.useState(false);
  const { data } = useGetStaffAlertsQuery(undefined, {
    skip: !isAuthenticated,
    pollingInterval: ALERTS_POLL_MS,
    skipPollingIfUnfocused: true,
  });
  const [markRead] = useMarkStaffAlertReadMutation();
  const [markAllRead, { isLoading: markingAll }] =
    useMarkAllStaffAlertsReadMutation();
  const [claim] = useClaimLoadMutation();

  const items = data?.items ?? [];
  const today = IST_DAY.format(new Date());
  const needsYou = items.filter((item) => !item.readAt);
  const earlier = items.filter(
    (item) => item.readAt && IST_DAY.format(new Date(item.createdAt)) === today
  );

  const act = async (alert: StaffAlert) => {
    if (!alert.readAt) void markRead(alert.id);
    const sourcingId = alert.metadata.sourcingId;
    if (alert.metadata.action === 'claim' && sourcingId) {
      try {
        await claim(sourcingId).unwrap();
        toast.success('Claimed');
      } catch (error) {
        toast.error(getApiErrorMessage(error));
        return;
      }
    }
    if (sourcingId) {
      setOpen(false);
      router.push(
        `/placement/${sourcingId}${alert.metadata.tab ? `?tab=${alert.metadata.tab}` : ''}`
      );
    }
  };

  const renderGroup = (title: string, group: StaffAlert[]) =>
    group.length ? (
      <section className="flex flex-col">
        <h3 className="px-5 pb-1 pt-4 text-[10.5px] font-bold uppercase tracking-[0.06em] text-muted-foreground">
          {title}
        </h3>
        <ul className="divide-y divide-border">
          {group.map((alert) => (
            <li
              key={alert.id}
              className={cn('px-5 py-3', !alert.readAt && 'bg-primary/5')}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[12.5px] font-semibold text-foreground">
                    {alert.title}
                  </div>
                  <p className="mt-0.5 text-[11.5px] text-muted-foreground">
                    {alert.body}
                  </p>
                </div>
                <span className="shrink-0 text-[10.5px] text-muted-foreground/80">
                  {TIME.format(new Date(alert.createdAt))}
                </span>
              </div>
              {alert.metadata.sourcingId ? (
                <Button
                  variant="ghost"
                  size="xs"
                  className="-ml-2.5 mt-1 text-primary"
                  onClick={() => void act(alert)}
                >
                  {ACTION_LABELS[alert.metadata.action ?? ''] ?? 'Open'} →
                </Button>
              ) : null}
            </li>
          ))}
        </ul>
      </section>
    ) : null;

  const unread = data?.unread ?? 0;

  return (
    <>
      <button
        type="button"
        aria-label={`Alerts${unread ? `, ${unread} unread` : ''}`}
        onClick={() => setOpen(true)}
        className="relative rounded-lg border border-border p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      >
        <Bell className="h-[17px] w-[17px]" />
        {unread > 0 ? (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-destructive-foreground">
            {unread > 99 ? '99+' : unread}
          </span>
        ) : null}
      </button>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent
          side="right"
          className="flex w-[min(92vw,460px)] flex-col gap-0 p-0"
        >
          <div className="flex shrink-0 items-start justify-between gap-3 border-b border-border px-5 py-4 pr-12">
            <div>
              <SheetTitle>Alerts</SheetTitle>
              <SheetDescription>
                Needs you first · then earlier today
              </SheetDescription>
            </div>
            {unread ? (
              <Button
                variant="ghost"
                size="xs"
                isLoading={markingAll}
                onClick={() => void markAllRead()}
              >
                Mark all read
              </Button>
            ) : null}
          </div>
          <div className="flex-1 overflow-y-auto pb-4">
            {needsYou.length || earlier.length ? (
              <>
                {renderGroup('Needs you first', needsYou)}
                {renderGroup('Earlier today', earlier)}
              </>
            ) : (
              <div className="m-5 rounded-lg border border-dashed border-border p-6 text-center">
                <b className="block text-sm text-foreground">
                  Nothing needs you
                </b>
                <span className="text-xs text-muted-foreground">
                  New bids, shipper answers and memo updates land here.
                </span>
              </div>
            )}
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
