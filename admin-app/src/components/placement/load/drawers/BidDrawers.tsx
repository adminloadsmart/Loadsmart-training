'use client';

import * as React from 'react';
import {
  Copy,
  Phone,
  Search,
  Send,
  ShieldCheck,
  TriangleAlert,
} from 'lucide-react';
import { toast } from 'sonner';

import { useLoadPage } from '@/components/placement/load/LoadPageContext';
import { pct } from '@/components/placement/load/LoadHeaderCard';
import {
  Field,
  KvGrid,
  KvList,
  Margin,
  Plate,
  PickRow,
  PlAlert,
  PlButton,
  PlDrawer,
  PlPill,
  Select,
  SubHead,
  TextArea,
  TextInput,
  WhatsAppPreview,
  PL_MUTED,
} from '@/components/placement/ui/pl';
import { NOT_LOWEST_REASON_LABELS } from '@/data/placement-v2-content';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { getApiErrorMessage } from '@/lib/api/getApiErrorMessage';
import { istDateTime, istTime, rupees } from '@/lib/placement/clocks';
import {
  lowestPriceAllowed,
  marginPercent,
  marginTone,
} from '@/lib/placement/pricing';
import {
  useAddBrokersMutation,
  useGetBrokersTableQuery,
  useRequestFloorApprovalMutation,
  useSearchBrokersQuery,
  useSendPlacementOfferMutation,
  useSendRateRequestMutation,
  useSetMinCutMutation,
  useVerifyBidTruckByHandMutation,
} from '@/store/api/placementApi';
import { useGetBrokersQuery } from '@/store/api/loadsmartOpsApi';
import type {
  BrokerSearchResult,
  BrokerTableRow,
  FloorApprovalKind,
  NotLowestReason,
} from '@/types/placement-v2';

const MONTH_YEAR = new Intl.DateTimeFormat('en-IN', {
  month: 'short',
  year: 'numeric',
});

// --- Price below the floor ----------------------------------------------------------------------

/** "Price below the floor" (ADM-PLC-028): the price, broker rate and margin, the lowest price the
 *  floor allows, and a note for Super Admin — or call the broker first. */
export function FloorDrawer({
  price,
  brokerRate,
  floorKind,
  partnerBidId,
  brokerPartnerId,
}: {
  price: number;
  brokerRate: number;
  floorKind: FloorApprovalKind;
  partnerBidId?: string;
  brokerPartnerId?: string;
}) {
  const { header, close, open } = useLoadPage();
  const [note, setNote] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);
  const [request, { isLoading }] = useRequestFloorApprovalMutation();
  const margin = marginPercent(price, brokerRate);

  const submit = async () => {
    if (!note.trim()) {
      setError('Add a note for Super Admin');
      return;
    }
    try {
      await request({
        sourcingId: header.sourcingId,
        kind: floorKind,
        ...(partnerBidId ? { partnerBidId } : {}),
        price,
        note: note.trim(),
      }).unwrap();
      toast.success('Sent to Super Admin');
      close();
    } catch (submitError) {
      toast.error(getApiErrorMessage(submitError));
    }
  };

  return (
    <PlDrawer
      open
      onClose={close}
      title="Price below the floor"
      sub={`ADM-PLC-028 · ${header.loadCode}`}
      footer={
        <>
          <PlButton kind="ghost" onClick={close}>
            Cancel
          </PlButton>
          <PlButton
            onClick={() =>
              open({ kind: 'log_call', partnerId: brokerPartnerId })
            }
          >
            <Phone />
            Call the broker first
          </PlButton>
          <PlButton
            kind="pri"
            isLoading={isLoading}
            onClick={() => void submit()}
          >
            <ShieldCheck />
            Send to Super Admin
          </PlButton>
        </>
      }
    >
      <KvGrid
        items={[
          { label: 'Price', value: rupees(price) },
          { label: 'Broker rate', value: rupees(brokerRate) },
          {
            label: 'Margin',
            value: <Margin percent={margin} tone="red" />,
          },
        ]}
      />
      <p className={`${PL_MUTED} mt-2.5`}>
        Floor is {pct(header.settings.marginFloorPercent)}. Lowest shipper price
        this rate allows:{' '}
        <b className="text-foreground">
          {rupees(lowestPriceAllowed(brokerRate, header.settings))}
        </b>
        . If Super Admin hasn&apos;t answered when bidding closes, call the
        shipper.
      </p>
      <Field
        label="Note for Super Admin"
        required
        error={error}
        className="mt-4"
      >
        <TextArea
          placeholder="Why this price is worth taking"
          value={note}
          onChange={(event) => setNote(event.target.value)}
        />
      </Field>
    </PlDrawer>
  );
}

// --- Not the lowest -----------------------------------------------------------------------------

/** "Send a bid that is not the lowest" (ADM-PLC-023): P1 is named; a reason is required. */
export function NotLowestDrawer({
  row,
  price,
}: {
  row: BrokerTableRow;
  price: number;
}) {
  const { header, close, openTab } = useLoadPage();
  const { data: table } = useGetBrokersTableQuery(header.sourcingId);
  const [reason, setReason] = React.useState<NotLowestReason | ''>('');
  const [note, setNote] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);
  const [send, { isLoading }] = useSendPlacementOfferMutation();
  const p1 = table?.rows.find((item) => item.bid?.rank === 1) ?? null;
  const bid = row.bid!;

  const submit = async () => {
    if (!reason) {
      setError('Choose a reason');
      return;
    }
    if (reason === 'other' && !note.trim()) {
      setError('Say why in the note');
      return;
    }
    try {
      await send({
        sourcingId: header.sourcingId,
        partnerBidId: bid.id,
        price,
        notLowestReason: reason,
        ...(reason === 'other' ? { reasonText: note.trim() } : {}),
        ...(reason !== 'other' && note.trim() ? { note: note.trim() } : {}),
      }).unwrap();
      toast.success(
        `Bid ${rupees(price)} sent to ${header.shipper.name ?? 'the shipper'}`
      );
      close();
      openTab('shipper_bid');
    } catch (submitError) {
      toast.error(getApiErrorMessage(submitError));
    }
  };

  return (
    <PlDrawer
      open
      onClose={close}
      title="Send a bid that is not the lowest"
      sub={`ADM-PLC-023 · ${header.loadCode}`}
      footer={
        <>
          <PlButton kind="ghost" onClick={close}>
            Cancel
          </PlButton>
          <PlButton
            kind="pri"
            isLoading={isLoading}
            onClick={() => void submit()}
          >
            <Send />
            Send to shipper
          </PlButton>
        </>
      }
    >
      {p1 ? (
        <PlAlert tone="amber" icon={<TriangleAlert />}>
          P1 is <b>{p1.name}</b> at {rupees(p1.bid?.rate)}
          {p1.bid?.vehicleNumber ? '' : ' (no truck number yet)'}. You picked{' '}
          {row.name} at {rupees(bid.rate)}.
        </PlAlert>
      ) : null}
      <Field label="Reason" required error={error} className="mt-4">
        <Select
          value={reason}
          onChange={(value) => setReason(value as NotLowestReason)}
          placeholder="Choose a reason"
          options={(
            Object.keys(NOT_LOWEST_REASON_LABELS) as NotLowestReason[]
          ).map((value) => ({ value, label: NOT_LOWEST_REASON_LABELS[value] }))}
        />
      </Field>
      <Field label="Note" required={reason === 'other'}>
        <TextArea
          value={note}
          onChange={(event) => setNote(event.target.value)}
        />
      </Field>
      <div className="mt-4 rounded-xl border border-[#E8EDF4] bg-[#FBFCFE] px-3.5 py-2.5">
        <KvList
          items={[
            { label: 'Price to shipper', value: rupees(price) },
            {
              label: 'Margin',
              value: (
                <Margin
                  percent={marginPercent(price, bid.rate)}
                  tone={marginTone(price, bid.rate, header.settings)}
                />
              ),
            },
            {
              label: 'Truck',
              value: bid.vehicleNumber ? (
                <Plate>{bid.vehicleNumber}</Plate>
              ) : (
                '—'
              ),
            },
          ]}
        />
      </div>
    </PlDrawer>
  );
}

// --- Send rate request ---------------------------------------------------------------------------

/** "Send rate request" (ADM-PLC-020): who gets it on WhatsApp, the call-only list, and exactly what
 *  brokers get (LS_N_0105 — area, city and pin only; no rate, shipper or load ID). */
export function SendRequestDrawer({ partnerIds }: { partnerIds: string[] }) {
  const { header, close } = useLoadPage();
  const { data: table } = useGetBrokersTableQuery(header.sourcingId);
  const [send, { isLoading }] = useSendRateRequestMutation();
  const rows = table?.rows ?? [];
  const targets = rows.filter(
    (row) => row.optedIn && partnerIds.includes(row.partnerId)
  );
  const callOnly = rows.filter((row) => !row.optedIn);
  const { requirement, clocks } = header;
  const place = (
    parts: typeof requirement.pickupParts,
    fallback: string | null
  ) =>
    parts
      ? [parts.area, [parts.city, parts.pin].filter(Boolean).join(' ')]
          .filter(Boolean)
          .join(', ')
      : (fallback ?? '—');

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(`Copied ${text}`);
    } catch {
      toast.error('Could not copy');
    }
  };

  const submit = async () => {
    try {
      const result = await send({
        sourcingId: header.sourcingId,
        body: { partnerIds: targets.map((row) => row.partnerId) },
      }).unwrap();
      const failed = result.recipients.filter((row) => row.status === 'failed');
      toast.success(
        `Rate request sent to ${result.sentCount} broker${result.sentCount === 1 ? '' : 's'} on WhatsApp`
      );
      if (failed.length) {
        toast.error(
          `Not sent to ${failed.map((row) => row.name ?? 'a broker').join(', ')}`
        );
      }
      close();
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  };

  const text = [
    '📋 *Rate request for your lane*',
    '',
    'As per your lane preferences with Loadsmart, here are the load details:',
    '',
    `📍 From: ${place(requirement.pickupParts, header.lane.from)}`,
    `🟢 To: ${place(requirement.dropParts, header.lane.to)}`,
    `🚛 Truck: ${requirement.truck.type ?? '—'}`,
    `📦 Goods: ${[requirement.goods, requirement.packaging].filter(Boolean).join(', ') || '—'}`,
    `📏 ODC: *${requirement.odc ? 'Yes, over-dimensional cargo' : 'No'}*`,
    `🗓️ Reporting: ${istDateTime(clocks.reportingAt)}`,
    `⏳ Bidding closes: *${istDateTime(clocks.biddingClosesAt)}*`,
    `📝 Note: ${requirement.note ?? 'None'}`,
    '',
    'Tap Give rate to send your rate.',
  ].join('\n');

  return (
    <PlDrawer
      open
      onClose={close}
      title="Send rate request"
      sub={`ADM-PLC-020 · ${header.loadCode}`}
      footer={
        <>
          <PlButton kind="ghost" onClick={close}>
            Cancel
          </PlButton>
          <PlButton
            kind="pri"
            disabled={!targets.length}
            isLoading={isLoading}
            onClick={() => void submit()}
          >
            <Send />
            Send to {targets.length} broker{targets.length === 1 ? '' : 's'}
          </PlButton>
        </>
      }
    >
      <KvGrid
        items={[
          {
            label: 'On WhatsApp',
            value: `${targets.length} broker${targets.length === 1 ? '' : 's'}`,
          },
          { label: 'Call only', value: callOnly.length },
          { label: 'Bidding closes', value: istTime(clocks.biddingClosesAt) },
        ]}
      />
      <SubHead>What brokers get</SubHead>
      <WhatsAppPreview
        template="LS_N_0105"
        text={text}
        buttons={['Give rate', 'Reject']}
      />
      <p className={`${PL_MUTED} mt-2`}>
        Addresses carry area, city and pin only. No rate, advance, shipper name
        or load ID. Give rate opens a form: rate required, truck number
        optional. Unread after 30 minutes moves the broker to the call list.
      </p>
      <SubHead>Sending to</SubHead>
      {targets.length ? (
        targets.map((row) => (
          <PickRow
            key={row.partnerId}
            as="div"
            title={row.name}
            sub={[row.contactName, row.phone].filter(Boolean).join(' · ')}
            aside={
              <PlPill tone="green" plain>
                Opted in
              </PlPill>
            }
          />
        ))
      ) : (
        <p className={PL_MUTED}>Tick brokers on the table first.</p>
      )}
      {callOnly.length ? (
        <>
          <SubHead>Call list</SubHead>
          {callOnly.map((row) => (
            <PickRow
              key={row.partnerId}
              as="div"
              title={row.name}
              sub={row.phone ?? '—'}
              aside={
                row.phone ? (
                  <PlButton small onClick={() => void copy(row.phone!)}>
                    <Copy />
                    Copy
                  </PlButton>
                ) : null
              }
            />
          ))}
        </>
      ) : null}
    </PlDrawer>
  );
}

// --- Add broker -----------------------------------------------------------------------------------

const FIT_LABELS: Record<BrokerSearchResult['fit'], string> = {
  lane_claimed: 'Lane claimed',
  state_lane: 'State lane',
  other: 'Other lane',
};

/** "Add broker" (ADM-PLC-025): onboarded brokers only; add with or without sending the request. */
export function AddBrokerDrawer() {
  const { header, close } = useLoadPage();
  const [query, setQuery] = React.useState('');
  const [picked, setPicked] = React.useState<Map<string, BrokerSearchResult>>(
    () => new Map()
  );
  const q = useDebouncedValue(query.trim(), 300);
  const searching = q.length >= 2;
  const { data, isFetching } = useSearchBrokersQuery(
    { sourcingId: header.sourcingId, q },
    { skip: !searching }
  );
  // Lane search needs 2+ letters; browsing with nothing typed falls back to the
  // onboarded-broker directory, which has no lane fit or on-load info.
  const { data: directory, isFetching: isFetchingDirectory } =
    useGetBrokersQuery({ status: 'approved', limit: 50 }, { skip: searching });
  const [addBrokers] = useAddBrokersMutation();
  const [sendRequest] = useSendRateRequestMutation();
  const [busy, setBusy] = React.useState<'add' | 'send' | null>(null);
  const directoryResults: BrokerSearchResult[] = React.useMemo(
    () =>
      (directory?.items ?? []).map((item) => ({
        brokerId: item.id,
        partnerId: null,
        name: item.brokerName,
        contactName: item.contactName,
        phone: item.phone,
        base: item.base,
        lanes: [],
        fit: 'other' as const,
        whatsappOptIn: item.isOnWhatsapp,
        loadsPlaced: item.loadsLast30Days,
        rating: item.rating,
        onLoad: false,
      })),
    [directory]
  );
  const results = searching ? (data?.results ?? []) : directoryResults;
  const fetching = searching ? isFetching : isFetchingDirectory;

  const toggle = (broker: BrokerSearchResult, on: boolean) =>
    setPicked((current) => {
      const next = new Map(current);
      if (on) next.set(broker.brokerId, broker);
      else next.delete(broker.brokerId);
      return next;
    });

  const submit = async (send: boolean) => {
    if (!picked.size) {
      toast.error('Tick at least one broker');
      return;
    }
    setBusy(send ? 'send' : 'add');
    try {
      const result = await addBrokers({
        sourcingId: header.sourcingId,
        brokerIds: [...picked.keys()],
      }).unwrap();
      for (const failure of result.failed) {
        toast.error(
          `${picked.get(failure.brokerId)?.name ?? 'A broker'}: ${failure.reason}`
        );
      }
      const optedIn = result.added.filter(
        (row) => picked.get(row.brokerId)?.whatsappOptIn !== false
      );
      if (send && optedIn.length) {
        await sendRequest({
          sourcingId: header.sourcingId,
          body: { partnerIds: optedIn.map((row) => row.partnerId) },
        }).unwrap();
      }
      if (result.added.length) {
        toast.success(
          `${result.added.length} broker${result.added.length === 1 ? '' : 's'} added`
        );
      }
      close();
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setBusy(null);
    }
  };

  return (
    <PlDrawer
      open
      onClose={close}
      title="Add broker"
      sub="ADM-PLC-025 · onboarded brokers only"
      footer={
        <>
          <PlButton kind="ghost" onClick={close}>
            Cancel
          </PlButton>
          <PlButton
            isLoading={busy === 'add'}
            disabled={busy !== null}
            onClick={() => void submit(false)}
          >
            Add without sending
          </PlButton>
          <PlButton
            kind="pri"
            isLoading={busy === 'send'}
            disabled={busy !== null || data?.biddingOpen === false}
            onClick={() => void submit(true)}
          >
            Add and send request
          </PlButton>
        </>
      }
    >
      <label className="flex min-h-[38px] w-full items-center gap-2 rounded-[11px] border-[1.5px] border-[#E8EDF4] bg-white px-3 focus-within:border-primary focus-within:shadow-[0_0_0_4px_#DBEAFE]">
        <Search className="size-4 shrink-0 text-[#64748B]" />
        <span className="sr-only">Search brokers</span>
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Name, person, city, lane or phone"
          className="w-full border-0 bg-transparent py-2 text-[13.5px] outline-none"
        />
      </label>
      <div className="mt-1.5">
        {q.length === 1 ? (
          <p className={`${PL_MUTED} py-6 text-center`}>
            Type at least two letters to search the broker list.
          </p>
        ) : fetching && !results.length ? (
          <p className={`${PL_MUTED} py-6 text-center`}>
            {searching ? 'Searching…' : 'Loading brokers…'}
          </p>
        ) : !results.length ? (
          <p className={`${PL_MUTED} py-6 text-center`}>
            {searching ? `No broker matches "${q}".` : 'No brokers to show.'}
          </p>
        ) : (
          <>
            {!searching ? (
              <p className={`${PL_MUTED} mb-1.5 px-1`}>
                All onboarded brokers — search above to match this lane
              </p>
            ) : null}
            {results.map((broker) => (
              <PickRow
                key={broker.brokerId}
                disabled={broker.onLoad}
                control={
                  <input
                    type="checkbox"
                    className="size-[17px] accent-primary"
                    disabled={broker.onLoad}
                    checked={broker.onLoad || picked.has(broker.brokerId)}
                    onChange={(event) => toggle(broker, event.target.checked)}
                  />
                }
                title={broker.name}
                sub={[
                  broker.contactName,
                  broker.base,
                  FIT_LABELS[broker.fit],
                  broker.loadsPlaced !== null
                    ? `${broker.loadsPlaced} placed`
                    : null,
                  broker.rating !== null ? `★ ${broker.rating}` : null,
                ]
                  .filter(Boolean)
                  .join(' · ')}
                aside={
                  broker.onLoad ? (
                    <span className={PL_MUTED}>On this load</span>
                  ) : !broker.whatsappOptIn ? (
                    <PlPill tone="amber" plain>
                      Call only
                    </PlPill>
                  ) : null
                }
              />
            ))}
          </>
        )}
      </div>
    </PlDrawer>
  );
}

// --- Broker detail -------------------------------------------------------------------------------

/** "Broker detail" (ADM-PLC-026): the broker master's facts; "—" where none is kept. */
export function BrokerDetailDrawer({ row }: { row: BrokerTableRow }) {
  const { close } = useLoadPage();
  const detail = row.detail;
  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(`Copied ${text}`);
    } catch {
      toast.error('Could not copy');
    }
  };
  return (
    <PlDrawer
      open
      onClose={close}
      title={row.name}
      sub="ADM-PLC-026 · broker detail"
    >
      <KvList
        items={[
          {
            label: 'Contact',
            value:
              [row.contactName, row.phone].filter(Boolean).join(' · ') || '—',
          },
          {
            label: 'Rating',
            value: row.rating !== null ? `★ ${row.rating}` : '—',
          },
          { label: 'Loads placed with Loadsmart', value: row.loadsOnLane },
          {
            label: 'Memo rejections, 90 days',
            value: detail?.memoRejections90 ?? '—',
          },
          {
            label: 'Advance %',
            value:
              detail?.advancePercent !== null &&
              detail?.advancePercent !== undefined
                ? `${detail.advancePercent}%`
                : '—',
          },
          {
            label: 'Average delay at reporting',
            value: detail?.averageDelay ?? '—',
          },
          {
            label: 'WhatsApp',
            value: row.optedIn ? 'Opted in' : 'Not opted in · call only',
          },
          {
            label: 'Onboarded',
            value: detail?.onboardedAt
              ? MONTH_YEAR.format(new Date(detail.onboardedAt))
              : '—',
          },
        ]}
      />
      <SubHead>Lanes claimed</SubHead>
      <p className="m-0 mt-1">
        {detail?.lanes.length ? detail.lanes.join(' · ') : '—'}
      </p>
      <SubHead>Truck types</SubHead>
      <p className="m-0 mt-1">
        {detail?.truckTypes.length ? detail.truckTypes.join(' · ') : '—'}
      </p>
      <SubHead>Onboarded by</SubHead>
      {detail?.truckerSales ? (
        <PickRow
          as="div"
          title={detail.truckerSales.name ?? '—'}
          sub={['Trucker sales', detail.truckerSales.phone]
            .filter(Boolean)
            .join(' · ')}
          aside={
            detail.truckerSales.phone ? (
              <PlButton
                small
                onClick={() => void copy(detail.truckerSales!.phone!)}
              >
                <Copy />
                Copy
              </PlButton>
            ) : null
          }
        />
      ) : (
        <p className="m-0 mt-1">—</p>
      )}
      {detail?.noteFromApproval ? (
        <>
          <SubHead>Note from Approval</SubHead>
          <p className="m-0 mt-1">{detail.noteFromApproval}</p>
        </>
      ) : null}
    </PlDrawer>
  );
}

// --- Minimum cut ----------------------------------------------------------------------------------

/** "Minimum cut": this amount or 2% of the broker's own last bid, whichever is lower. */
export function MinCutDrawer() {
  const { header, close } = useLoadPage();
  const { data: table } = useGetBrokersTableQuery(header.sourcingId);
  const [amount, setAmount] = React.useState(() =>
    String(table?.minCut.amount ?? 500)
  );
  const [error, setError] = React.useState<string | null>(null);
  const [save, { isLoading }] = useSetMinCutMutation();

  const submit = async () => {
    const value = Number(amount);
    if (!(value > 0)) {
      setError('Enter the amount');
      return;
    }
    try {
      await save({ sourcingId: header.sourcingId, amount: value }).unwrap();
      toast.success(`Minimum cut set to ${rupees(value)}`);
      close();
    } catch (submitError) {
      toast.error(getApiErrorMessage(submitError));
    }
  };

  return (
    <PlDrawer
      open
      onClose={close}
      title="Minimum cut"
      sub={`${header.loadCode} · editable until bidding closes`}
      footer={
        <>
          <PlButton kind="ghost" onClick={close}>
            Cancel
          </PlButton>
          <PlButton
            kind="pri"
            isLoading={isLoading}
            onClick={() => void submit()}
          >
            Save
          </PlButton>
        </>
      }
    >
      <Field
        label="Rupee amount (₹)"
        required
        htmlFor="mc-v"
        error={error}
        hint="Each broker's minimum cut is this amount or 2% of his own last bid, whichever is lower (default ₹500). BID-T5 tells him his minimum. A rate logged from a call isn't checked."
      >
        <TextInput
          id="mc-v"
          inputMode="numeric"
          value={amount}
          onChange={(event) =>
            setAmount(event.target.value.replace(/[^\d]/g, ''))
          }
        />
      </Field>
    </PlDrawer>
  );
}

/**
 * "Verified by hand" on a bid's truck (doc: "When Vahan or Sarathi is down or has no record,
 * Placement can mark Verified by hand with a required note"). Opens from a bid whose Vahan check
 * couldn't run; once saved the truck counts as cleared and the bid can be selected.
 */
export function VerifyBidTruckDrawer({ row }: { row: BrokerTableRow }) {
  const { header, close } = useLoadPage();
  const [note, setNote] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);
  const [verify, { isLoading }] = useVerifyBidTruckByHandMutation();
  const vehicleNumber = row.bid?.vehicleNumber ?? '';

  const submit = async () => {
    if (!note.trim()) {
      setError('Note what you checked');
      return;
    }
    try {
      await verify({
        sourcingId: header.sourcingId,
        partnerId: row.partnerId,
        note: note.trim(),
      }).unwrap();
      toast.success(
        `${vehicleNumber} verified by hand. Select the bid to send it`
      );
      close();
    } catch (submitError) {
      toast.error(getApiErrorMessage(submitError));
    }
  };

  return (
    <PlDrawer
      open
      onClose={close}
      title="Vahan is not responding"
      sub="Verify by hand to continue"
      footer={
        <>
          <PlButton kind="ghost" onClick={close}>
            Cancel
          </PlButton>
          <PlButton
            kind="pri"
            isLoading={isLoading}
            onClick={() => void submit()}
          >
            <ShieldCheck />
            Mark verified by hand
          </PlButton>
        </>
      }
    >
      <PlAlert tone="amber" icon={<TriangleAlert />}>
        The government system did not return a record for{' '}
        <Plate>{vehicleNumber}</Plate> ({row.name}). Check the RC, fitness,
        insurance, PUC and permit yourself, then note what you checked.
      </PlAlert>
      <div className="mt-4">
        <Field label="What you checked" required htmlFor="vb-n" error={error}>
          <TextArea
            id="vb-n"
            placeholder="RC photo matches the number, papers valid till …"
            value={note}
            onChange={(event) => {
              setNote(event.target.value);
              setError(null);
            }}
          />
        </Field>
      </div>
    </PlDrawer>
  );
}
