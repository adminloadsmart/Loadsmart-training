'use client';

import * as React from 'react';
import { apLoad } from '@/lib/payables/ap-api';
import { type ApLoad } from '@/lib/payables/ap-data';
import { useGetApLoadQuery } from '@/store/api/payablesApi';
import { useAp, type ApPanel } from '@/components/payables/ApStore';
import {
  LostForm,
  PodForm,
  ReceivedForm,
} from '@/components/payables/drawers/PodDrawers';
import {
  DedForm,
  DelDedModal,
} from '@/components/payables/drawers/DeductionDrawers';
import {
  ApproveDrawer,
  RejectDrawer,
  RequestForm,
  WithdrawModal,
} from '@/components/payables/drawers/RequestDrawers';
import { PayForm } from '@/components/payables/drawers/PayDrawer';
import { CallForm } from '@/components/payables/drawers/CallDrawer';
import {
  AdviceModal,
  DocModal,
} from '@/components/payables/drawers/ViewerModals';

/** Renders the open drawer or modal. */
export function ApOverlays() {
  const { panel, panelKey, panelOpen, lastDrawer, lastModal } = useAp();
  const drawerOn = Boolean(panelOpen && panel && lastDrawer?.key === panelKey);
  const modalOn = Boolean(panelOpen && panel && lastModal?.key === panelKey);
  const drawerLoad = usePanelLoad(lastDrawer?.panel.id);
  const modalLoad = usePanelLoad(lastModal?.panel.id);

  return (
    <>
      {lastDrawer && drawerLoad ? (
        <DrawerFor
          key={lastDrawer.key}
          panel={lastDrawer.panel}
          load={drawerLoad}
          isOpen={drawerOn}
        />
      ) : null}
      {lastModal && modalLoad ? (
        <ModalFor
          key={lastModal.key}
          panel={lastModal.panel}
          load={modalLoad}
          isOpen={modalOn}
        />
      ) : null}
    </>
  );
}

/** The load a drawer or modal is about, as the page has it. */
function usePanelLoad(id: string | undefined) {
  const { currentData } = useGetApLoadQuery(id ?? '', { skip: !id });
  return React.useMemo(
    () => (currentData ? apLoad(currentData) : null),
    [currentData]
  );
}

function DrawerFor({
  panel,
  load,
  isOpen,
}: {
  panel: ApPanel;
  load: ApLoad;
  isOpen: boolean;
}) {
  switch (panel.kind) {
    case 'pod':
      return <PodForm load={load} isOpen={isOpen} />;
    case 'received':
      return <ReceivedForm load={load} isOpen={isOpen} />;
    case 'lost':
      return <LostForm load={load} isOpen={isOpen} />;
    case 'ded':
      return (
        <DedForm load={load} deductionId={panel.deductionId} isOpen={isOpen} />
      );
    case 'request':
      return <RequestForm load={load} isOpen={isOpen} />;
    case 'pay':
      return (
        <PayForm
          load={load}
          requestId={panel.requestId}
          paymentId={panel.paymentId}
          isOpen={isOpen}
        />
      );
    case 'call':
      return <CallForm load={load} callId={panel.callId} isOpen={isOpen} />;
    case 'approve':
      return (
        <ApproveDrawer
          load={load}
          requestId={panel.requestId}
          isOpen={isOpen}
        />
      );
    case 'reject':
      return (
        <RejectDrawer load={load} requestId={panel.requestId} isOpen={isOpen} />
      );
    default:
      return null;
  }
}

function ModalFor({
  panel,
  load,
  isOpen,
}: {
  panel: ApPanel;
  load: ApLoad;
  isOpen: boolean;
}) {
  switch (panel.kind) {
    case 'delDed':
      return (
        <DelDedModal
          load={load}
          deductionId={panel.deductionId}
          isOpen={isOpen}
        />
      );
    case 'withdraw':
      return (
        <WithdrawModal
          load={load}
          requestId={panel.requestId}
          isOpen={isOpen}
        />
      );
    case 'advice':
      return (
        <AdviceModal
          load={load}
          requestId={panel.requestId}
          paymentId={panel.paymentId}
          isOpen={isOpen}
        />
      );
    case 'doc':
      return <DocModal load={load} docId={panel.docId} isOpen={isOpen} />;
    default:
      return null;
  }
}
