'use client';

import { cn } from '@/lib/utils';
import { TODAY, type ApLoad } from '@/lib/payables/ap-data';
import { bucketDays, days, fmtD, status } from '@/lib/payables/ap-model';
import { Ic } from '@/components/payables/ui/ApUi';
import { useAp } from '@/components/payables/ApStore';
import { ALERT, CARD, KEY_VALUE_GRID, LAYOUT, TEXT } from '@/data/console-ui';
import { CommonButton } from '@/components/admin/ui/CommonButton';

export function PodCard({ load, canAct }: { load: ApLoad; canAct: boolean }) {
  const ap = useAp();
  const pod = load.pod;
  const podStatus = status(load);
  const method =
    pod.method === 'courier'
      ? 'Courier'
      : pod.method === 'driver'
        ? 'Driver bringing it'
        : '—';
  const late =
    pod.expected && !pod.receivedOn && !pod.lost
      ? days(pod.expected, TODAY)
      : 0;
  return (
    <section className={CARD.base} aria-labelledby="pod-h">
      <div className={CARD.head}>
        <h2 id="pod-h">Original POD</h2>
        <div className={LAYOUT.spacer} />
        {canAct && podStatus !== 'fully' && pod.method ? (
          <CommonButton
            variant="outline"
            label={
              <>
                <Ic n="pencil" />
                Edit details
              </>
            }
            onClick={() => ap.open({ kind: 'pod', id: load.id })}
          />
        ) : null}
        {canAct && pod.lost ? (
          <CommonButton
            variant="outline"
            label="Found it, mark received"
            onClick={() => ap.open({ kind: 'received', id: load.id })}
          />
        ) : null}
        {canAct &&
        pod.receivedOn &&
        !load.requests.some((r) => r.status !== 'rejected') ? (
          <CommonButton
            variant="ghost"
            label={
              <>
                <Ic n="pencil" />
                Edit received date
              </>
            }
            onClick={() => ap.open({ kind: 'received', id: load.id })}
          />
        ) : null}
      </div>
      <div className={CARD.body}>
        {podStatus === 'nomethod' ? (
          <div className={cn(ALERT.base, ALERT.amber)}>
            <Ic n="alert" />
            <div>
              Not recorded yet. Call the driver and record how the POD is coming
              back.
            </div>
          </div>
        ) : null}
        {pod.lost ? (
          <div className={cn(ALERT.base, ALERT.red)}>
            <Ic n="alert" />
            <div>
              <b>Lost by {pod.lost.by.toLowerCase()}</b> on {fmtD(pod.lost.on)}
              {pod.lost.note ? '. ' + pod.lost.note : ''}{' '}
              {canAct ? (
                <CommonButton
                  variant="ghost"
                  className="ml-[3.6px]"
                  label="Edit"
                  onClick={() => ap.open({ kind: 'lost', id: load.id })}
                />
              ) : null}
            </div>
          </div>
        ) : null}
        <div className={KEY_VALUE_GRID.base}>
          <div className={KEY_VALUE_GRID.box}>
            <div className={KEY_VALUE_GRID.label}>Coming by</div>
            <div className={KEY_VALUE_GRID.value}>{method}</div>
          </div>
          {pod.method === 'courier' ? (
            <>
              <div className={KEY_VALUE_GRID.box}>
                <div className={KEY_VALUE_GRID.label}>Courier</div>
                <div className={KEY_VALUE_GRID.value}>{pod.courier}</div>
              </div>
              <div className={KEY_VALUE_GRID.box}>
                <div className={KEY_VALUE_GRID.label}>AWB</div>
                <div
                  className={cn(
                    KEY_VALUE_GRID.value,
                    TEXT.mono,
                    KEY_VALUE_GRID.mono
                  )}
                >
                  {pod.awb}
                </div>
              </div>
            </>
          ) : (
            <>
              <div className={KEY_VALUE_GRID.box}>
                <div className={KEY_VALUE_GRID.label}>Driver</div>
                <div className={KEY_VALUE_GRID.value}>
                  {load.driver.name}
                  <div className={cn(TEXT.sub, KEY_VALUE_GRID.note)}>
                    {load.driver.phone}
                  </div>
                </div>
              </div>
              <div className={KEY_VALUE_GRID.box}>
                <div className={KEY_VALUE_GRID.label}>Note</div>
                <div
                  className={cn(
                    KEY_VALUE_GRID.value,
                    '!font-[500] !text-[11.7px]'
                  )}
                >
                  {pod.note ? pod.note : '—'}
                </div>
              </div>
            </>
          )}
          <div className={KEY_VALUE_GRID.box}>
            <div className={KEY_VALUE_GRID.label}>Expected</div>
            <div className={KEY_VALUE_GRID.value}>
              {fmtD(pod.expected)}
              {late > 0 ? (
                <>
                  {' '}
                  <span className={cn(TEXT.danger, '!text-[10.8px]')}>
                    {late}d late
                  </span>
                </>
              ) : null}
            </div>
          </div>
          <div className={KEY_VALUE_GRID.box}>
            <div className={KEY_VALUE_GRID.label}>Received</div>
            <div className={KEY_VALUE_GRID.value}>{fmtD(pod.receivedOn)}</div>
          </div>
          <div className={KEY_VALUE_GRID.box}>
            <div className={KEY_VALUE_GRID.label}>In bucket</div>
            <div className={cn(KEY_VALUE_GRID.value, TEXT.numeric)}>
              {bucketDays(load)} days{' '}
              <span className={cn(TEXT.sub, KEY_VALUE_GRID.note)}>
                since {fmtD(load.podAt)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
