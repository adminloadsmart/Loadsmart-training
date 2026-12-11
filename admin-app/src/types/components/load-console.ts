import type * as React from 'react';

import type { calculatePayout } from '@/data/load-console-data';
import type { LoadBoardTab } from '@/hooks/useLoadConsole';
import type { Notification } from '@/types/components/layout';
import type {
  DrawerState,
  Leg,
  Load,
  PipTone,
  PublishDraft,
  QuoteDraft,
} from '@/types/load-console';

// ── Shared UI primitives ──────────────────────────────────────────────────

export interface LoadConsolePipProps {
  text: string;
  tone: PipTone;
  nodot?: boolean;
}

export interface RouteCellProps {
  from: { area: string; city: string; state: string };
  to: { city: string; state: string };
  km: number;
}

export interface RateStarsProps {
  rating: number;
}

export interface TrailStep {
  label: string;
  subtitle: string;
}

export interface TrailBarProps {
  steps: TrailStep[];
  current: number;
}

export interface DocLineProps {
  label: string;
  attached: boolean;
  onAttach: () => void;
}

export interface LegPipBadgeProps {
  leg: Leg;
}

// ── Load board ────────────────────────────────────────────────────────────

export interface LoadBoardTabDefinition {
  key: LoadBoardTab;
  label: string;
}

export type LoadBoardRowActionVariant = 'cta' | 'pri' | 'line';

export interface LoadBoardRowProps {
  leg: Leg;
  load: Load;
  onRowClick: () => void;
  onActionClick: (e: React.MouseEvent) => void;
  actionLabel: React.ReactNode;
  actionVariant: LoadBoardRowActionVariant;
}

export interface LoadBoardProps {
  loads: Load[];
  activeBoardTab: LoadBoardTab;
  boardSearchQuery: string;
  onTabChange: (tab: LoadBoardTab) => void;
  onSearch: (q: string) => void;
  onRowClick: (legId: string) => void;
  onPublish: (legId: string) => void;
  onViewBids: (legId: string) => void;
  onSendQuote: (legId: string) => void;
  onOpenLegLifecycle: (legId: string) => void;
}

// ── Leg lifecycle ─────────────────────────────────────────────────────────

export interface LegLifecycleProps {
  legId: string;
  loads: Load[];
  onBack: () => void;
  onOpenSourcing: (legId: string) => void;
  onLegDoc: (legId: string, k: keyof Leg['docs']) => void;
  onLegPing: (legId: string) => void;
  onLegAdvance: (legId: string, utrNumber?: string) => void;
  onLegRunAll: (legId: string) => void;
}

export interface StepBodyProps {
  leg: Leg;
  load: Load;
  nxKey: string;
  P: ReturnType<typeof calculatePayout>;
  utrNumber: string;
  setUtr: (v: string) => void;
  onLegDoc: (legId: string, k: keyof Leg['docs']) => void;
  onLegPing: (legId: string) => void;
}

// ── Drawers ───────────────────────────────────────────────────────────────

export interface DrawerPanelProps {
  drawer: DrawerState;
  loads: Load[];
  publishDraft: PublishDraft | null;
  quoteDraft: QuoteDraft | null;
  notifications: Notification[];
  onClose: () => void;
  onPublishDraftChange: (p: PublishDraft) => void;
  onQuoteDraftChange: (q: QuoteDraft) => void;
  onPublish: () => void;
  onPickBid: (legId: string, bidId: string) => void;
  onDropBid: (legId: string, bidId: string) => void;
  onNegotiate: (legId: string, bidId: string) => void;
  onCounter: (legId: string, bidId: string, amount: number) => void;
  onSendQuote: () => void;
  onAdjustAndRepub: (legId: string) => void;
}

export interface DrawerHeaderProps {
  title: string;
  subtitle?: string;
}

export interface PublishDrawerProps {
  loads: Load[];
  publishDraft: PublishDraft;
  onPublishDraftChange: (p: PublishDraft) => void;
  onPublish: () => void;
}

export interface SourcingDrawerProps {
  loads: Load[];
  legId: string;
  onPickBid: (legId: string, bidId: string) => void;
  onDropBid: (legId: string, bidId: string) => void;
  onNegotiate: (legId: string, bidId: string) => void;
  onAdjustAndRepub: (legId: string) => void;
}

export interface NegotiateDrawerProps {
  loads: Load[];
  legId: string;
  bidId: string;
  onCounter: (legId: string, bidId: string, amount: number) => void;
}

export interface QuoteDrawerProps {
  loads: Load[];
  quoteDraft: QuoteDraft;
  onQuoteDraftChange: (q: QuoteDraft) => void;
  onSendQuote: () => void;
}

export interface NotificationsDrawerProps {
  notifications: Notification[];
}
