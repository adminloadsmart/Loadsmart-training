'use client';

import * as React from 'react';
import {
  Ban,
  CircleCheck,
  Clock,
  Hand,
  Repeat,
  Send,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { toast } from 'sonner';

import { useLoadPage } from '@/components/placement/load/LoadPageContext';
import {
  KvList,
  Plate,
  PlAlert,
  PlButton,
  PlCard,
  PlEmpty,
  PL_LABEL,
  PL_MUTED,
} from '@/components/placement/ui/pl';
import { CHECKLIST_LABELS } from '@/data/placement-v2-content';
import { usePlacementLoadDetail } from '@/hooks/usePlacementLoadDetail';
import { getApiErrorMessage } from '@/lib/api/getApiErrorMessage';
import { istDateTime } from '@/lib/placement/clocks';
import { cn } from '@/lib/utils';
import {
  useGetMemoChecklistQuery,
  useRemindBrokerMutation,
  useSendLoadMemoMutation,
} from '@/store/api/placementApi';
import type { ChecklistItem, PlacementStatus } from '@/types/placement-v2';
import { LoadTabSkeleton } from '@/components/placement/load/PlacementLoadSkeleton';

/** Statuses after the shipper agreed a rate: the truck and driver are worked here. */
const OPEN_STATUSES: PlacementStatus[] = [
  'truck_and_driver',
  'memo_sent',
  'memo_expired',
  'memo_accepted',
];

const MONTH = new Intl.DateTimeFormat('en-IN', {
  month: 'short',
  year: 'numeric',
});
const validTill = (date: string | undefined, verb = 'Valid till') =>
  date ? `${verb} ${MONTH.format(new Date(date))}` : '—';

const FULL_DATE = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});
const fullDate = (date: string | undefined) =>
  date ? FULL_DATE.format(new Date(date)) : '—';

/** "Owner on RC matches broker" … — the six Vahan checks, each with its date. */
const VAHAN_BOXES: { label: string; key: string; verb?: string }[] = [
  { label: 'RC', key: 'rcValidTo' },
  { label: 'Fitness', key: 'fitnessValidTo' },
  { label: 'Insurance', key: 'insuranceValidTo' },
  { label: 'PUCC', key: 'pucValidTo' },
  { label: 'National permit', key: 'permitValidTo' },
  { label: 'Road tax', key: 'roadTaxValidTo', verb: 'Paid till' },
];

/**
 * Truck and driver (ADM-PLC-013, handover prototype tabTruck): the truck with its six Vahan checks
 * (Change truck), the driver with the Sarathi answer (Enter / Edit driver, Verified by hand when the
 * government system is down), "Before the memo can go" with Send load memo, and what Tracking
 * will need. DL photos stay with Placement; the memo carries the DL number only.
 */
export function TruckAndDriverTab() {
  const { header, open, openTab } = useLoadPage();
  const { sourcingId } = header;
  const opened = OPEN_STATUSES.includes(header.status);
  const { load, actions, isLoading, isError, error } = usePlacementLoadDetail(
    opened ? sourcingId : ''
  );
  const { data: checklist } = useGetMemoChecklistQuery(sourcingId, {
    skip: !opened,
  });
  const [remind, { isLoading: reminding }] = useRemindBrokerMutation();
  const [sendMemo, { isLoading: sending }] = useSendLoadMemoMutation();
  const [rerunning, setRerunning] = React.useState(false);

  if (!opened) {
    return (
      <PlCard>
        <PlEmpty
          icon={<Truck />}
          title="Truck and driver open once the shipper accepts Loadsmart's bid"
        >
          The broker then gets LS_N_0107, Vehicle confirmed at the agreed rate,
          with a form for driver details.
        </PlEmpty>
      </PlCard>
    );
  }
  if (isLoading) {
    return <LoadTabSkeleton label="Loading the truck and driver" />;
  }
  if (isError || !load) {
    return (
      <PlCard>
        <PlEmpty title="Truck and driver could not be loaded">
          {getApiErrorMessage(error)}
        </PlEmpty>
      </PlCard>
    );
  }

  const active = header.status !== 'memo_accepted';
  const canWork = header.canAct && active;
  const { truckDriver } = load;
  const truckCheck = load.memoDetail.checks?.truck ?? null;
  const driverCheck = load.memoDetail.checks?.driver ?? null;
  const papers = (truckCheck?.papers ?? {}) as Record<
    string,
    string | undefined
  >;
  const truckHand = truckCheck?.source === 'manual';
  const driverHand = driverCheck?.source === 'manual';
  const hasDriver = Boolean(truckDriver.driverName && truckDriver.driverPhone);
  const brokerName =
    header.partner?.name ?? load.rateHandoff.broker?.name ?? '—';
  const photosIn = Boolean(
    load.memoDetail.licencePhotos.front && load.memoDetail.licencePhotos.back
  );

  const onRemind = async () => {
    try {
      await remind(sourcingId).unwrap();
      toast.success('Reminder sent to the broker (LS_N_0107)');
    } catch (remindError) {
      toast.error(getApiErrorMessage(remindError));
    }
  };

  /** "Recheck automatically": retries Vahan / Sarathi instead of going to Verified by hand — only
   *  useful while a check is still unavailable; a manual pass already stands for the subject. */
  const onRerun = async () => {
    setRerunning(true);
    try {
      await actions.rerunChecks();
    } catch {
      // Toasted by the hook.
    } finally {
      setRerunning(false);
    }
  };

  const onSendMemo = async () => {
    try {
      await sendMemo(sourcingId).unwrap();
      toast.success('Load memo sent. It expires in 1 hour.');
      openTab('load_memo');
    } catch (sendError) {
      toast.error(getApiErrorMessage(sendError));
    }
  };

  return (
    <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
      <div className="flex flex-col gap-5">
        <PlCard
          title="Truck"
          actions={
            canWork ? (
              <>
                {truckCheck?.status === 'unavailable' &&
                truckDriver.truckNumber ? (
                  <PlButton
                    small
                    isLoading={rerunning}
                    onClick={() => void onRerun()}
                  >
                    <ShieldCheck />
                    Recheck Vahan
                  </PlButton>
                ) : null}
                {checklist?.truckManualAllowed && truckDriver.truckNumber ? (
                  <PlButton
                    small
                    onClick={() => open({ kind: 'verify_truck_hand' })}
                  >
                    <Hand />
                    Verified by hand
                  </PlButton>
                ) : null}
                {truckDriver.truckNumber ? (
                  <PlButton
                    small
                    onClick={() => open({ kind: 'change_truck' })}
                  >
                    <Repeat />
                    Change truck
                  </PlButton>
                ) : null}
              </>
            ) : null
          }
        >
          {truckDriver.truckNumber ? (
            <>
              <div className="mb-3 flex flex-wrap items-center gap-3.5">
                <Plate large>{truckDriver.truckNumber}</Plate>
                <span>{header.requirement.truck.type ?? '—'}</span>
                <span className={PL_MUTED}>Broker: {brokerName}</span>
              </div>
              {truckCheck?.status === 'failed' ? (
                <PlAlert tone="red" icon={<Ban />} className="mb-3">
                  <b>
                    Vahan:{' '}
                    {truckCheck.failures?.join('; ') || 'the truck failed'}.
                  </b>{' '}
                  This blocks the memo. LS_N_0108, Truck can&apos;t be used,
                  went to the broker with a Send new truck form. Or change the
                  truck.
                </PlAlert>
              ) : null}
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {VAHAN_BOXES.map((box) => (
                  <div
                    key={box.label}
                    className="rounded-[10px] border border-[#E8EDF4] bg-[#FBFCFE] px-2.5 py-2"
                  >
                    <div className={cn(PL_LABEL, 'flex items-center gap-1.5')}>
                      <i
                        className={cn(
                          'inline-block size-[7px] rounded-full',
                          truckCheck?.status === 'failed'
                            ? 'bg-[#C81E1E]'
                            : truckCheck?.status === 'passed'
                              ? 'bg-green-600'
                              : 'bg-slate-300'
                        )}
                      />
                      {box.label}
                    </div>
                    <div className="mt-0.5 text-[13px] font-semibold">
                      {validTill(papers[box.key], box.verb)}
                    </div>
                  </div>
                ))}
              </div>
              <div
                className={cn(
                  'mt-2 flex items-center gap-[5px] text-[11.5px] font-semibold',
                  truckHand ? 'text-amber-700' : 'text-teal-700'
                )}
              >
                {truckHand ? (
                  <Hand className="size-[13px]" />
                ) : (
                  <ShieldCheck className="size-[13px]" />
                )}
                {truckHand
                  ? 'Verified by hand'
                  : truckCheck?.status === 'unavailable'
                    ? 'Vahan could not be reached — verify by hand to continue'
                    : `Vahan · fetched ${istDateTime(truckCheck?.checkedAt ?? null)}`}
              </div>
            </>
          ) : (
            <p className={PL_MUTED}>No truck on the load yet.</p>
          )}
        </PlCard>

        <PlCard
          title="Driver"
          actions={
            canWork ? (
              <>
                {driverCheck?.status === 'unavailable' && hasDriver ? (
                  <PlButton
                    small
                    isLoading={rerunning}
                    onClick={() => void onRerun()}
                  >
                    <ShieldCheck />
                    Recheck Sarathi
                  </PlButton>
                ) : null}
                {checklist?.driverManualAllowed && hasDriver ? (
                  <PlButton
                    small
                    onClick={() => open({ kind: 'verify_dl_hand' })}
                  >
                    <Hand />
                    Verified by hand
                  </PlButton>
                ) : null}
                <PlButton
                  small
                  kind={hasDriver ? 'line' : 'pri'}
                  onClick={() => open({ kind: 'driver' })}
                >
                  {hasDriver ? 'Edit driver' : 'Enter driver'}
                </PlButton>
              </>
            ) : null
          }
        >
          {hasDriver ? (
            <>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {[
                  { label: 'Name', value: truckDriver.driverName },
                  { label: 'Mobile', value: truckDriver.driverPhone },
                  {
                    label: 'DL number',
                    value: truckDriver.licenceNumber,
                    mono: true,
                  },
                  {
                    label: 'Date of birth',
                    value: truckDriver.dateOfBirth
                      ? truckDriver.dateOfBirth.split('-').reverse().join('/')
                      : null,
                  },
                  {
                    label: 'Licence class',
                    value: driverCheck?.licence?.licenceClass ?? '—',
                  },
                  {
                    label: 'Valid till',
                    value: fullDate(
                      driverCheck?.licence?.validUntil ?? undefined
                    ),
                  },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="min-w-0 rounded-xl border border-[#E8EDF4] bg-[#FBFCFE] px-3 py-2.5"
                  >
                    <div className={PL_LABEL}>{item.label}</div>
                    <div
                      className={cn(
                        'mt-[3px] break-words font-semibold',
                        item.mono && 'font-mono text-[13px]'
                      )}
                    >
                      {item.value || '—'}
                    </div>
                  </div>
                ))}
              </div>
              {driverCheck?.status === 'failed' ? (
                <PlAlert tone="red" icon={<Ban />} className="mt-3">
                  <b>
                    Sarathi:{' '}
                    {driverCheck.failures?.join('; ') || 'the licence failed'}.
                  </b>{' '}
                  This blocks the memo. LS_N_0108B, Driver can&apos;t be used,
                  went to the broker automatically with a Send new driver form.
                  Or enter another driver yourself.
                </PlAlert>
              ) : (
                <div
                  className={cn(
                    'mt-2 flex items-center gap-[5px] text-[11.5px] font-semibold',
                    driverHand ? 'text-amber-700' : 'text-teal-700'
                  )}
                >
                  {driverHand ? (
                    <Hand className="size-[13px]" />
                  ) : (
                    <ShieldCheck className="size-[13px]" />
                  )}
                  {driverHand
                    ? 'Verified by hand'
                    : driverCheck?.status === 'passed'
                      ? 'Sarathi · verified · name on DL matches'
                      : driverCheck?.status === 'unavailable'
                        ? 'Sarathi is not responding — verify by hand to continue'
                        : 'Sarathi check pending'}
                </div>
              )}
              <div className={cn(PL_MUTED, 'mt-2')}>
                {photosIn
                  ? 'DL front and back photos are in. They stay with Placement; the memo carries the DL number only.'
                  : 'DL front and back photos are missing. Add them with Edit driver.'}
              </div>
            </>
          ) : (
            <PlAlert tone="amber" icon={<Clock />} className="items-start">
              Waiting for {brokerName} to send driver details on the form in
              LS_N_0107. The form asks for name, mobile and DL front and back
              photos. A reminder goes automatically at 15 minutes; call him at
              30.
              {canWork && header.status === 'truck_and_driver' ? (
                <div className="mt-2">
                  <PlButton
                    small
                    isLoading={reminding}
                    onClick={() => void onRemind()}
                  >
                    Remind broker
                  </PlButton>
                </div>
              ) : null}
            </PlAlert>
          )}
        </PlCard>
      </div>

      <div className="flex flex-col gap-5">
        <PlCard title="Before the memo can go" bodyClassName="pt-2">
          <ul className="m-0 list-none p-0">
            {(Object.keys(CHECKLIST_LABELS) as ChecklistItem[]).map((item) => {
              const done = checklist?.items[item] ?? false;
              return (
                <li
                  key={item}
                  className={cn(
                    'flex items-center gap-2.5 border-b border-[#E8EDF4] py-[9px] text-[13.5px] last:border-b-0',
                    !done && 'text-[#5C6779]'
                  )}
                >
                  {done ? (
                    <CircleCheck className="size-[18px] shrink-0 text-green-600" />
                  ) : (
                    <Clock className="size-[18px] shrink-0 text-slate-300" />
                  )}
                  {CHECKLIST_LABELS[item]}
                </li>
              );
            })}
          </ul>
          {checklist?.callRateDisputed ? (
            <PlAlert tone="amber" className="mt-3">
              The shipper disputed the rate agreed on the call. The memo can
              still go; call him first.
            </PlAlert>
          ) : null}
          {header.canAct && header.status === 'truck_and_driver' ? (
            <PlButton
              kind="pri"
              className="mt-3 w-full"
              disabled={!checklist?.canSendMemo}
              isLoading={sending}
              onClick={() => void onSendMemo()}
            >
              <Send />
              Send load memo
            </PlButton>
          ) : null}
        </PlCard>
        <PlCard title="For Tracking">
          <KvList
            items={[
              { label: 'Driver app', value: '—' },
              { label: 'SIM consent', value: '—' },
            ]}
          />
        </PlCard>
      </div>
    </div>
  );
}
