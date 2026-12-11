'use client';

import * as React from 'react';
import { Copy, MessageCircle, Plus, TriangleAlert } from 'lucide-react';
import { toast } from 'sonner';

import { useLoadPage } from '@/components/placement/load/LoadPageContext';
import {
  Field,
  KvGrid,
  KvList,
  PickRow,
  PlAlert,
  PlButton,
  PlDrawer,
  RadioBoxes,
  Select,
  TextArea,
  TextInput,
  PL_MUTED,
} from '@/components/placement/ui/pl';
import {
  EXTEND_REASON_LABELS,
  LOST_REASON_LABELS,
  TRUCK_CANCEL_REASON_LABELS,
} from '@/data/placement-v2-content';
import { getApiErrorMessage } from '@/lib/api/getApiErrorMessage';
import { istDateTime, istTime, rupees } from '@/lib/placement/clocks';
import { useGetStaffQuery } from '@/store/api/organisationsApi';
import {
  MOVE_LOAD_REASONS,
  type MoveLoadReason,
  useCancelPlacementLoadMutation,
  useExtendBiddingMutation,
  useGetLoadCancellationQuery,
  useMarkLostMutation,
  useMoveLoadMutation,
  useReassignLoadMutation,
  useTruckCancelledMutation,
} from '@/store/api/placementApi';
import type {
  ExtendReason,
  LostReason,
  StaffContact,
  TruckCancelReason,
} from '@/types/placement-v2';

const options = <T extends string>(labels: Record<T, string>) =>
  (Object.keys(labels) as T[]).map((value) => ({
    value,
    label: labels[value],
  }));

// --- Contacts ---------------------------------------------------------------------------------

/** "Contacts" — shown in full to every Placement member; copy, then call from your phone. */
export function ContactsDrawer() {
  const { header, close } = useLoadPage();
  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(`Copied ${text}`);
    } catch {
      toast.error('Could not copy');
    }
  };
  const rows: { name: string; role: string; contact: StaffContact | null }[] = [
    {
      name: header.shipper.contact?.name ?? '—',
      role: `Shipper · ${header.shipper.name ?? ''}`,
      contact: header.shipper.contact,
    },
    {
      name: header.shipper.sales?.name ?? '—',
      role: 'Shipper sales',
      contact: header.shipper.sales,
    },
    ...(header.partner
      ? [
          {
            name: header.partner.name,
            role: 'Broker',
            contact: { name: header.partner.name, phone: header.partner.phone },
          },
          ...(header.partner.truckerSales
            ? [
                {
                  name: header.partner.truckerSales.name ?? '—',
                  role: 'Trucker sales',
                  contact: header.partner.truckerSales,
                },
              ]
            : []),
        ]
      : []),
    ...(header.driver
      ? [
          {
            name: header.driver.name ?? '—',
            role: 'Driver',
            contact: header.driver,
          },
        ]
      : []),
  ].filter((row) => row.contact);

  return (
    <PlDrawer
      open
      onClose={close}
      title="Contacts"
      sub={`${header.loadCode} · shown in full to every Placement member`}
    >
      {rows.map((row) => (
        <PickRow
          key={`${row.role}-${row.name}`}
          as="div"
          title={row.name}
          sub={[row.role, row.contact?.phone].filter(Boolean).join(' · ')}
          aside={
            row.contact?.phone ? (
              <PlButton small onClick={() => void copy(row.contact!.phone!)}>
                <Copy />
                Copy
              </PlButton>
            ) : null
          }
        />
      ))}
      <p className={`${PL_MUTED} mt-3`}>
        There is no dialler. Call from your phone, then log the call on the
        load.
      </p>
    </PlDrawer>
  );
}

// --- Extend bidding --------------------------------------------------------------------------------

/** "Extend bidding" (ADM-PLC-024): +15 / 30 / 45 min / 1 h, never past the reporting time. */
export function ExtendDrawer() {
  const { header, close } = useLoadPage();
  const [minutes, setMinutes] = React.useState<'15' | '30' | '45' | '60'>('30');
  const [date, setDate] = React.useState('');
  const [time, setTime] = React.useState('');
  const [reason, setReason] = React.useState<ExtendReason | ''>('');
  const [note, setNote] = React.useState('');
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [extend, { isLoading }] = useExtendBiddingMutation();
  const { clocks } = header;

  const submit = async () => {
    const next: Record<string, string> = {};
    if (!reason) next.reason = 'Choose a reason';
    if (reason === 'other' && !note.trim()) next.note = 'Say why';
    if ((date || time) && !(date && time)) {
      next.time =
        'Enter both the new reporting date and time, or leave both empty';
    }
    let newReportingAt: string | undefined;
    if (date && time) {
      const at = new Date(`${date}T${time}:00+05:30`);
      if (clocks.reportingAt && at <= new Date(clocks.reportingAt)) {
        next.time = `The new reporting time must be later than ${istDateTime(clocks.reportingAt)}`;
      }
      newReportingAt = at.toISOString();
    }
    setErrors(next);
    if (Object.keys(next).length || !reason) return;
    try {
      await extend({
        sourcingId: header.sourcingId,
        minutes: Number(minutes),
        reason,
        ...(note.trim() ? { note: note.trim() } : {}),
        ...(newReportingAt ? { newReportingAt } : {}),
      }).unwrap();
      toast.success('Bidding extended');
      close();
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  };

  return (
    <PlDrawer
      open
      onClose={close}
      title="Extend bidding"
      sub="ADM-PLC-024 · never past the reporting time"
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
            Apply extension
          </PlButton>
        </>
      }
    >
      <KvGrid
        items={[
          { label: 'Closes now', value: istTime(clocks.biddingClosesAt) },
          { label: 'Truck reports', value: istTime(clocks.reportingAt) },
          { label: 'Latest allowed', value: istTime(clocks.reportingAt) },
        ]}
      />
      <Field label="New close" required className="mt-4">
        <RadioBoxes
          name="extend"
          value={minutes}
          onChange={setMinutes}
          options={[
            { value: '15', label: '+15 min' },
            { value: '30', label: '+30 min' },
            { value: '45', label: '+45 min' },
            { value: '60', label: '+1 h' },
          ]}
        />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field
          label="New reporting date (optional)"
          htmlFor="ex-d"
          className="mt-4"
        >
          <TextInput
            id="ex-d"
            type="date"
            value={date}
            onChange={(event) => setDate(event.target.value)}
          />
        </Field>
        <Field
          label="New reporting time"
          htmlFor="ex-t"
          className="mt-4"
          error={errors.time}
        >
          <TextInput
            id="ex-t"
            type="time"
            value={time}
            onChange={(event) => setTime(event.target.value)}
          />
        </Field>
      </div>
      <p className={`${PL_MUTED} mt-1.5 text-[12.5px]`}>
        Only when the shipper agreed a later truck on a call. Nothing goes to
        the shipper; brokers get PLC-04 Load details updated instead of PLC-03.
      </p>
      <Field label="Reason" required error={errors.reason}>
        <Select
          value={reason}
          onChange={(value) => setReason(value as ExtendReason)}
          placeholder="Choose a reason"
          options={options(EXTEND_REASON_LABELS)}
        />
      </Field>
      {reason === 'other' ? (
        <Field label="Note" required error={errors.note}>
          <TextArea
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
        </Field>
      ) : null}
      <PlAlert tone="blue" icon={<MessageCircle />} className="mt-4">
        PLC-03 Rate deadline extended goes to every broker who got the request,
        with the old and new close time and a Give or update rate button. A cut
        made from it counts as one of his 3.
      </PlAlert>
    </PlDrawer>
  );
}

// --- Mark lost -----------------------------------------------------------------------------------

/** "Mark load lost" (ADM-PLC-027): a reason; the rates fill in by themselves; no message is sent. */
export function MarkLostDrawer() {
  const { header, close } = useLoadPage();
  const [reason, setReason] = React.useState<LostReason | ''>('');
  const [note, setNote] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);
  const [markLost, { isLoading }] = useMarkLostMutation();
  const pricing = header.pricing;
  const shipperPrice = pricing.shipperPrice;
  const bestBroker =
    pricing.stage === 'sourcing' ? pricing.bestBrokerBid : pricing.brokerRate;

  const submit = async () => {
    if (!reason) {
      setError('Choose a reason');
      return;
    }
    if (reason === 'other' && !note.trim()) {
      setError('Say why the load was lost');
      return;
    }
    try {
      await markLost({
        sourcingId: header.sourcingId,
        reasonCode: reason,
        ...(note.trim() ? { note: note.trim() } : {}),
      }).unwrap();
      toast.success('Marked lost. No message sent.');
      close();
    } catch (submitError) {
      toast.error(getApiErrorMessage(submitError));
    }
  };

  return (
    <PlDrawer
      open
      onClose={close}
      title="Mark load lost"
      sub="ADM-PLC-027 · no message is sent"
      footer={
        <>
          <PlButton kind="ghost" onClick={close}>
            Cancel
          </PlButton>
          <PlButton
            kind="red"
            isLoading={isLoading}
            onClick={() => void submit()}
          >
            Mark load lost
          </PlButton>
        </>
      }
    >
      <Field label="Reason" required error={error}>
        <Select
          value={reason}
          onChange={(value) => setReason(value as LostReason)}
          placeholder="Choose a reason"
          options={options(LOST_REASON_LABELS)}
        />
      </Field>
      <Field label="Additional notes" required={reason === 'other'}>
        <TextArea
          value={note}
          onChange={(event) => setNote(event.target.value)}
        />
      </Field>
      <div className="mt-4 rounded-xl border border-[#E8EDF4] bg-[#FBFCFE] px-3.5 py-2.5">
        <KvList
          items={[
            {
              label: 'Shipper price',
              value:
                shipperPrice !== null ? rupees(shipperPrice) : 'Ask for quotes',
            },
            {
              label: 'Best broker rate',
              value: bestBroker !== null ? rupees(bestBroker) : 'No bids',
            },
            { label: 'Winning rate', value: 'Unknown' },
          ]}
        />
      </div>
    </PlDrawer>
  );
}

// --- Reassign / Move load ----------------------------------------------------------------------

/** "Reassign load" (the owner, ADM-PLC-031: another member or Mark as unclaimed) and "Move load"
 *  (Super Admin, ADM-PLC-030). A reason is required. */
export function ReassignDrawer() {
  const { header, close } = useLoadPage();
  const superAdmin = header.actions.moveLoad;
  const { data: staff, isLoading: loadingStaff } = useGetStaffQuery({
    team: 'ls_placement',
    status: 'active',
    limit: 100,
  });
  const members = (staff?.items ?? []).filter(
    (member) => member.id !== header.owner?.id
  );
  const [to, setTo] = React.useState('');
  const [reason, setReason] = React.useState<MoveLoadReason | ''>('');
  const [note, setNote] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);
  const [reassign, { isLoading: reassigning }] = useReassignLoadMutation();
  const [move, { isLoading: moving }] = useMoveLoadMutation();
  const picked = to || members[0]?.id || '';

  const submit = async () => {
    if (!reason) {
      setError('Choose a reason');
      return;
    }
    if (reason === 'other' && !note.trim()) {
      setError('Say why the load is changing hands');
      return;
    }
    if (!picked) {
      setError('Pick who gets the load');
      return;
    }
    const ownerId = picked === 'unclaimed' ? null : picked;
    try {
      const body = {
        sourcingId: header.sourcingId,
        ownerId,
        reason,
        ...(note.trim() ? { note: note.trim() } : {}),
      };
      if (superAdmin) await move(body).unwrap();
      else await reassign(body).unwrap();
      toast.success(
        ownerId
          ? `Now with ${members.find((member) => member.id === ownerId)?.fullName ?? 'the new owner'}`
          : 'Back in New loads'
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
      title={superAdmin ? 'Move load' : 'Reassign load'}
      sub={`${superAdmin ? 'ADM-PLC-030' : 'ADM-PLC-031'} · ${header.loadCode} · owner ${
        header.owner?.name ?? 'none'
      }`}
      footer={
        <>
          <PlButton kind="ghost" onClick={close}>
            Cancel
          </PlButton>
          <PlButton
            kind="pri"
            isLoading={reassigning || moving}
            onClick={() => void submit()}
          >
            {superAdmin ? 'Move load' : 'Reassign'}
          </PlButton>
        </>
      }
    >
      <div className="mb-1 text-[12.5px] font-semibold">Hand to</div>
      {loadingStaff ? <p className={PL_MUTED}>Loading the team…</p> : null}
      {members.map((member) => (
        <PickRow
          key={member.id}
          control={
            <input
              type="radio"
              name="reassign"
              className="size-4 accent-primary"
              checked={picked === member.id}
              onChange={() => setTo(member.id)}
            />
          }
          title={
            <span className="inline-flex items-center gap-2">
              <span className="inline-flex size-[26px] items-center justify-center rounded-full bg-gradient-to-br from-secondary to-primary text-[11px] font-bold text-white">
                {member.fullName
                  .split(' ')
                  .map((part) => part[0])
                  .slice(0, 2)
                  .join('')}
              </span>
              {member.fullName}
            </span>
          }
          sub={member.phoneNumber}
        />
      ))}
      {!superAdmin ? (
        <PickRow
          control={
            <input
              type="radio"
              name="reassign"
              className="size-4 accent-primary"
              checked={picked === 'unclaimed'}
              onChange={() => setTo('unclaimed')}
            />
          }
          title={
            <span className="inline-flex items-center gap-2">
              <span className="inline-flex size-[26px] items-center justify-center rounded-full bg-slate-100 text-[#5C6779]">
                <Plus className="size-3.5" />
              </span>
              Mark as unclaimed
            </span>
          }
          sub="Back to New loads for anyone to claim"
        />
      ) : null}
      <Field label="Reason" required error={error} className="mt-4">
        <Select
          value={reason}
          onChange={(value) => setReason(value as MoveLoadReason)}
          placeholder="Choose a reason"
          options={MOVE_LOAD_REASONS.map((item) => ({
            value: item.id,
            label: item.label,
          }))}
        />
      </Field>
      {reason === 'other' ? (
        <Field label="Note" required>
          <TextArea
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
        </Field>
      ) : null}
    </PlDrawer>
  );
}

// --- Cancel load (Super Admin) -------------------------------------------------------------------

/** "Cancel load" (Super Admin): immediate, no approval. */
export function CancelLoadDrawer() {
  const { header, close } = useLoadPage();
  const { data } = useGetLoadCancellationQuery(header.loadId);
  const [reason, setReason] = React.useState('');
  const [note, setNote] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);
  const [cancel, { isLoading }] = useCancelPlacementLoadMutation();

  const submit = async () => {
    if (!reason) {
      setError('Choose a reason');
      return;
    }
    try {
      await cancel({
        sourcingId: header.sourcingId,
        loadId: header.loadId,
        reasonCode: reason,
        ...(note.trim() ? { note: note.trim() } : {}),
      }).unwrap();
      toast.success('Load cancelled');
      close();
    } catch (submitError) {
      toast.error(getApiErrorMessage(submitError));
    }
  };

  return (
    <PlDrawer
      open
      onClose={close}
      title="Cancel load"
      sub={`${header.loadCode} · immediate, no approval`}
      footer={
        <>
          <PlButton kind="ghost" onClick={close}>
            Keep load
          </PlButton>
          <PlButton
            kind="red"
            isLoading={isLoading}
            disabled={data ? !data.canCancel : false}
            onClick={() => void submit()}
          >
            Cancel load
          </PlButton>
        </>
      }
    >
      <PlAlert tone="red" icon={<TriangleAlert />}>
        Brokers with a bid or an assigned truck get LS_N_0118 Load cancelled by
        the customer. The driver, if one is on the load, gets LS_N_0133 Trip
        cancelled. The shipper gets LS_N_0101 in app.
      </PlAlert>
      {data?.blocker ? (
        <PlAlert tone="amber" className="mt-3">
          {data.blocker}
        </PlAlert>
      ) : null}
      <Field label="Reason" required error={error} className="mt-4">
        <Select
          value={reason}
          onChange={setReason}
          placeholder="Choose a reason"
          options={(data?.reasonCodes ?? []).map((item) => ({
            value: item.code,
            label: item.label,
          }))}
        />
      </Field>
      <Field label="Note">
        <TextArea
          value={note}
          onChange={(event) => setNote(event.target.value)}
        />
      </Field>
    </PlDrawer>
  );
}

// --- Truck cancelled -----------------------------------------------------------------------------

/** "Truck cancelled" (ADM-PLC-029): Tracking is told and the trip stops; the same broker sends
 *  another truck, or back to Created with the Recreated tag. */
export function TruckCancelledDrawer() {
  const { header, close } = useLoadPage();
  const [reason, setReason] = React.useState<TruckCancelReason | ''>('');
  const [next, setNext] = React.useState<'new_truck' | 'reopen'>('new_truck');
  const [note, setNote] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);
  const [cancel, { isLoading }] = useTruckCancelledMutation();
  const broker = header.partner?.name ?? 'The broker';
  const rate =
    header.pricing.stage === 'with_shipper' ? header.pricing.brokerRate : null;

  const submit = async () => {
    if (!reason) {
      setError('Choose a reason');
      return;
    }
    if (reason === 'other' && !note.trim()) {
      setError('Say why the truck was cancelled');
      return;
    }
    try {
      await cancel({
        sourcingId: header.sourcingId,
        reason,
        next,
        ...(note.trim() ? { note: note.trim() } : {}),
      }).unwrap();
      toast.success(
        next === 'new_truck'
          ? 'Waiting for the new truck'
          : 'Back to Created with a Recreated tag'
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
      title="Truck cancelled"
      sub={`ADM-PLC-029 · ${header.loadCode} · Tracking is told and the trip stops`}
      footer={
        <>
          <PlButton kind="ghost" onClick={close}>
            Cancel
          </PlButton>
          <PlButton
            kind="red"
            isLoading={isLoading}
            onClick={() => void submit()}
          >
            Mark truck cancelled
          </PlButton>
        </>
      }
    >
      <PickRow as="div" title={broker} sub="Memo accepted · with Tracking" />
      <Field label="Reason" required error={error} className="mt-4">
        <Select
          value={reason}
          onChange={(value) => setReason(value as TruckCancelReason)}
          placeholder="Choose a reason"
          options={options(TRUCK_CANCEL_REASON_LABELS)}
        />
      </Field>
      <Field label="What happens next" required>
        <PickRow
          control={
            <input
              type="radio"
              name="tc"
              className="size-4 accent-primary"
              checked={next === 'new_truck'}
              onChange={() => setNext('new_truck')}
            />
          }
          title={`${broker} sends another truck`}
          sub={`Same rate${rate !== null ? ` (${rupees(rate)})` : ''}. New truck and driver go through Vahan and Sarathi, then a new memo version.`}
        />
        <PickRow
          control={
            <input
              type="radio"
              name="tc"
              className="size-4 accent-primary"
              checked={next === 'reopen'}
              onChange={() => setNext('reopen')}
            />
          }
          title="Back to Created"
          sub="Collect bids again. The load carries a Recreated tag."
        />
      </Field>
      <Field label="Note" required={reason === 'other'}>
        <TextArea
          value={note}
          onChange={(event) => setNote(event.target.value)}
        />
      </Field>
    </PlDrawer>
  );
}
