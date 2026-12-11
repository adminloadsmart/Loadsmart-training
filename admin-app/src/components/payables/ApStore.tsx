'use client';

import * as React from 'react';

import { toast as sonner } from 'sonner';

import { useConsoleAccess } from '@/hooks/useConsoleAccess';
import { getApiErrorMessage } from '@/lib/api/getApiErrorMessage';
import { CONSOLE_TEAMS } from '@/data/auth/teams';
import type { ApLoad, ApMember } from '@/lib/payables/ap-data';
import { initials } from '@/lib/payables/ap-model';
import { useAppSelector } from '@/store/hooks';
import { useGetStaffQuery } from '@/store/api/organisationsApi';
import {
  useClaimApLoadMutation,
  useUnclaimApLoadMutation,
} from '@/store/api/payablesApi';

// The Payables screens' own state: who is using the console, the list's search and filters, the
// open drawer or modal. The loads themselves come from the API.

export type ApPanel =
  | { kind: 'pod' | 'received' | 'lost' | 'request'; id: string }
  | { kind: 'ded'; id: string; deductionId?: string }
  | { kind: 'delDed'; id: string; deductionId: string }
  | { kind: 'withdraw' | 'approve' | 'reject'; id: string; requestId: string }
  | { kind: 'pay'; id: string; requestId: string; paymentId?: string }
  | { kind: 'advice'; id: string; requestId: string; paymentId: string }
  | { kind: 'call'; id: string; callId?: string }
  | { kind: 'doc'; id: string; docId: string };

/** Panels shown as side drawers; the rest are modals. */
export const DRAWER_PANELS = new Set([
  'pod',
  'received',
  'lost',
  'ded',
  'request',
  'pay',
  'call',
  'approve',
  'reject',
]);
export type ApShown = { panel: ApPanel; key: number };

type ApStore = {
  me: string;
  isSA: boolean;
  /** Active Payables members, for reassigning and Super Admin's filter. */
  members: ApMember[];
  searchQuery: string;
  setSearchQuery: (searchQuery: string) => void;
  memberFilter: string;
  setMemberFilter: (memberId: string) => void;
  detailTab: 'calls' | 'activity';
  setDetailTab: (tab: 'calls' | 'activity') => void;
  lastList: string;
  setLastList: (href: string) => void;
  panel: ApPanel | null;
  /** Changes on every opening, so a drawer opened again starts with fresh fields. */
  panelKey: number;
  panelOpen: boolean;
  /** The last drawer and modal opened; they stay rendered while they slide or fade out. */
  lastDrawer: ApShown | null;
  lastModal: ApShown | null;
  open: (panel: ApPanel) => void;
  closeAll: () => void;
  toast: (msg: string, undo?: () => void) => void;
};

const Ctx = React.createContext<ApStore | null>(null);

export function useAp() {
  const ctx = React.useContext(Ctx);
  if (!ctx) throw new Error('useAp must be used inside ApProvider');
  return ctx;
}

export function ApProvider({ children }: { children: React.ReactNode }) {
  const me = useAppSelector((state) => state.auth.user?.id ?? '');
  const isSA = useConsoleAccess().team === CONSOLE_TEAMS.superAdmin;
  const staff = useGetStaffQuery({
    team: 'ls_payables',
    status: 'active',
    limit: 100,
  });
  const members = React.useMemo<ApMember[]>(
    () =>
      (staff.data?.items ?? []).map((member) => ({
        id: member.id,
        name: member.fullName ?? 'Member',
        ini: initials(member.fullName ?? ''),
      })),
    [staff.data]
  );
  const [searchQuery, setSearchQuery] = React.useState('');
  const [memberFilter, setMemberFilter] = React.useState('all');
  const [detailTab, setDetailTab] = React.useState<'calls' | 'activity'>(
    'calls'
  );
  const [lastList, setLastList] = React.useState('/payables');
  const [panel, setPanel] = React.useState<ApPanel | null>(null);
  const [panelKey, setPanelKey] = React.useState(0);
  const [panelOpen, setPanelOpen] = React.useState(false);
  const [lastDrawer, setLastDrawer] = React.useState<ApShown | null>(null);
  const [lastModal, setLastModal] = React.useState<ApShown | null>(null);
  const keyRef = React.useRef(0);
  const open = React.useCallback((panel: ApPanel) => {
    const key = ++keyRef.current;
    setPanel(panel);
    setPanelKey(key);
    if (DRAWER_PANELS.has(panel.kind)) setLastDrawer({ panel, key });
    else setLastModal({ panel, key });
    setPanelOpen(true);
  }, []);
  const closeAll = React.useCallback(() => setPanelOpen(false), []);
  const toast = React.useCallback((msg: string, undo?: () => void) => {
    sonner.success(
      msg,
      undo ? { action: { label: 'Undo', onClick: undo } } : undefined
    );
  }, []);

  const value = React.useMemo<ApStore>(
    () => ({
      me,
      isSA,
      members,
      searchQuery,
      setSearchQuery,
      memberFilter,
      setMemberFilter,
      detailTab,
      setDetailTab,
      lastList,
      setLastList,
      panel,
      panelKey,
      panelOpen,
      lastDrawer,
      lastModal,
      open,
      closeAll,
      toast,
    }),
    [
      me,
      isSA,
      members,
      searchQuery,
      memberFilter,
      detailTab,
      lastList,
      panel,
      panelKey,
      panelOpen,
      lastDrawer,
      lastModal,
      open,
      closeAll,
      toast,
    ]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/** Runs one change on the server: the message on success, the server's reason on failure.
 *  `busy` stops a second click while it is on its way. */
export function useApRun() {
  const [busy, setBusy] = React.useState(false);
  const running = React.useRef(false);
  const run = React.useCallback(
    async (change: () => Promise<unknown>, done?: () => void) => {
      if (running.current) return;
      running.current = true;
      setBusy(true);
      try {
        await change();
        done?.();
      } catch (error) {
        sonner.error(getApiErrorMessage(error));
      } finally {
        running.current = false;
        setBusy(false);
      }
    },
    []
  );
  return { run, busy };
}

/** Claim a load: it moves to My loads, with Undo on the toast. */
export function useClaim() {
  const ap = useAp();
  const [claim] = useClaimApLoadMutation();
  const [unclaim] = useUnclaimApLoadMutation();
  const { run } = useApRun();
  return (load: ApLoad, onClaimed?: () => void) =>
    run(
      () => claim({ loadId: load.id }).unwrap(),
      () => {
        ap.toast(`${load.lr} moved to My loads`, () => {
          unclaim({ loadId: load.id })
            .unwrap()
            .catch((error) => sonner.error(getApiErrorMessage(error)));
        });
        onClaimed?.();
      }
    );
}
