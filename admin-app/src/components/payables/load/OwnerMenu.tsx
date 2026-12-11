'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';
import { type ApLoad } from '@/lib/payables/ap-data';
import {
  useReassignApLoadMutation,
  useUnclaimApLoadMutation,
} from '@/store/api/payablesApi';
import { Ic } from '@/components/payables/ui/ApUi';
import { useAp, useApRun } from '@/components/payables/ApStore';
import { AVATAR, MENU } from '@/data/console-ui';
import { CommonButton } from '@/components/admin/ui/CommonButton';

/** "Change" on the owner box: reassign to another AP member, or release to New loads. */
export function OwnerMenu({
  load,
  rect,
  onClose,
  leave,
}: {
  load: ApLoad;
  rect: DOMRect;
  onClose: () => void;
  leave: () => void;
}) {
  const ap = useAp();
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    ref.current
      ?.querySelector<HTMLButtonElement>('button:not(:disabled)')
      ?.focus();
    const onMouseDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) onClose();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    // Deferred so the click that opened the menu doesn't close it.
    const timeoutId = window.setTimeout(
      () => document.addEventListener('mousedown', onMouseDown),
      0
    );
    document.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(timeoutId);
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose]);

  const [reassignLoad] = useReassignApLoadMutation();
  const [unclaimLoad] = useUnclaimApLoadMutation();
  const { run, busy } = useApRun();
  const reassign = (to: string, name: string) =>
    run(
      () => reassignLoad({ loadId: load.id, ownerId: to }).unwrap(),
      () => {
        onClose();
        ap.toast(`${load.lr} reassigned to ${name}`);
        if (!ap.isSA) leave();
      }
    );
  const release = () =>
    run(
      () => unclaimLoad({ loadId: load.id }).unwrap(),
      () => {
        onClose();
        ap.toast(`${load.lr} released to New loads`);
        leave();
      }
    );

  return (
    <div
      ref={ref}
      className={MENU.base}
      role="menu"
      style={{
        position: 'fixed',
        top: rect.bottom + 6,
        left: Math.max(12, Math.min(window.innerWidth - 246, rect.right - 234)),
      }}
    >
      <div className={MENU.heading}>Reassign to</div>
      {ap.members.map((member) => (
        <CommonButton
          key={member.id}
          type="button"
          role="menuitem"
          disabled={busy || member.id === load.claimedBy}
          onClick={() => reassign(member.id, member.name)}
          variant="ghost"
          size="default"
          className="h-auto w-full justify-start gap-2.5 rounded-[10px] px-2.5 py-[9px] text-left text-[13.5px] font-medium hover:bg-slate-100"
          label={
            <>
              <span className={cn(AVATAR.base, AVATAR.small)}>
                {member.ini}
              </span>
              {member.name}
              {member.id === load.claimedBy ? ' · current' : ''}
            </>
          }
        />
      ))}
      <div className={MENU.separator} />
      <CommonButton
        type="button"
        role="menuitem"
        variant="ghost"
        size="default"
        className={cn(
          'h-auto w-full justify-start gap-2.5 rounded-[10px] px-2.5 py-[9px] text-left text-[13.5px] font-medium hover:bg-slate-100',
          MENU.danger
        )}
        disabled={busy}
        onClick={release}
        label={
          <>
            <Ic n="inbox" />
            Release to New loads
          </>
        }
      />
    </div>
  );
}
