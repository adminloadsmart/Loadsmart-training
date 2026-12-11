'use client';

import * as React from 'react';
import { Ban, CheckCircle2, ShieldAlert } from 'lucide-react';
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
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { getApiErrorMessage } from '@/lib/api/getApiErrorMessage';
import {
  useCheckBlacklistTruckQuery,
  useCreateBlacklistMutation,
  useGetBlacklistCandidatesQuery,
  useGetBlacklistReasonCodesQuery,
} from '@/store/api/blacklistApi';
import type { BlacklistPartyType } from '@/types/blacklist';

const SECTION = 'flex flex-col gap-3 border-b border-border px-5 py-5';
const SECTION_TITLE =
  'text-[11px] font-bold uppercase tracking-[0.08em] text-muted-foreground';

const compact = (raw: string) => raw.replace(/[^a-z0-9]/gi, '').toUpperCase();
// "pb10ab1234" → "PB 10 AB 1234", the way RC numbers are shown everywhere else.
export const formatTruck = (raw: string) => {
  const v = compact(raw);
  const m = v.match(/^([A-Z]{2})(\d{1,2})([A-Z]{0,3})(\d{1,4})$/);
  return m ? [m[1], m[2], m[3], m[4]].filter(Boolean).join(' ') : v;
};
// State-series numbers (PB 10 AB 1234) and Bharat-series numbers (22 BH 1234 AA).
const validTruck = (raw: string) =>
  /^[A-Z]{2}\d{1,2}[A-Z]{0,3}\d{4}$/.test(compact(raw)) ||
  /^\d{2}BH\d{4}[A-Z]{1,2}$/.test(compact(raw));

const TYPE_OPTIONS = (['shipper', 'broker', 'driver', 'truck'] as const).map(
  (t) => ({
    value: t,
    label: BLACKLIST_TYPE_META[t].label,
    description: BLACKLIST_TYPE_META[t].blocks,
  })
);

type Errors = Partial<Record<'party' | 'truck' | 'reasonCode' | 'reason', string>>;

export function BlacklistDrawer({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [type, setType] = React.useState<BlacklistPartyType>('broker');
  const [partyId, setPartyId] = React.useState('');
  const [truck, setTruck] = React.useState('');
  const [reasonCode, setReasonCode] = React.useState('');
  const [reason, setReason] = React.useState('');
  const [errors, setErrors] = React.useState<Errors>({});

  const isTruck = type === 'truck';
  const typedTruck = useDebouncedValue(truck, 350);
  const truckOk = validTruck(typedTruck);
  const { data: reasonCodes = [] } = useGetBlacklistReasonCodesQuery(undefined, { skip: !open });
  const { data: candidates = [], isFetching } = useGetBlacklistCandidatesQuery(
    { type: isTruck ? 'broker' : type },
    { skip: !open || isTruck }
  );
  const { currentData: truckCheck, isFetching: checkingTruck } =
    useCheckBlacklistTruckQuery(formatTruck(typedTruck), {
      skip: !open || !isTruck || !truckOk,
    });
  const [create, { isLoading }] = useCreateBlacklistMutation();

  const picked = isTruck
    ? truckOk && truckCheck
      ? truckCheck
      : null
    : (candidates.find((c) => c.id === partyId) ?? null);
  const openLoads = picked?.openLoads ?? [];
  const blocked = openLoads.length > 0;
  const meta = BLACKLIST_TYPE_META[type];

  const reset = () => {
    setPartyId('');
    setTruck('');
    setReasonCode('');
    setReason('');
    setErrors({});
  };
  const close = () => {
    reset();
    onClose();
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const next: Errors = {};
    if (isTruck && !validTruck(truck)) next.truck = COPY.errors.truck;
    if (!isTruck && !partyId) next.party = COPY.errors.party;
    if (!reasonCode) next.reasonCode = COPY.errors.reasonCode;
    if (!reason.trim()) next.reason = COPY.errors.reason;
    setErrors(next);
    if (Object.keys(next).length || blocked) return;
    try {
      const entry = await create({
        partyType: type,
        partyId: isTruck ? null : partyId,
        truckNumber: isTruck ? formatTruck(truck) : null,
        reasonCode,
        reason: reason.trim(),
      }).unwrap();
      toast.success(`${entry.name} blacklisted`, { description: meta.blocks });
      close();
    } catch (error) {
      toast.error('Could not blacklist', { description: getApiErrorMessage(error) });
    }
  };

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
          {isTruck ? (
            <div className="flex flex-col gap-1.5">
              <CommonInputText
                id="bl-truck"
                label={COPY.truckNumber}
                required
                placeholder={COPY.truckPlaceholder}
                value={truck}
                onChange={(e) => setTruck(e.target.value.toUpperCase().slice(0, 14))}
                onBlur={() => truck && setTruck(formatTruck(truck))}
                error={errors.truck}
              />
              {!errors.truck ? (
                <span className="text-[11.5px] text-muted-foreground">{COPY.truckHint}</span>
              ) : null}
            </div>
          ) : (
            <CommonFormField label={meta.label} htmlFor="bl-party" required error={errors.party}>
              <CommonSearchableSelect
                id="bl-party"
                value={partyId}
                onValueChange={setPartyId}
                options={candidates.map((c) => ({ value: c.id, label: `${c.name} · ${c.detail}` }))}
                loading={isFetching}
                placeholder={COPY.pick(meta.label)}
                ariaLabel={meta.label}
                invalid={!!errors.party}
              />
            </CommonFormField>
          )}
        </div>

        {isTruck && truckOk && checkingTruck && !truckCheck ? (
          <p className="border-b border-border px-5 py-4 text-[12.5px] text-muted-foreground">
            {COPY.truckChecking}
          </p>
        ) : null}

        {picked ? (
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
            ) : isTruck ? (
              <p className="flex items-center gap-2 text-[12.5px] text-success">
                <CheckCircle2 className="size-4" />
                {COPY.truckClear}
              </p>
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
            {meta.blocks}.
          </p>
        </div>
      </form>
    </CommonSideDrawer>
  );
}
