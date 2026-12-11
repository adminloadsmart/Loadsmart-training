'use client';

import * as React from 'react';
import { CircleCheck, Clock, FileText, Send } from 'lucide-react';
import { toast } from 'sonner';

import { MemoDocumentCard } from '@/components/placement/detail/MemoDocumentCard';
import { addressLine } from '@/components/placement/load/LoadHeaderCard';
import { useLoadPage } from '@/components/placement/load/LoadPageContext';
import {
  Countdown,
  KvList,
  Plate,
  PlAlert,
  PlButton,
  PlCard,
  PlEmpty,
  PlPill,
  PL_MUTED,
  WhatsAppPreview,
  type PlTone,
} from '@/components/placement/ui/pl';
import { usePlacementLoadDetail } from '@/hooks/usePlacementLoadDetail';
import { getApiErrorMessage } from '@/lib/api/getApiErrorMessage';
import {
  ago,
  istDateTime,
  istDateTimeFull,
  istTime,
  rupees,
} from '@/lib/placement/clocks';
import { cn } from '@/lib/utils';
import {
  useGetMemoAfterAcceptanceQuery,
  useGetMemoChecklistQuery,
  useSendLoadMemoMutation,
  useWithdrawMemoMutation,
} from '@/store/api/placementApi';
import { LoadTabSkeleton } from '@/components/placement/load/PlacementLoadSkeleton';
import { LOAD_POLL_MS } from '@/data/placement-v2-content';

const MEMO_STATUS: Record<string, { label: string; tone: PlTone }> = {
  sent: { label: 'Sent', tone: 'blue' },
  expired: { label: 'Expired', tone: 'red' },
  accepted: { label: 'Accepted', tone: 'green' },
  withdrawn: { label: 'Withdrawn', tone: 'grey' },
  superseded: { label: 'Replaced', tone: 'grey' },
  rejected: { label: 'Rejected', tone: 'red' },
};

/** "1 hour" / "90 minutes" — Settings' configured memo expiry window, read off the load (it is a
 *  snapshot of what Settings held when the load was posted, not whatever Settings holds now). */
const expiryWindowLabel = (minutes: number) =>
  minutes % 60 === 0
    ? `${minutes / 60} hour${minutes === 60 ? '' : 's'}`
    : `${minutes} minutes`;

/**
 * Load memo (ADM-PLC-014, handover prototype tabMemo): the memo as the shipper sees it (DL number
 * only — the DL photos never leave Placement, doc §3.6), the LS_N_0069 message, delivery and
 * expiry with Mark confirmed by shipper and Withdraw, Resend or Accept on his behalf once it
 * expired, and what happens on acceptance.
 */
export function LoadMemoTab() {
  const { header, now, open, openTab } = useLoadPage();
  const { sourcingId } = header;
  const { load, isLoading, isError, error, actions } =
    usePlacementLoadDetail(sourcingId);
  const { data: checklist } = useGetMemoChecklistQuery(sourcingId, {
    skip: header.status !== 'truck_and_driver',
  });
  // "On acceptance": each line ticked once it really happened (messages sent, load moved on).
  const { data: afterAcceptance } = useGetMemoAfterAcceptanceQuery(sourcingId, {
    pollingInterval: LOAD_POLL_MS,
  });
  const [sendMemo, { isLoading: sending }] = useSendLoadMemoMutation();
  const [withdraw, { isLoading: withdrawing }] = useWithdrawMemoMutation();
  const [confirming, setConfirming] = React.useState(false);

  if (isLoading) {
    return <LoadTabSkeleton label="Loading the memo" />;
  }
  if (isError || !load) {
    return (
      <PlCard>
        <PlEmpty title="The memo could not be loaded">
          {getApiErrorMessage(error)}
        </PlEmpty>
      </PlCard>
    );
  }

  const memo = load.memoDetail.document;
  if (!memo && header.status !== 'truck_and_driver') {
    return (
      <PlCard>
        <PlEmpty icon={<FileText />} title="No load memo yet">
          The memo is sent once the rate is agreed and the truck and driver are
          verified.
        </PlEmpty>
      </PlCard>
    );
  }

  const { truckDriver } = load;
  const price =
    header.pricing.stage === 'with_shipper'
      ? header.pricing.loadsmartBid
      : load.rateHandoff.shipperPrice;
  const terms = header.requirement.terms;
  const termsLine = [
    terms.advancePercent !== null ? `${terms.advancePercent}% advance` : null,
    terms.balancePaidBy ? `balance by ${terms.balancePaidBy}` : null,
    terms.creditDays !== null ? `${terms.creditDays} days credit` : null,
  ]
    .filter(Boolean)
    .join(' · ');
  const status = memo ? (MEMO_STATUS[memo.status] ?? MEMO_STATUS.sent) : null;
  const accepted = header.status === 'memo_accepted';
  const live = memo?.status === 'sent' && new Date(memo.expiresAt) > now;
  const expired =
    memo && (memo.status === 'expired' || (memo.status === 'sent' && !live));

  const onSend = async () => {
    try {
      await sendMemo(sourcingId).unwrap();
      toast.success('Load memo sent. It expires in 1 hour.');
    } catch (sendError) {
      toast.error(getApiErrorMessage(sendError));
    }
  };

  const onConfirm = async () => {
    setConfirming(true);
    try {
      await actions.confirmMemo();
    } catch (confirmError) {
      // "Mark confirmed needs a logged call with the shipper on this load."
      const reason = (
        confirmError as { data?: { error?: { details?: { reason?: string } } } }
      )?.data?.error?.details?.reason;
      if (reason === 'shipper_call_required') open({ kind: 'shipper_call' });
    } finally {
      setConfirming(false);
    }
  };

  const onWithdraw = async () => {
    try {
      await withdraw({
        sourcingId,
        loadId: header.loadId,
        reason: 'Withdrawn by Placement from the load page',
      }).unwrap();
      toast.success(
        'Load memo withdrawn; the buttons on LS_N_0069 stop working'
      );
    } catch (withdrawError) {
      toast.error(getApiErrorMessage(withdrawError));
    }
  };

  const rows: { label: string; value: React.ReactNode }[] = [
    { label: 'Shipper', value: header.shipper.name ?? '—' },
    {
      label: 'From',
      value: addressLine(
        header.requirement.pickupParts,
        header.requirement.pickup
      ),
    },
    {
      label: 'To',
      value: addressLine(header.requirement.dropParts, header.requirement.drop),
    },
    { label: 'Reporting', value: istDateTime(header.clocks.reportingAt) },
    {
      label: 'Truck and goods',
      value: [
        header.requirement.truck.type,
        header.requirement.goods,
        header.requirement.weightTonnes
          ? `${header.requirement.weightTonnes} MT`
          : null,
      ]
        .filter(Boolean)
        .join(' · '),
    },
    {
      label: 'Truck number',
      value: truckDriver.truckNumber ? (
        <Plate>{truckDriver.truckNumber}</Plate>
      ) : (
        '—'
      ),
    },
    {
      label: 'Driver',
      value: truckDriver.driverName ? (
        `${truckDriver.driverName} · ${truckDriver.driverPhone ?? '—'}`
      ) : (
        <span className={PL_MUTED}>Pending</span>
      ),
    },
    {
      label: 'DL number',
      value: truckDriver.licenceNumber ? (
        <span className="font-mono">{truckDriver.licenceNumber}</span>
      ) : (
        '—'
      ),
    },
    { label: 'Rate', value: rupees(price) },
    { label: 'Advance and balance', value: termsLine || '—' },
  ];

  return (
    <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
      <PlCard
        title="Memo as the shipper sees it"
        actions={<span className={PL_MUTED}>PDF sent with LS_N_0069</span>}
      >
        <div className="overflow-hidden rounded-xl border border-[#E8EDF4]">
          <div className="flex items-center gap-2.5 border-b border-[#E8EDF4] bg-[#FBFCFE] px-4 py-3">
            <span className="font-semibold">Load memo · {header.loadCode}</span>
            <PlPill tone="grey" plain>
              Version {memo?.version ?? 1}
            </PlPill>
            <span className="flex-1" />
            {status ? (
              <PlPill tone={expired ? 'red' : status.tone}>
                {expired ? 'Expired' : status.label}
              </PlPill>
            ) : (
              <PlPill tone="grey">Draft</PlPill>
            )}
          </div>
          <dl className="m-0 grid grid-cols-[170px_1fr]">
            {rows.map((row, index) => (
              <React.Fragment key={row.label}>
                <dt
                  className={cn(
                    'm-0 border-b border-[#E8EDF4] px-4 py-[9px] text-[13.5px] text-[#64748B]',
                    index === rows.length - 1 && 'border-b-0'
                  )}
                >
                  {row.label}
                </dt>
                <dd
                  className={cn(
                    'm-0 border-b border-[#E8EDF4] px-4 py-[9px] text-[13.5px] font-semibold',
                    index === rows.length - 1 && 'border-b-0'
                  )}
                >
                  {row.value}
                </dd>
              </React.Fragment>
            ))}
          </dl>
        </div>
        <div className="mt-4">
          <WhatsAppPreview
            template="LS_N_0069"
            document={{
              name: `Load memo ${header.loadCode}.pdf`,
              detail: 'DL number only · photos stay with Loadsmart',
            }}
            text={`📄 *Your load memo is ready*\n\n📍 ${header.lane.from ?? '—'} → ${
              header.lane.to ?? '—'
            }\n🚛 Truck: *${truckDriver.truckNumber ?? '—'}*\n👤 Driver: ${
              truckDriver.driverName ?? '—'
            }\n📞 Mobile: ${truckDriver.driverPhone ?? '—'}\n🪪 DL: ${
              truckDriver.licenceNumber ?? '—'
            }\n💰 Rate: *${rupees(price)}*\n\n⏰ Accept by *${
              memo ? istTime(memo.expiresAt) : '—'
            }* to confirm the truck.`}
            buttons={['Accept memo', 'Reject memo']}
            note={
              (memo?.version ?? 1) > 1
                ? 'A new version is titled “Accept the updated load memo”; buttons on older versions stop working.'
                : undefined
            }
          />
        </div>
        {memo ? (
          <div className="mt-4">
            <MemoDocumentCard memo={memo} />
          </div>
        ) : null}
      </PlCard>

      <div className="flex flex-col gap-5">
        <PlCard title="Delivery and expiry">
          {memo ? (
            <KvList
              items={[
                { label: 'Sent', value: istTime(memo.sentAt) },
                {
                  label: 'Expires',
                  value: (
                    <span className="inline-flex items-center gap-1.5">
                      {istTime(memo.expiresAt)}
                      {live ? (
                        <Countdown
                          at={memo.expiresAt}
                          now={now}
                          passed="Expired"
                        />
                      ) : null}
                    </span>
                  ),
                },
                ...(live
                  ? [
                      {
                        label: 'Reminder',
                        value: `${istTime(
                          new Date(
                            new Date(memo.expiresAt).getTime() - 20 * 60_000
                          ).toISOString()
                        )} (20 min left)`,
                      },
                    ]
                  : []),
                ...(memo.acceptedAt
                  ? [
                      {
                        label: 'Accepted',
                        value: istDateTimeFull(memo.acceptedAt),
                      },
                    ]
                  : []),
              ]}
            />
          ) : (
            <span className={PL_MUTED}>
              Not sent yet. Expires{' '}
              {expiryWindowLabel(load.memoDetail.expiryMinutes)} after sending.
            </span>
          )}

          {header.canAct && live ? (
            <>
              <div className="mt-3.5 flex flex-col items-start gap-2">
                <PlButton
                  isLoading={confirming}
                  onClick={() => void onConfirm()}
                >
                  Mark confirmed by shipper
                </PlButton>
                <PlButton
                  kind="ghost"
                  isLoading={withdrawing}
                  onClick={() => void onWithdraw()}
                >
                  Withdraw memo
                </PlButton>
              </div>
              <div className={cn(PL_MUTED, 'mt-3 text-[12.5px]')}>
                Mark confirmed needs a logged call with the shipper on this
                load.
              </div>
            </>
          ) : null}

          {header.canAct && expired && !accepted ? (
            <>
              <PlAlert tone="red" icon={<Clock />} className="mt-3.5">
                Expired {ago(memo!.expiresAt, now)}. The shipper has LS_N_0070
                with “I still want the truck”.
              </PlAlert>
              <div className="mt-3 flex flex-wrap gap-2.5">
                <PlButton
                  kind="pri"
                  isLoading={sending}
                  onClick={() => void onSend()}
                >
                  Resend memo
                </PlButton>
                <PlButton
                  isLoading={confirming}
                  onClick={() => void onConfirm()}
                >
                  Accept on his behalf after a call
                </PlButton>
              </div>
            </>
          ) : null}

          {header.canAct && !memo && header.status === 'truck_and_driver' ? (
            <>
              <PlButton
                kind="pri"
                className="mt-1.5"
                disabled={!checklist?.canSendMemo}
                isLoading={sending}
                onClick={() => void onSend()}
              >
                <Send />
                Send load memo
              </PlButton>
              {!checklist?.canSendMemo ? (
                <div className={cn(PL_MUTED, 'mt-2')}>
                  Finish the checklist on{' '}
                  <button
                    type="button"
                    className="font-semibold text-[#1D4FD8] hover:underline"
                    onClick={() => openTab('truck_and_driver')}
                  >
                    Truck and driver
                  </button>{' '}
                  first.
                </div>
              ) : null}
            </>
          ) : null}
        </PlCard>

        <PlCard title="On acceptance" bodyClassName="pt-2">
          <ul className="m-0 list-none p-0">
            {(afterAcceptance?.items ?? []).map((item) => (
              <li
                key={item.key}
                className={cn(
                  'flex items-center gap-2.5 border-b border-[#E8EDF4] py-[9px] text-[13.5px] last:border-b-0',
                  !item.done && 'text-[#5C6779]'
                )}
              >
                {item.done ? (
                  <CircleCheck className="size-[18px] shrink-0 text-green-600" />
                ) : (
                  <Clock className="size-[18px] shrink-0 text-slate-300" />
                )}
                {item.text}
              </li>
            ))}
          </ul>
        </PlCard>
      </div>
    </div>
  );
}
