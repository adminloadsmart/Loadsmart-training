'use client';

import * as React from 'react';
import { Ban, ShieldAlert } from 'lucide-react';
import { toast } from 'sonner';

import { CommonButton } from '@/components/admin/ui/CommonButton';
import { CommonChoiceCards } from '@/components/admin/ui/CommonChoiceCards';
import { CommonDropdown } from '@/components/admin/ui/CommonDropdown';
import { CommonFormField } from '@/components/admin/ui/CommonFormField';
import { CommonInputText } from '@/components/admin/ui/CommonInputText';
import { CommonSearchableSelect } from '@/components/admin/ui/CommonSearchableSelect';
import { CommonSideDrawer } from '@/components/admin/ui/CommonSideDrawer';
import { CommonTextarea } from '@/components/admin/ui/CommonTextarea';
import { IdentifierList } from '@/components/blacklist/BlacklistScreen';
import {
  BLACKLIST_COPY as COPY,
  BLACKLIST_TYPE_META,
} from '@/data/blacklist-content';
import { getApiErrorMessage } from '@/lib/api/getApiErrorMessage';
import {
  useCreateBlacklistMutation,
  useGetBlacklistCandidatesQuery,
  useGetBlacklistReasonCodesQuery,
} from '@/store/api/blacklistApi';
import type { BlacklistPartyType } from '@/types/blacklist';

const SECTION = 'flex flex-col gap-3 border-b border-border px-5 py-5';
const SECTION_TITLE =
  'text-[11px] font-bold uppercase tracking-[0.08em] text-muted-foreground';
const NEW_OWNER = '__new__';
// "pb26g1002" → "PB 26 G 1002", the way RC numbers are shown everywhere else.
const formatVehicle = (raw: string) => {
  const v = raw.replace(/[^a-z0-9]/gi, '').toUpperCase();
  const m = v.match(/^([A-Z]{2})(\d{1,2})([A-Z]{0,3})(\d{1,4})$/);
  return m ? [m[1], m[2], m[3], m[4]].filter(Boolean).join(' ') : v;
};

const TYPE_OPTIONS = (
  ['shipper', 'broker', 'fleet_owner', 'driver'] as const
).map((t) => ({
  value: t,
  label: BLACKLIST_TYPE_META[t].label,
  description: BLACKLIST_TYPE_META[t].blocks,
}));

type Errors = Partial<Record<'party' | 'broker' | 'ownerName' | 'ownerId' | 'reasonCode' | 'reason', string>>;

export function BlacklistDrawer({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [type, setType] = React.useState<BlacklistPartyType>('broker');
  const [foHow, setFoHow] = React.useState<'direct' | 'behind'>('behind');
  const [brokerId, setBrokerId] = React.useState('');
  const [partyId, setPartyId] = React.useState('');
  const [owner, setOwner] = React.useState({ name: '', phone: '', pan: '', vehicles: '' });
  const [reasonCode, setReasonCode] = React.useState('');
  const [reason, setReason] = React.useState('');
  const [errors, setErrors] = React.useState<Errors>({});

  const behind = type === 'fleet_owner' && foHow === 'behind';
  const { data: reasonCodes = [] } = useGetBlacklistReasonCodesQuery(undefined, { skip: !open });
  const { data: brokers = [] } = useGetBlacklistCandidatesQuery(
    { type: 'broker' },
    { skip: !open || !behind }
  );
  const { data: candidates = [], isFetching } = useGetBlacklistCandidatesQuery(
    { type, brokerId: behind ? brokerId : undefined },
    { skip: !open || (behind && !brokerId) }
  );
  const [create, { isLoading }] = useCreateBlacklistMutation();

  const typedOwner = behind && partyId === NEW_OWNER;
  const picked = candidates.find((c) => c.id === partyId) ?? null;
  const broker = brokers.find((b) => b.id === brokerId) ?? null;
  // A typed-in owner's trucks are checked when saving; the server refuses if one is on an open load.
  const openLoads = typedOwner ? [] : (picked?.openLoads ?? []);
  void broker;
  const blocked = openLoads.length > 0;
  const meta = BLACKLIST_TYPE_META[type];

  const reset = () => {
    setPartyId('');
    setBrokerId('');
    setOwner({ name: '', phone: '', pan: '', vehicles: '' });
    setReasonCode('');
    setReason('');
    setErrors({});
  };
  const close = () => {
    reset();
    onClose();
  };

  const ownerVehicles = owner.vehicles
    .split(',')
    .map((v) => formatVehicle(v))
    .filter(Boolean);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const next: Errors = {};
    if (behind && !brokerId) next.broker = COPY.errors.broker;
    if (!partyId) next.party = COPY.errors.party;
    if (typedOwner) {
      if (!owner.name.trim()) next.ownerName = COPY.errors.ownerName;
      if (!owner.phone.trim() && !owner.pan.trim() && !ownerVehicles.length)
        next.ownerId = COPY.errors.ownerId;
    }
    if (!reasonCode) next.reasonCode = COPY.errors.reasonCode;
    if (!reason.trim()) next.reason = COPY.errors.reason;
    setErrors(next);
    if (Object.keys(next).length || blocked) return;
    try {
      const entry = await create({
        partyType: type,
        partyId: typedOwner ? null : partyId,
        viaBrokerId: behind ? brokerId : null,
        owner: typedOwner
          ? { name: owner.name.trim(), phone: owner.phone.trim(), pan: owner.pan.trim().toUpperCase(), vehicles: ownerVehicles }
          : null,
        reasonCode,
        reason: reason.trim(),
      }).unwrap();
      toast.success(`${entry.name} blacklisted`, { description: meta.blocks });
      close();
    } catch (error) {
      toast.error('Could not blacklist', { description: getApiErrorMessage(error) });
    }
  };

  const partyOptions = [
    ...candidates.map((c) => ({ value: c.id, label: `${c.name} · ${c.detail}` })),
    ...(behind && brokerId ? [{ value: NEW_OWNER, label: COPY.ownerNotListed }] : []),
  ];

  return (
    <CommonSideDrawer
      open={open}
      onClose={close}
      title={COPY.drawerTitle}
      subtitle={COPY.drawerSubtitle}
      footer={
        <div className="flex justify-end gap-3">
          <CommonButton type="button" variant="ghost" label={COPY.cancel} onClick={close} />
          <CommonButton
            type="submit"
            form="blacklist-form"
            disabled={isLoading || blocked}
            label={isLoading ? COPY.submitting : COPY.submit}
            className="bg-red-600 hover:bg-red-700"
          />
        </div>
      }
    >
      <form id="blacklist-form" onSubmit={submit} className="flex flex-col">
        <div className={SECTION}>
          <span className={SECTION_TITLE}>{COPY.who}</span>
          <CommonChoiceCards
            options={TYPE_OPTIONS}
            value={type}
            onChange={(t) => {
              setType(t);
              reset();
            }}
            ariaLabel={COPY.who}
            className="sm:grid-cols-2"
          />
          {type === 'fleet_owner' ? (
            <CommonFormField label={COPY.fleetOwnerHow}>
              <CommonChoiceCards
                options={[
                  { value: 'behind', label: COPY.fleetOwnerBehind, description: COPY.fleetOwnerBehindHint },
                  { value: 'direct', label: COPY.fleetOwnerDirect, description: COPY.fleetOwnerDirectHint },
                ]}
                value={foHow}
                onChange={(v) => {
                  setFoHow(v);
                  reset();
                }}
                ariaLabel={COPY.fleetOwnerHow}
                className="sm:grid-cols-2"
              />
            </CommonFormField>
          ) : null}
          {behind ? (
            <CommonFormField label={COPY.broker} htmlFor="bl-broker" required error={errors.broker}>
              <CommonSearchableSelect
                id="bl-broker"
                value={brokerId}
                onValueChange={(v) => {
                  setBrokerId(v);
                  setPartyId('');
                }}
                options={brokers.map((b) => ({ value: b.id, label: `${b.name} · ${b.detail}` }))}
                placeholder={COPY.brokerPlaceholder}
                ariaLabel={COPY.broker}
                invalid={!!errors.broker}
              />
            </CommonFormField>
          ) : null}
          {!behind || brokerId ? (
            <CommonFormField
              label={behind ? COPY.ownerFromList : meta.label}
              htmlFor="bl-party"
              required
              error={errors.party}
            >
              <CommonSearchableSelect
                id="bl-party"
                value={partyId}
                onValueChange={setPartyId}
                options={partyOptions}
                loading={isFetching}
                placeholder={COPY.pick(behind ? 'fleet owner' : meta.label)}
                ariaLabel={meta.label}
                invalid={!!errors.party}
              />
            </CommonFormField>
          ) : null}
          {typedOwner ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <CommonInputText
                id="bl-owner-name"
                label={COPY.ownerName}
                required
                value={owner.name}
                onChange={(e) => setOwner({ ...owner, name: e.target.value })}
                error={errors.ownerName}
              />
              <CommonInputText
                id="bl-owner-phone"
                label={COPY.ownerPhone}
                inputMode="numeric"
                leadingAddon="+91"
                value={owner.phone}
                onChange={(e) => setOwner({ ...owner, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })}
              />
              <CommonInputText
                id="bl-owner-pan"
                label={COPY.ownerPan}
                value={owner.pan}
                onChange={(e) => setOwner({ ...owner, pan: e.target.value.toUpperCase().slice(0, 10) })}
              />
              <CommonInputText
                id="bl-owner-vehicles"
                label={COPY.ownerVehicles}
                placeholder="PB 10 AB 1234, PB 10 CD 5678"
                value={owner.vehicles}
                onChange={(e) => setOwner({ ...owner, vehicles: e.target.value })}
                error={errors.ownerId}
              />
              <p className="text-[11.5px] text-muted-foreground sm:col-span-2">{COPY.ownerVehiclesHint}</p>
            </div>
          ) : null}
        </div>

        {picked && !typedOwner ? (
          <div className={SECTION}>
            <div>
              <span className={SECTION_TITLE}>{COPY.matchTitle}</span>
              <p className="mt-1 text-[12px] text-muted-foreground">{COPY.matchNote}</p>
            </div>
            <IdentifierList entry={picked} />
            {blocked ? (
              <div className="rounded-xl bg-red-50 p-3.5 ring-1 ring-inset ring-red-200">
                <div className="flex items-start gap-2.5">
                  <ShieldAlert className="mt-0.5 size-4 shrink-0 text-red-600" />
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-semibold text-red-800">{COPY.openTitle(openLoads.length)}</p>
                    <p className="mt-0.5 text-[12px] text-red-800/80">{COPY.openNote}</p>
                    <ul className="mt-2.5 flex flex-col gap-1.5">
                      {openLoads.map((l) => (
                        <li key={l.ref} className="flex items-center justify-between gap-3 rounded-lg bg-white px-2.5 py-1.5 text-[12.5px] ring-1 ring-inset ring-red-100">
                          <span className="font-semibold">{l.ref}</span>
                          <span className="truncate text-muted-foreground">{l.route}</span>
                          <span className="shrink-0 font-medium">{l.stage}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        ) : null}

        <div className={SECTION}>
          <CommonFormField label={COPY.reasonCode} required error={errors.reasonCode}>
            <CommonDropdown
              value={reasonCode}
              onValueChange={setReasonCode}
              options={reasonCodes.map((r) => ({ value: r, label: r }))}
              placeholder={COPY.reasonCodePlaceholder}
              ariaLabel={COPY.reasonCode}
              disabled={blocked}
            />
          </CommonFormField>
          <CommonFormField label={COPY.reason} htmlFor="bl-reason" required error={errors.reason}>
            <CommonTextarea
              id="bl-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={COPY.reasonPlaceholder}
              disabled={blocked}
            />
          </CommonFormField>
        </div>

        <div className="flex flex-col gap-2 px-5 py-5">
          <span className={SECTION_TITLE}>{COPY.blocksTitle}</span>
          <p className="flex items-start gap-2 text-[13px]">
            <Ban className="mt-0.5 size-4 shrink-0 text-red-600" />
            {meta.blocks}
            {behind ? ', whichever broker offers them.' : '.'}
          </p>
        </div>
      </form>
    </CommonSideDrawer>
  );
}
