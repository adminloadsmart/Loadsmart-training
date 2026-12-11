'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';
import { getApiErrorMessage } from '@/lib/api/getApiErrorMessage';
import { apLoad } from '@/lib/payables/ap-api';
import { type ApLoad } from '@/lib/payables/ap-data';
import { useGetApLoadQuery } from '@/store/api/payablesApi';
import { fmtD, initials, status, STATUS } from '@/lib/payables/ap-model';
import { ApLoadSkeleton } from '@/components/payables/load/ApLoadSkeleton';
import { Ic } from '@/components/payables/ui/ApUi';
import { useAp, useClaim } from '@/components/payables/ApStore';
import {
  AVATAR,
  BUTTON,
  CARD,
  CONSOLE_ROOT_CLASSES,
  DETAIL_HEADER,
  EMPTY_STATE_CLASSES,
  LAYOUT,
  PILL,
} from '@/data/console-ui';
import { CommonButton } from '@/components/admin/ui/CommonButton';
import { NextStep } from '@/components/payables/load/NextStep';
import { PodCard } from '@/components/payables/load/ApPodCard';
import { MoneyCard } from '@/components/payables/load/MoneyCard';
import { RequestsCard } from '@/components/payables/load/RequestsCard';
import { CarrierCard } from '@/components/payables/load/CarrierCard';
import { DocsCard } from '@/components/payables/load/DocsCard';
import { HistoryCard } from '@/components/payables/load/HistoryCard';
import { OwnerMenu } from '@/components/payables/load/OwnerMenu';

/** One load in Payables: its POD, the carrier balance, balance requests and payments. */
export function ApLoadPage({ id }: { id: string }) {
  const ap = useAp();
  const router = useRouter();
  const query = useGetApLoadQuery(id);
  const load = React.useMemo(
    () => (query.currentData ? apLoad(query.currentData) : null),
    [query.currentData]
  );
  const back = (
    <CommonButton
      variant="ghost"
      size="xs"
      label={
        <>
          <Ic n="back" />
          Back to Payables
        </>
      }
      className={BUTTON.back}
      onClick={() => router.push(ap.lastList)}
    />
  );

  if (!load) {
    if (!query.error) return <ApLoadSkeleton />;
    return (
      <div className={CONSOLE_ROOT_CLASSES}>
        {back}
        <div className={cn(CARD.base, EMPTY_STATE_CLASSES)}>
          <Ic n="lock" />
          <h3>This load can’t be opened</h3>
          <p>{getApiErrorMessage(query.error)}</p>
        </div>
      </div>
    );
  }
  return (
    <div className={CONSOLE_ROOT_CLASSES}>
      <Detail load={load} back={back} />
    </div>
  );
}

function Detail({ load, back }: { load: ApLoad; back: React.ReactNode }) {
  const ap = useAp();
  const router = useRouter();
  const claim = useClaim();
  const loadStatus = status(load);
  const mine = load.claimedBy === ap.me;
  const isSuperAdmin = ap.isSA;
  const canAct = mine;
  const [menuRect, setMenuRect] = React.useState<DOMRect | null>(null);
  const owner = load.claimedBy ? load.ownerName : null;

  return (
    <>
      {back}
      <section className={cn(CARD.base, DETAIL_HEADER.base)}>
        <div className={DETAIL_HEADER.idBlock}>
          <h1>{load.lr}</h1>
          <div className={DETAIL_HEADER.meta}>
            <span>{load.code}</span>
            <span>
              <b>{load.shipper}</b>
            </span>
            <span>
              {load.from} → {load.to}
            </span>
            <span>POD image {fmtD(load.podAt)}</span>
          </div>
          <div className={DETAIL_HEADER.tags}>
            {loadStatus === 'new' ? (
              <span className={cn(PILL.base, PILL.grey)}>Not claimed</span>
            ) : loadStatus !== 'nomethod' ? (
              <span className={cn(PILL.base, PILL[STATUS[loadStatus].tone])}>
                {STATUS[loadStatus].label}
              </span>
            ) : null}
            {load.outcome === 'issue' ? (
              <span className={cn(PILL.base, PILL.red)}>
                Delivered with issues
              </span>
            ) : (
              <span className={cn(PILL.base, PILL.green)}>
                Delivered without issues
              </span>
            )}
            {load.originalPodShipper ? (
              <span className={cn(PILL.base, PILL.grey, PILL.noDot)}>
                Shipper on original POD terms
              </span>
            ) : null}
          </div>
        </div>
        <div className={LAYOUT.spacer} />
        <div className={LAYOUT.buttonRow}>
          {owner ? (
            <div className={DETAIL_HEADER.owner}>
              <span className={cn(AVATAR.base, AVATAR.small)}>
                {initials(owner)}
              </span>
              <div>
                <div className={DETAIL_HEADER.ownerLabel}>Claimed by</div>
                <div className={DETAIL_HEADER.ownerName}>{owner}</div>
              </div>
              {(mine || isSuperAdmin) && loadStatus !== 'fully' ? (
                <CommonButton
                  variant="ghost"
                  label="Change"
                  aria-haspopup="true"
                  onClick={(e) =>
                    setMenuRect(
                      menuRect ? null : e.currentTarget.getBoundingClientRect()
                    )
                  }
                />
              ) : null}
            </div>
          ) : null}
          {!load.claimedBy ? (
            <CommonButton
              size="default"
              label="Claim load"
              onClick={() => claim(load)}
            />
          ) : null}
          {canAct ? (
            <CommonButton
              variant="outline"
              size="default"
              label={
                <>
                  <Ic n="phone" />
                  Log a call
                </>
              }
              onClick={() => ap.open({ kind: 'call', id: load.id })}
            />
          ) : null}
        </div>
      </section>
      <NextStep load={load} />
      <div className={cn(LAYOUT.detailGrid, 'grid-cols-[minmax(0,1fr)_372px]')}>
        <div className={LAYOUT.column}>
          <PodCard load={load} canAct={canAct} />
          <MoneyCard load={load} canAct={canAct} />
          <RequestsCard load={load} />
        </div>
        <div className={LAYOUT.column}>
          <CarrierCard load={load} />
          <DocsCard load={load} />
          <HistoryCard load={load} canAct={canAct} />
        </div>
      </div>
      {menuRect ? (
        <OwnerMenu
          load={load}
          rect={menuRect}
          onClose={() => setMenuRect(null)}
          leave={() => router.push(ap.lastList)}
        />
      ) : null}
    </>
  );
}
