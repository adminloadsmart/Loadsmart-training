'use client';

import * as React from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';

import { CommonEmptyState } from '@/components/admin/ui/CommonDataTable';
import { ChargesAdvanceTab } from '@/components/tracking/detail/charges/ChargesAdvanceTab';
import { DocumentsTab } from '@/components/tracking/detail/documents/DocumentsTab';
import { UploadDocumentDrawer } from '@/components/tracking/detail/documents/UploadDocumentDrawer';
import { PodDeliveryTab } from '@/components/tracking/detail/pod/PodDeliveryTab';
import { TrackingActivityTab } from '@/components/tracking/detail/TrackingActivityTab';
import { TrackingAlertStrips } from '@/components/tracking/detail/TrackingAlertStrips';
import { TrackingCallsTab } from '@/components/tracking/detail/TrackingCallsTab';
import { TrackingDetailHeader } from '@/components/tracking/detail/TrackingDetailHeader';
import { TrackingLoadDetailSkeleton } from '@/components/tracking/detail/TrackingLoadDetailSkeleton';
import { TrackingNextStep } from '@/components/tracking/detail/TrackingNextStep';
import {
  TrackingContactsCard,
  TrackingEwayCard,
  TrackingLocationCard,
} from '@/components/tracking/detail/TrackingSideCards';
import { TrackingTripTab } from '@/components/tracking/detail/TrackingTripTab';
import { ApprovalDrawer } from '@/components/tracking/drawers/ApprovalDrawer';
import {
  approvalFromDetail,
  type ApprovalItem,
} from '@/lib/loadsmart-ops/approvals';
import { ChargeQueryDrawer } from '@/components/tracking/drawers/ChargeQueryDrawer';
import { EditLoadDrawer } from '@/components/tracking/drawers/EditLoadDrawer';
import { LogCallDrawer } from '@/components/tracking/drawers/LogCallDrawer';
import { ManualLocationDrawer } from '@/components/tracking/drawers/ManualLocationDrawer';
import { ReassignTrackingDrawer } from '@/components/tracking/drawers/ReassignTrackingDrawer';
import { RecordAdvancePaymentDrawer } from '@/components/tracking/drawers/RecordAdvancePaymentDrawer';
import { RequestAdvanceDrawer } from '@/components/tracking/drawers/RequestAdvanceDrawer';
import { CONSOLE_TEAMS } from '@/data/auth/teams';
import {
  DEFAULT_TRACKING_DETAIL_TAB,
  TRACKING_DETAIL_TABS,
} from '@/data/tracking-detail';
import { useConsoleAccess } from '@/hooks/useConsoleAccess';
import { useTrackingLoadDetail } from '@/hooks/useTrackingLoadDetail';
import { getApiErrorMessage } from '@/lib/api/getApiErrorMessage';
import {
  useClaimTrackingLoadMutation,
  useUnclaimTrackingLoadMutation,
} from '@/store/api/loadsmartOpsApi';
import type {
  TrackingDetailTab,
  TrackingDrawerKind,
  TrackingLoadDetailScreenProps,
} from '@/types/components/tracking';
import {
  BUTTON,
  CARD,
  CONSOLE_ROOT_CLASSES,
  LAYOUT,
  TAB_BAR_CLASSES,
} from '@/data/console-ui';

/**
 * One load on the Tracking desk ("Tracking · Loadsmart Admin"): header, next step, the tabs —
 * Trip, Documents, Charges and advance, POD and delivery, Calls, Activity — and the side cards.
 */
export function TrackingLoadDetailScreen({
  loadId,
}: TrackingLoadDetailScreenProps) {
  const {
    detail,
    isLoading,
    activityLoading,
    isError,
    error,
    refresh,
    isRefreshing,
  } = useTrackingLoadDetail(loadId);
  const [claimLoad] = useClaimTrackingLoadMutation();
  const [unclaimLoad, { isLoading: unclaiming }] =
    useUnclaimTrackingLoadMutation();
  const { team } = useConsoleAccess();
  const [tab, setTab] = React.useState<TrackingDetailTab>(
    DEFAULT_TRACKING_DETAIL_TAB
  );
  const [drawer, setDrawer] = React.useState<TrackingDrawerKind | null>(null);
  // The POD tab's Upload POD drawer, opened from the tab or the next-step banner.
  const [podOpen, setPodOpen] = React.useState(false);
  // The charge whose shipper query drawer is open (row click in the charges table).
  const [openChargeId, setOpenChargeId] = React.useState<string | null>(null);
  const [approving, setApproving] = React.useState<ApprovalItem | null>(null);
  const [payingChargeId, setPayingChargeId] = React.useState<string | null>(
    null
  );

  if (isLoading) {
    return <TrackingLoadDetailSkeleton />;
  }

  if (!detail) {
    return (
      <div className="flex flex-col gap-3.5">
        <Link
          href="/tracking"
          className="inline-flex w-fit items-center gap-1.5 text-[13px] font-semibold text-[#1D4FD8] hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          Back to Tracking
        </Link>
        <CommonEmptyState
          title="Load not found"
          description={
            isError
              ? getApiErrorMessage(error)
              : 'It may have been closed or moved off the tracking desk.'
          }
        />
      </div>
    );
  }

  const { load } = detail;
  const closeDrawer = () => setDrawer(null);

  const tabCount: Partial<Record<TrackingDetailTab, number>> = {
    documents: detail.documents.filter((doc) => doc.file).length,
    charges: detail.charges.length + (detail.advance ? 1 : 0) || undefined,
    calls: detail.calls.length,
  };

  const handleClaim = () =>
    claimLoad(load.id)
      .unwrap()
      .then(() =>
        toast.success(`${load.loadNo} moved to My loads`, {
          description: 'Nobody else in Tracking sees it now.',
        })
      )
      .catch((claimError) =>
        toast.error('Could not claim the load', {
          description: getApiErrorMessage(claimError),
        })
      );

  const reference = detail.elrNumber ?? load.loadNo;
  const handleUnclaim = () =>
    unclaimLoad(load.id)
      .unwrap()
      .then(() =>
        toast.success(`${reference} is back in New loads`, {
          description: 'Anyone in Tracking can claim it now.',
        })
      )
      .catch((unclaimError) =>
        toast.error('Could not unclaim the load', {
          description: getApiErrorMessage(unclaimError),
        })
      );

  return (
    <div className={CONSOLE_ROOT_CLASSES}>
      <Link href="/tracking" className={BUTTON.back}>
        <ArrowLeft />
        Back to Tracking
      </Link>

      <TrackingDetailHeader
        detail={detail}
        onClaim={handleClaim}
        onCall={() => setDrawer('call')}
        onLocation={() => setDrawer('location')}
        onEdit={() => setDrawer('edit')}
        canManageOwner={
          Boolean(detail.trackingOwner?.isMe) ||
          team === CONSOLE_TEAMS.superAdmin
        }
        onReassign={() => setDrawer('reassign')}
        onUnclaim={handleUnclaim}
        unclaiming={unclaiming}
      />

      <TrackingAlertStrips loadId={detail.load.id} />

      <TrackingNextStep
        detail={detail}
        onClaim={handleClaim}
        onTab={setTab}
        onUpload={() => {
          setTab('documents');
          setDrawer('upload');
        }}
        onUploadPod={() => {
          setTab('pod');
          setPodOpen(true);
        }}
        onAdvance={() => setDrawer('advance')}
        onPay={() => setDrawer('pay')}
        onApprove={() => setApproving(approvalFromDetail(detail))}
        onLocation={() => setDrawer('location')}
        onCall={() => setDrawer('call')}
        canManage={team === CONSOLE_TEAMS.superAdmin}
      />

      <div className={LAYOUT.detailGrid}>
        <div className={LAYOUT.column}>
          <section className={CARD.base}>
            <div
              className={TAB_BAR_CLASSES}
              role="tablist"
              aria-label="Load sections"
            >
              {TRACKING_DETAIL_TABS.map((item) => {
                const count = tabCount[item.id];
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={tab === item.id}
                    data-active={tab === item.id}
                    onClick={() => setTab(item.id)}
                  >
                    {item.label}
                    {count !== undefined ? ` (${count})` : ''}
                  </button>
                );
              })}
            </div>
            <div className={CARD.body}>
              {tab === 'trip' ? <TrackingTripTab detail={detail} /> : null}
              {tab === 'documents' ? <DocumentsTab detail={detail} /> : null}
              {tab === 'charges' ? (
                <ChargesAdvanceTab
                  detail={detail}
                  onRequestAdvance={() => setDrawer('advance')}
                  onRecordPayment={() => setDrawer('pay')}
                  onOpenCharge={setOpenChargeId}
                  onApprove={(chargeId) =>
                    setApproving(approvalFromDetail(detail, chargeId))
                  }
                  onPayCharge={setPayingChargeId}
                  canApprove={team === CONSOLE_TEAMS.superAdmin}
                />
              ) : null}
              {tab === 'pod' ? (
                <PodDeliveryTab
                  detail={detail}
                  uploadOpen={podOpen}
                  onUploadOpenChange={setPodOpen}
                />
              ) : null}
              {tab === 'calls' ? (
                <TrackingCallsTab
                  detail={detail}
                  onLogCall={() => setDrawer('call')}
                />
              ) : null}
              {tab === 'activity' ? (
                <TrackingActivityTab
                  detail={detail}
                  loading={activityLoading}
                />
              ) : null}
            </div>
          </section>
        </div>

        <div className={LAYOUT.column}>
          <TrackingLocationCard
            detail={detail}
            onLocation={() => setDrawer('location')}
            onRefresh={refresh}
            refreshing={isRefreshing}
          />
          <TrackingEwayCard detail={detail} />
          <TrackingContactsCard detail={detail} />
        </div>
      </div>

      {/* Mounted only while open so each opening starts from a fresh form. */}
      {drawer === 'advance' ? (
        <RequestAdvanceDrawer detail={detail} open onClose={closeDrawer} />
      ) : null}
      {drawer === 'pay' ? (
        <RecordAdvancePaymentDrawer
          detail={detail}
          open
          onClose={closeDrawer}
        />
      ) : null}
      {drawer === 'location' ? (
        <ManualLocationDrawer detail={detail} open onClose={closeDrawer} />
      ) : null}
      {drawer === 'call' ? (
        <LogCallDrawer detail={detail} open onClose={closeDrawer} />
      ) : null}
      {drawer === 'edit' ? (
        <EditLoadDrawer detail={detail} open onClose={closeDrawer} />
      ) : null}
      {drawer === 'reassign' ? (
        <ReassignTrackingDrawer
          loadId={load.id}
          reference={reference}
          currentOwnerId={detail.trackingOwner?.id ?? null}
          onClose={closeDrawer}
        />
      ) : null}
      {drawer === 'upload' ? (
        <UploadDocumentDrawer
          loadId={load.id}
          reference={detail.elrNumber ?? load.loadNo}
          documents={detail.documents}
          initialType=""
          initialEwayExpiry={detail.ewayExpiry}
          onClose={closeDrawer}
        />
      ) : null}
      {approving ? (
        <ApprovalDrawer item={approving} onClose={() => setApproving(null)} />
      ) : null}
      {payingChargeId ? (
        <RecordAdvancePaymentDrawer
          detail={detail}
          chargeId={payingChargeId}
          open
          onClose={() => setPayingChargeId(null)}
        />
      ) : null}
      {openChargeId ? (
        <ChargeQueryDrawer
          key={openChargeId}
          detail={detail}
          chargeId={openChargeId}
          onClose={() => setOpenChargeId(null)}
        />
      ) : null}
    </div>
  );
}
