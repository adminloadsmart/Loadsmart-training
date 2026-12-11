'use client';

import * as React from 'react';
import { AnimatePresence, motion } from 'framer-motion';

import { DrawerPanel } from '@/components/load-console/LoadConsoleDrawers';
import { LoadBoard } from '@/components/load-console/LoadBoard';
import { LegLifecycle } from '@/components/load-console/LegLifecycle';
import { findLeg } from '@/data/load-console-data';
import { useLoadConsole } from '@/hooks/useLoadConsole';
import { getOrderedRevealMotion } from '@/lib/animations';
import type { Leg } from '@/types/load-console';

export function LoadConsole() {
  const loadConsole = useLoadConsole();
  const closeDrawer = loadConsole.closeDrawer;

  // Keyboard: Escape closes the drawer
  React.useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeDrawer();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [closeDrawer]);

  // ── Handlers that need load context ─────────────────────────────────────

  const handleRowClick = (legId: string) => {
    const leg = findLeg(loadConsole.loads, legId);
    if (!leg) return;
    if (!leg.offer) {
      loadConsole.openPublishDrawer(legId);
    } else {
      loadConsole.goTo('leg-lifecycle', legId);
    }
  };

  const handleViewBidsOrPublish = (legId: string) => {
    const leg = findLeg(loadConsole.loads, legId);
    if (!leg) return;
    if (!leg.offer) {
      loadConsole.openPublishDrawer(legId);
    } else {
      loadConsole.openSourcingDrawer(legId);
    }
  };

  const handleSendQuote = (legId: string) => {
    loadConsole.openQuoteDrawer(legId);
  };

  return (
    <div className="flex flex-col gap-0 relative">
      {/* Main content */}
      <AnimatePresence>
        {loadConsole.page === 'board' ? (
          <motion.div key="load-console-board" {...getOrderedRevealMotion(0)}>
            <LoadBoard
              loads={loadConsole.loads}
              activeBoardTab={loadConsole.activeBoardTab}
              boardSearchQuery={loadConsole.boardSearchQuery}
              onTabChange={loadConsole.setActiveBoardTab}
              onSearch={loadConsole.setBoardSearchQuery}
              onRowClick={handleRowClick}
              onPublish={(id) => loadConsole.openPublishDrawer(id)}
              onViewBids={(id) => handleViewBidsOrPublish(id)}
              onSendQuote={handleSendQuote}
              onOpenLegLifecycle={(id) => loadConsole.goTo('leg-lifecycle', id)}
            />
          </motion.div>
        ) : (
          <motion.div
            key={`load-console-leglife-${loadConsole.activeLegId ?? 'none'}`}
            {...getOrderedRevealMotion(0)}
          >
            <LegLifecycle
              legId={loadConsole.activeLegId ?? ''}
              loads={loadConsole.loads}
              onBack={() => loadConsole.goTo('board')}
              onOpenSourcing={(id) => loadConsole.openSourcingDrawer(id)}
              onLegDoc={(legId, k) =>
                loadConsole.attachLegDocument(legId, k as keyof Leg['docs'])
              }
              onLegPing={loadConsole.addLegPing}
              onLegAdvance={loadConsole.advanceLeg}
              onLegRunAll={loadConsole.runLegToCompletion}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Drawer overlays */}
      <DrawerPanel
        drawer={loadConsole.drawer}
        loads={loadConsole.loads}
        publishDraft={loadConsole.publishDraft}
        quoteDraft={loadConsole.quoteDraft}
        notifications={loadConsole.notifications}
        onClose={loadConsole.closeDrawer}
        onPublishDraftChange={loadConsole.setPublishDraft}
        onQuoteDraftChange={loadConsole.setQuoteDraft}
        onPublish={loadConsole.publishLeg}
        onPickBid={loadConsole.acceptBid}
        onDropBid={loadConsole.rejectBid}
        onNegotiate={loadConsole.openNegotiateDrawer}
        onCounter={loadConsole.counterBid}
        onSendQuote={loadConsole.sendQuote}
        onAdjustAndRepub={(id) => loadConsole.openPublishDrawer(id)}
      />

      {/* Toast */}
      {loadConsole.toast && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed bottom-6 left-1/2 z-[70] -translate-x-1/2 rounded-lg bg-foreground px-4 py-2.5 text-xs font-medium text-background shadow-lg transition-opacity"
        >
          {loadConsole.toast}
        </div>
      )}
    </div>
  );
}
