'use client';

import { cn } from '@/lib/utils';
import { type ApLoad } from '@/lib/payables/ap-data';
import { fmtD, fmtDT } from '@/lib/payables/ap-model';
import { Ic } from '@/components/payables/ui/ApUi';
import { useAp } from '@/components/payables/ApStore';
import {
  ACTIVITY_LIST,
  CALL_LOG,
  CARD,
  EMPTY_STATE_CLASSES,
  LAYOUT,
  PILL,
  SEGMENT_TABS_CLASSES,
  TEXT,
} from '@/data/console-ui';
import { CommonButton } from '@/components/admin/ui/CommonButton';

export function HistoryCard({
  load,
  canAct,
}: {
  load: ApLoad;
  canAct: boolean;
}) {
  const ap = useAp();
  const tab = ap.detailTab;
  return (
    <section className={CARD.base} aria-labelledby="hs-h">
      <div className={cn(CARD.head, '!px-3')}>
        <h2 id="hs-h" className={'sr-only'}>
          History
        </h2>
        <div className={SEGMENT_TABS_CLASSES} role="tablist">
          <CommonButton
            type="button"
            role="tab"
            aria-selected={tab === 'calls'}
            data-active={tab === 'calls'}
            variant="ghost"
            size="default"
            onClick={() => ap.setDetailTab('calls')}
            label={`Calls (${load.calls.length})`}
            className="h-auto hover:bg-transparent"
          />
          <CommonButton
            type="button"
            role="tab"
            aria-selected={tab === 'activity'}
            data-active={tab === 'activity'}
            variant="ghost"
            size="default"
            onClick={() => ap.setDetailTab('activity')}
            label={`Activity (${load.activity.length})`}
            className="h-auto hover:bg-transparent"
          />
        </div>
        <div className={LAYOUT.spacer} />
        {canAct && tab === 'calls' ? (
          <CommonButton
            variant="outline"
            label={
              <>
                <Ic n="plus" />
                Log a call
              </>
            }
            onClick={() => ap.open({ kind: 'call', id: load.id })}
          />
        ) : null}
      </div>
      <div className={cn(CARD.body, '!pt-[7.2px]')}>
        {tab === 'calls' ? (
          load.calls.length ? (
            load.calls.map((call) => (
              <div className={CALL_LOG.base} key={call.id}>
                <div className={CALL_LOG.head}>
                  <span className={TEXT.strong}>
                    {call.who}
                    {call.name ? ' · ' + call.name : ''}
                  </span>
                  <span
                    className={cn(
                      PILL.base,
                      PILL.noDot,
                      call.outcome === 'Picked up' ? PILL.green : PILL.grey
                    )}
                  >
                    {call.outcome}
                  </span>
                  <div className={LAYOUT.spacer} />
                  {canAct && call.byId === ap.me ? (
                    <CommonButton
                      variant="ghost"
                      size="icon"
                      label={<Ic n="pencil" className="size-5" />}
                      aria-label="Edit call"
                      onClick={() =>
                        ap.open({ kind: 'call', id: load.id, callId: call.id })
                      }
                    />
                  ) : null}
                </div>
                <div className={TEXT.sub}>
                  {call.phone ? call.phone + ' · ' : ''}
                  {fmtDT(call.at)} · {call.by}
                  {call.follow ? ' · follow up ' + fmtD(call.follow) : ''}
                </div>
                {call.note ? <p>{call.note}</p> : null}
              </div>
            ))
          ) : (
            <div
              className={cn(
                EMPTY_STATE_CLASSES,
                '!pt-[25.2px] !pr-[7.2px] !pb-[25.2px] !pl-[7.2px]'
              )}
            >
              <Ic n="phone" />
              <h3>No calls logged yet</h3>
            </div>
          )
        ) : (
          <ul className={ACTIVITY_LIST.base}>
            {load.activity.map((activity) => (
              <li key={activity.id}>
                <div>
                  <div>{activity.t}</div>
                  <div className={TEXT.sub}>{activity.by}</div>
                </div>
                <span className={ACTIVITY_LIST.when}>{fmtDT(activity.at)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
