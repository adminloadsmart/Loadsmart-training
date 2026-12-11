'use client';

import * as React from 'react';
import { toast as sonner } from 'sonner';

// Screen state that is not server data: list filters, selections and the open drawer. It lives
// here so it survives moving between views; commit() tells the screen to re-render.

let version = 0;
const subs = new Set<() => void>();
const subscribe = (callback: () => void) => {
  subs.add(callback);
  return () => {
    subs.delete(callback);
  };
};
const snapshot = () => version;

export function commit() {
  version++;
  subs.forEach((callback) => callback());
}

export const useStore = () =>
  React.useSyncExternalStore(subscribe, snapshot, snapshot);

export const S = {
  qtab: 'me' as 'me' | 'un' | 'all',
  qtabPicked: false,
  qf: 1,
  qk: null as string | null,
  qq: '',
  trTab: 1,
  trSh: '',
  /** Super Admin's member filter on the queue ('' = everyone). */
  member: '',
  trSel: [] as string[],
  /** A combined invoice being put together, until it is sent. */
  cmbDraft: null as null | {
    sh: string;
    tickets: string[];
    pdfs: Record<string, { file: string; key: string; no: string }>;
    summary: { name: string; key: string } | null;
  },
  /** Tickets whose invoice sheet was downloaded, so step 2 shows. */
  sheets: [] as string[],
  podTab: 1,
  podSel: [] as string[],
  podQ: '',
  shTab: 'all' as 'all' | 'open' | 'closed',
  shFrom: '',
  shTo: '',
  shRange: 'all',
  shStage: '',
  lastList: '#queue',
};

/** Until a tab is picked by hand. */
export const startOnEveryone = () => {
  if (!S.qtabPicked) S.qtab = 'all';
};

export const set = (patch: Partial<typeof S>) => {
  Object.assign(S, patch);
  commit();
};

/* ---------- toast and drawer ---------- */
export const overlay = { drawer: null as React.ReactNode };

// The app-wide sonner toaster.
export const toast = (message: string) => sonner(message);

export function openDrawer(node: React.ReactNode) {
  overlay.drawer = node;
  commit();
}

// Click handler that opens the given drawer.
export const open = (node: React.ReactNode) => () => openDrawer(node);

export function closeDrawer() {
  overlay.drawer = null;
  commit();
}

/* ---------- hash routes: #queue, #t-…, #tracker, #combined-…, #pod, #shippers, #shipper-… ---------- */
export const go = (hash: string) => {
  window.location.hash = hash;
};

const hashNow = () => window.location.hash || '#queue';
const onHash = (callback: () => void) => {
  window.addEventListener('hashchange', callback);
  return () => window.removeEventListener('hashchange', callback);
};

export function useRoute() {
  const hash = React.useSyncExternalStore(onHash, hashNow, () => '#queue');
  const path = hash.slice(1);
  const dashIndex = path.indexOf('-');
  return dashIndex < 0
    ? { view: path, arg: '' }
    : { view: path.slice(0, dashIndex), arg: path.slice(dashIndex + 1) };
}
