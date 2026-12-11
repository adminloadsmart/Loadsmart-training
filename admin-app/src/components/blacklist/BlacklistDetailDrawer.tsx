'use client';

import * as React from 'react';
import { format } from 'date-fns';
import { toast } from 'sonner';

import { CommonButton } from '@/components/admin/ui/CommonButton';
import { CommonFormField } from '@/components/admin/ui/CommonFormField';
import { CommonSideDrawer } from '@/components/admin/ui/CommonSideDrawer';
import { CommonTextarea } from '@/components/admin/ui/CommonTextarea';
import { Pip } from '@/components/admin/ui/Pip';
import { IdentifierList } from '@/components/blacklist/BlacklistScreen';
import {
  BLACKLIST_COPY as COPY,
  BLACKLIST_TYPE_META,
  CATCH_WHERE_LABEL,
  MATCHED_ON_LABEL,
} from '@/data/blacklist-content';
import { getApiErrorMessage } from '@/lib/api/getApiErrorMessage';
import { useLiftBlacklistMutation } from '@/store/api/blacklistApi';
import type { BlacklistEntry } from '@/types/blacklist';

const SECTION = 'flex flex-col gap-2.5 border-b border-border px-5 py-5';
const SECTION_TITLE =
  'text-[11px] font-bold uppercase tracking-[0.08em] text-muted-foreground';
const when = (iso: string) => format(new Date(iso), 'd MMM yyyy, h:mm a');

export function BlacklistDetailDrawer({
  entry,
  onClose,
}: {
  entry: BlacklistEntry | null;
  onClose: () => void;
}) {
  const [lifting, setLifting] = React.useState(false);
  const [why, setWhy] = React.useState('');
  const [error, setError] = React.useState('');
  const [lift, { isLoading }] = useLiftBlacklistMutation();
  // Keep the last entry on screen while the drawer slides out.
  const [shown, setShown] = React.useState(entry);
  if (entry && entry !== shown) setShown(entry);
  const e = entry ?? shown;

  const close = () => {
    setLifting(false);
    setWhy('');
    setError('');
    onClose();
  };

  const confirmLift = async () => {
    if (!e) return;
    if (!why.trim()) return setError(COPY.errors.liftReason);
    try {
      await lift({ id: e.id, reason: why.trim() }).unwrap();
      toast.success(`Blacklist lifted on ${e.name}`);
      close();
    } catch (err) {
      toast.error('Could not lift', { description: getApiErrorMessage(err) });
    }
  };

  const meta = e ? BLACKLIST_TYPE_META[e.partyType] : null;

  return (
    <CommonSideDrawer
      open={!!entry}
      onClose={close}
      title={e?.name ?? ''}
      badge={
        e ? (
          <Pip
            label={e.status === 'blacklisted' ? 'Blacklisted' : 'Lifted'}
            tone={e.status === 'blacklisted' ? 'red' : 'muted'}
            dot
          />
        ) : null
      }
      subtitle={meta ? `${meta.label}${e?.viaBroker ? ` · behind ${e.viaBroker.name}` : ''}` : ''}
      description={e?.detail}
      footer={
        e?.status === 'blacklisted' ? (
          lifting ? (
            <div className="flex w-full flex-col gap-3">
              <CommonFormField className="w-full" label={COPY.liftReason} htmlFor="bl-lift" required error={error}>
                <CommonTextarea className="w-full" id="bl-lift" value={why} onChange={(x) => setWhy(x.target.value)} />
              </CommonFormField>
              <p className="text-[12px] text-muted-foreground">{COPY.liftDescription}</p>
              <div className="flex justify-end gap-3">
                <CommonButton type="button" variant="ghost" label={COPY.cancel} onClick={() => setLifting(false)} />
                <CommonButton type="button" disabled={isLoading} label={isLoading ? COPY.lifting : COPY.liftConfirm} onClick={confirmLift} />
              </div>
            </div>
          ) : (
            <div className="flex justify-end">
              <CommonButton type="button" variant="outline" label={COPY.lift} onClick={() => setLifting(true)} />
            </div>
          )
        ) : null
      }
    >
      {e && meta ? (
        <div className="flex flex-col">
          <div className={SECTION}>
            <span className={SECTION_TITLE}>{COPY.detailMatch}</span>
            <IdentifierList entry={e} />
            <p className="text-[12.5px] text-muted-foreground">{meta.blocks}.</p>
          </div>
          <div className={SECTION}>
            <span className={SECTION_TITLE}>{COPY.detailReason}</span>
            <p className="text-[13px] font-semibold">{e.reasonCode}</p>
            <p className="text-[13px]">{e.reason}</p>
          </div>
          <div className={SECTION}>
            <span className={SECTION_TITLE}>
              {COPY.detailCatches} · {e.catches.length}
            </span>
            {e.catches.length ? (
              <ul className="flex flex-col gap-2">
                {e.catches.map((c, i) => (
                  <li key={i} className="rounded-lg bg-red-50/60 px-3 py-2 ring-1 ring-inset ring-red-100">
                    <div className="flex items-center justify-between gap-2 text-[12.5px]">
                      <span className="font-semibold">{CATCH_WHERE_LABEL[c.where]}</span>
                      <span className="text-muted-foreground">{when(c.at)}</span>
                    </div>
                    <div className="mt-0.5 text-[12px] text-muted-foreground">
                      {MATCHED_ON_LABEL[c.matchedOn]} <span className="font-mono text-foreground">{c.value}</span> · {c.note}
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[12.5px] text-muted-foreground">{COPY.noCatches}</p>
            )}
          </div>
          <div className="flex flex-col gap-2.5 px-5 py-5">
            <span className={SECTION_TITLE}>{COPY.detailHistory}</span>
            <ol className="flex flex-col gap-2 text-[12.5px]">
              <li>
                <span className="font-semibold">Blacklisted</span> by {e.blacklistedBy} · {when(e.blacklistedAt)}
              </li>
              {e.status === 'lifted' && e.liftedAt ? (
                <li>
                  <span className="font-semibold">Lifted</span> by {e.liftedBy} · {when(e.liftedAt)}
                  <div className="text-muted-foreground">{e.liftReason}</div>
                </li>
              ) : null}
            </ol>
          </div>
        </div>
      ) : null}
    </CommonSideDrawer>
  );
}
