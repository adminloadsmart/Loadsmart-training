'use client';

import { Phone, Plus } from 'lucide-react';

import { TrackingTag } from '@/components/tracking/ui/TrackingTag';
import {
  TrackingEmpty,
  TrackingSectionHeader,
} from '@/components/tracking/ui/TrackingUi';
import type { TrackingLoadDetail } from '@/types/components/tracking';
import { BUTTON, CALL_LOG, LAYOUT, TEXT } from '@/data/console-ui';
import { cn } from '@/lib/utils';

const OUTCOME_LABELS: Record<string, string> = {
  connected: 'Picked up',
  no_answer: 'Did not pick up',
  busy: 'Busy',
  switched_off: 'Switched off',
  wrong_number: 'Wrong number',
};

/** Calls: one log for every team on the load, latest first. */
export function TrackingCallsTab({
  detail,
  onLogCall,
}: {
  detail: TrackingLoadDetail;
  onLogCall: () => void;
}) {
  return (
    <div>
      <TrackingSectionHeader
        title="Call log"
        action={
          <button
            type="button"
            className={cn(BUTTON.base, BUTTON.primary, BUTTON.small)}
            onClick={onLogCall}
          >
            <Plus />
            Log a call
          </button>
        }
      />
      <div className={cn(TEXT.sub, '!mt-[4px]')}>
        One log for every team on this load, latest first.
      </div>
      {detail.calls.length ? (
        detail.calls.map((call) => (
          <div key={call.id} className={CALL_LOG.base}>
            <div className={CALL_LOG.head}>
              <TrackingTag
                label={OUTCOME_LABELS[call.outcome] ?? call.outcome}
                tone={call.outcome === 'connected' ? 'green' : 'muted'}
                dot={false}
              />
              <div className={LAYOUT.spacer} />
              <span className={TEXT.sub}>{call.meta}</span>
            </div>
            {call.note ? <p>{call.note}</p> : null}
            {call.location || call.eta ? (
              <div className={cn(TEXT.sub, '!mt-[4px]')}>
                {[
                  call.location && `Location: ${call.location}`,
                  call.eta && `ETA: ${call.eta}`,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </div>
            ) : null}
          </div>
        ))
      ) : (
        <TrackingEmpty icon={<Phone />} title="No calls logged yet" />
      )}
    </div>
  );
}
