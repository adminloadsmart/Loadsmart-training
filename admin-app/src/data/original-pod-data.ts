import { bankOf } from '@/data/payables-data';
import type { PipTone } from '@/types/common';
import type { PodRecord, PodStatus } from '@/types/components/payables';
import type {
  LsLoadDetail,
  LsOriginalPod,
  LsOriginalPodView,
} from '@/types/payables-api';

export const ORIGINAL_POD_PAGE = {
  back: 'Back to Payables',
  subtitle: 'Carrier original POD',
  emptyTitle: 'No POD records here',
  emptyDescription: 'Try a different search.',
  loading: 'Loading POD records',
  loadError: "Couldn't load POD records",
  deadlineNote:
    'Uses the POD deadline captured for this load. The exact operational deadline and start event need confirmation.',
  issueNote:
    'Delivery issue recorded. Wait for Receivables to confirm the shipper payment.',
  balanceNote:
    'Request the carrier balance after receiving a clean original signed POD.',
  historyEmptyTitle: 'No payment requests in this view',
  historyEmptyDescription: 'Try another filter or clear your search.',
  noActivity: 'No activity recorded yet.',
} as const;

export const ORIGINAL_POD_TABLE_HEADERS = [
  'Load',
  'Broker',
  'Delivered',
  'Original POD',
  'Courier / Docket',
  'Action',
];

/** The tracker's statuses, as the API names them. */
export const POD_STATUS: Record<PodStatus, { label: string; tone: PipTone }> = {
  yet_to_dispatch: { label: 'Yet to dispatch', tone: 'muted' },
  dispatched: { label: 'Dispatched', tone: 'blue' },
  received_filed: { label: 'Received', tone: 'green' },
  not_contactable: { label: 'Not contactable', tone: 'red' },
  not_traceable: { label: 'Not traceable', tone: 'red' },
};

export const POD_STATUS_OPTIONS = (Object.keys(POD_STATUS) as PodStatus[]).map(
  (value) => ({ value, label: POD_STATUS[value].label })
);

/** Every status, so GET /original-pods also returns received PODs. */
export const ALL_POD_STATUSES = POD_STATUS_OPTIONS.map(({ value }) => value);

/** The load's state beside its number on the POD page. */
export const loadStatusPip = (
  record: PodRecord
): { label: string; tone: PipTone } =>
  record.loadStatus === 'Closed'
    ? { label: 'Closed', tone: 'green' }
    : { label: 'Delivered', tone: record.deliveryIssue ? 'red' : 'blue' };

export const podHref = (loadId: string) =>
  `/payables/original-pod/${encodeURIComponent(loadId)}`;

const trackerFields = (tracker: LsOriginalPod | null) => ({
  deliveredOn: tracker?.deliveredOn ?? null,
  status: tracker?.status ?? 'yet_to_dispatch',
  courier: tracker?.courierName ?? null,
  docket: tracker?.docketNumber ?? null,
  holder: tracker?.holder ?? null,
  receivedAt: tracker?.receivedAt ?? null,
  penalty:
    tracker?.penaltyAmount != null ? Number(tracker.penaltyAmount) : null,
  calls: tracker?.calls ?? [],
});

/** One row of GET /original-pods → the POD list's record. */
export const podRecordFromView = (view: LsOriginalPodView): PodRecord => ({
  loadId: view.load.id,
  loadNo: view.load.code,
  reference: view.load.vehicleNumber,
  loadStatus: 'Delivered',
  deliveryIssue: false,
  ...trackerFields(view.tracker),
  penalty: view.penalty,
  carrier: { broker: view.partner?.name ?? '—', bank: '—', tdsPercent: null },
});

/** GET /loads/:loadId → the POD page's record. */
export function podRecordFromDetail(detail: LsLoadDetail): PodRecord {
  const { load, partner } = detail.sourcing;
  return {
    loadId: load.id,
    loadNo: load.code,
    reference: load.elrNumber ?? load.vehicleNumber,
    loadStatus: load.status === 'closed' ? 'Closed' : 'Delivered',
    deliveryIssue: load.status === 'delivered_with_issues',
    ...trackerFields(detail.originalPod),
    carrier: {
      broker: partner?.name ?? '—',
      bank: bankOf(partner),
      tdsPercent: partner ? Number(partner.tdsPercent) : null,
    },
  };
}
