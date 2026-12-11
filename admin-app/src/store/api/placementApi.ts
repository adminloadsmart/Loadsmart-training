import { formatAddressLine } from '@/lib/address-format';
import { getBackendApiUrl } from '@/lib/api/apiBaseUrl';
import { baseApi } from '@/store/api/baseApi';
import type { ApiDataResponse } from '@/types/auth';
import type {
  PlacementFullAddress,
  SendRequirementBody,
  SendRequirementResponse,
} from '@/types/loadsmart-ops';
import type {
  ChangeTruckReason,
  BrokerSearchResult,
  BrokersTableResponse,
  ExtendReason,
  FinalBidsResponse,
  FloorApprovalKind,
  FloorApprovalQueueItem,
  FloorApprovalStatus,
  LostReason,
  MemoAfterAcceptance,
  MemoChecklist,
  NotLowestReason,
  PlacementCallBody,
  PlacementHeader,
  PlacementQueueArgs,
  PlacementQueueResponse,
  ShipperBidThread,
  ShipperCallBody,
  StaffAlertsResponse,
  TimelineFilter,
  TimelineResponse,
  TruckCancelReason,
} from '@/types/placement-v2';

const unwrap = <T>(response: ApiDataResponse<T>) => response.data;

const ops = (path: string) => getBackendApiUrl(`loadsmart-ops/${path}`);

/** The header's `requirement.pickup`/`drop` sometimes arrive as the full address object (the
 *  same shape the v1 board sends) instead of the plain string the type promises — collapse it to
 *  one line so the header card can keep treating it as a string. */
function addressToLine(
  value: string | PlacementFullAddress | null
): string | null {
  if (!value || typeof value === 'string') return value;
  return (
    formatAddressLine({
      lines: [value.label, value.addressLine1, value.areaLocality],
      city: value.city,
      state: value.state,
      pinCode: value.pinCode,
    }) ?? value.full
  );
}

function transformPlacementHeader(
  response: ApiDataResponse<PlacementHeader>
): PlacementHeader {
  const header = unwrap(response);
  return {
    ...header,
    requirement: {
      ...header.requirement,
      pickup: addressToLine(
        header.requirement.pickup as string | PlacementFullAddress | null
      ),
      drop: addressToLine(
        header.requirement.drop as string | PlacementFullAddress | null
      ),
    },
  };
}

/** What a change on the load page refreshes: its header, the brokers table and the queue. */
const loadTags = (sourcingId: string) => [
  { type: 'PlacementHeader' as const, id: sourcingId },
  { type: 'PlacementBrokers' as const, id: sourcingId },
  { type: 'PlacementQueue' as const, id: 'LIST' },
];

/** A change past the brokers table (the shipper's answer, the memo, the truck, lost): the whole
 *  load page, including the old page response the Truck and driver / memo tabs read. */
const afterShipper = (sourcingId: string) => [
  ...loadTags(sourcingId),
  { type: 'PlacementShipperBid' as const, id: sourcingId },
  { type: 'PlacementTimeline' as const, id: sourcingId },
  { type: 'PlacementChecklist' as const, id: sourcingId },
  { type: 'PlacementFinalBids' as const, id: sourcingId },
  { type: 'PlacementLoad' as const, id: sourcingId },
];

/** Drops empty values so the backend's strict query validators accept the call. `view` is a
 *  frontend-only grouping (New/My/All loads) — the backend only knows the `mine`/`unclaimed`
 *  booleans it already filters on, so it's translated here rather than sent as-is. */
export function placementQueueParams(args: PlacementQueueArgs | void) {
  const { view, ...rest } = args ?? {};
  const resolved: Omit<PlacementQueueArgs, 'view'> = {
    ...rest,
    ...(view === 'mine' ? { mine: true } : {}),
    ...(view === 'new' ? { unclaimed: true } : {}),
  };
  const params: Record<string, string | number | boolean> = {};
  for (const [key, value] of Object.entries(resolved)) {
    if (
      value === undefined ||
      value === null ||
      value === '' ||
      value === false
    )
      continue;
    params[key] = value as string | number | boolean;
  }
  return params;
}

/** Move load (ADM-PLC-030, Super Admin only). */
export const MOVE_LOAD_REASONS = [
  { id: 'balancing_workload', label: 'Balancing workload' },
  { id: 'member_on_leave', label: 'Member on leave' },
  { id: 'shipper_relationship', label: 'Shipper relationship' },
  { id: 'other', label: 'Other' },
] as const;
export type MoveLoadReason = (typeof MOVE_LOAD_REASONS)[number]['id'];

/**
 * Placement console v2 (spec 30 Nov 2026): the work queue (ADM-PLC-001), claim and move, and the
 * staff alerts behind the bell (ADM-PLC-002). The load page's endpoints join this slice in
 * phase 4b/4c.
 */
export const placementApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getPlacementQueue: builder.query<
      PlacementQueueResponse,
      PlacementQueueArgs | void
    >({
      query: (args) => ({
        url: getBackendApiUrl('loadsmart-ops/placement/queue'),
        params: placementQueueParams(args),
      }),
      transformResponse: unwrap<PlacementQueueResponse>,
      providesTags: [{ type: 'PlacementQueue' as const, id: 'LIST' }],
    }),

    /** "Claim is the only way a member takes a load." 409 "Claimed by <name>" when another member
     *  got there first. */
    claimLoad: builder.mutation<unknown, string>({
      query: (sourcingId) => ({
        url: getBackendApiUrl(`loadsmart-ops/sourcings/${sourcingId}/claim`),
        method: 'POST',
      }),
      invalidatesTags: (result, error, sourcingId) => [
        { type: 'PlacementQueue' as const, id: 'LIST' },
        { type: 'PlacementHeader' as const, id: sourcingId },
        { type: 'PlacementBoard' as const, id: 'LIST' },
        { type: 'PlacementLoad' as const, id: sourcingId },
      ],
    }),

    /** Super Admin moves a load to a member, or back to unclaimed (`ownerId: null`). */
    moveLoad: builder.mutation<
      unknown,
      {
        sourcingId: string;
        ownerId: string | null;
        reason: MoveLoadReason;
        note?: string;
      }
    >({
      query: ({ sourcingId, ...body }) => ({
        url: getBackendApiUrl(`loadsmart-ops/sourcings/${sourcingId}/owner`),
        method: 'PATCH',
        body: { ...body, team: 'placement' },
      }),
      invalidatesTags: (result, error, { sourcingId }) => [
        { type: 'PlacementQueue' as const, id: 'LIST' },
        { type: 'PlacementHeader' as const, id: sourcingId },
      ],
    }),

    // --- The load page (ADM-PLC-010) -----------------------------------------------------------
    getPlacementHeader: builder.query<PlacementHeader, string>({
      query: (sourcingId) => ({
        url: ops(`placement/loads/${sourcingId}/header`),
      }),
      transformResponse: transformPlacementHeader,
      providesTags: (result, error, sourcingId) => [
        { type: 'PlacementHeader' as const, id: sourcingId },
      ],
    }),

    getBrokersTable: builder.query<BrokersTableResponse, string>({
      query: (sourcingId) => ({
        url: ops(`placement/loads/${sourcingId}/brokers`),
      }),
      transformResponse: unwrap<BrokersTableResponse>,
      providesTags: (result, error, sourcingId) => [
        { type: 'PlacementBrokers' as const, id: sourcingId },
      ],
    }),

    /** "Send rate request": the WhatsApp requirement to the ticked brokers (all matched when
     *  `partnerIds` is left out). Re-sending skips a broker who already has it. */
    sendRateRequest: builder.mutation<
      SendRequirementResponse,
      { sourcingId: string; body?: SendRequirementBody }
    >({
      query: ({ sourcingId, body }) => ({
        url: ops(`sourcings/${sourcingId}/requirement`),
        method: 'POST',
        body: body ?? {},
      }),
      transformResponse: unwrap<SendRequirementResponse>,
      invalidatesTags: (result, error, { sourcingId }) => loadTags(sourcingId),
    }),

    searchBrokers: builder.query<
      { biddingOpen: boolean; results: BrokerSearchResult[] },
      { sourcingId: string; q: string }
    >({
      query: ({ sourcingId, q }) => ({
        url: ops(`placement/loads/${sourcingId}/broker-search`),
        params: { q },
      }),
      transformResponse: unwrap<{
        biddingOpen: boolean;
        results: BrokerSearchResult[];
      }>,
    }),

    addBrokers: builder.mutation<
      {
        added: { brokerId: string; name: string; partnerId: string }[];
        failed: { brokerId: string; reason: string }[];
      },
      { sourcingId: string; brokerIds: string[] }
    >({
      query: ({ sourcingId, brokerIds }) => ({
        url: ops(`sourcings/${sourcingId}/brokers/bulk`),
        method: 'POST',
        body: { brokerIds },
      }),
      transformResponse: unwrap<{
        added: { brokerId: string; name: string; partnerId: string }[];
        failed: { brokerId: string; reason: string }[];
      }>,
      invalidatesTags: (result, error, { sourcingId }) => loadTags(sourcingId),
    }),

    logPlacementCall: builder.mutation<
      unknown,
      { sourcingId: string; body: PlacementCallBody }
    >({
      query: ({ sourcingId, body }) => ({
        url: ops(`placement/loads/${sourcingId}/calls`),
        method: 'POST',
        body,
      }),
      invalidatesTags: (result, error, { sourcingId }) => [
        ...loadTags(sourcingId),
        { type: 'PlacementTimeline' as const, id: sourcingId },
      ],
    }),

    askTruckNumber: builder.mutation<
      unknown,
      { sourcingId: string; partnerId: string }
    >({
      query: ({ sourcingId, partnerId }) => ({
        url: ops(
          `placement/loads/${sourcingId}/brokers/${partnerId}/ask-truck`
        ),
        method: 'POST',
      }),
      invalidatesTags: (result, error, { sourcingId }) => loadTags(sourcingId),
    }),

    /** "Verified by hand" on a bid's truck when Vahan couldn't be reached (doc: a required note). */
    verifyBidTruckByHand: builder.mutation<
      unknown,
      { sourcingId: string; partnerId: string; note: string }
    >({
      query: ({ sourcingId, partnerId, note }) => ({
        url: ops(
          `placement/loads/${sourcingId}/brokers/${partnerId}/verify-truck`
        ),
        method: 'POST',
        body: { note },
      }),
      invalidatesTags: (result, error, { sourcingId }) => loadTags(sourcingId),
    }),

    /** "Min cut guidance": the smallest cut worth asking for; null clears it. */
    setMinCut: builder.mutation<
      unknown,
      { sourcingId: string; amount: number | null }
    >({
      query: ({ sourcingId, amount }) => ({
        url: ops(`placement/loads/${sourcingId}/min-cut`),
        method: 'PUT',
        body: { amount },
      }),
      invalidatesTags: (result, error, { sourcingId }) => loadTags(sourcingId),
    }),

    extendBidding: builder.mutation<
      unknown,
      {
        sourcingId: string;
        minutes: number;
        reason: ExtendReason;
        note?: string;
        newReportingAt?: string;
      }
    >({
      query: ({ sourcingId, ...body }) => ({
        url: ops(`placement/loads/${sourcingId}/extend-bidding`),
        method: 'POST',
        body,
      }),
      invalidatesTags: (result, error, { sourcingId }) => loadTags(sourcingId),
    }),

    /** "Send to shipper". 409 with `below_floor` details opens the floor prompt; 400 `not_lowest`
     *  asks for a reason. */
    sendPlacementOffer: builder.mutation<
      unknown,
      {
        sourcingId: string;
        partnerBidId: string;
        price: number;
        notLowestReason?: NotLowestReason;
        reasonText?: string;
        note?: string;
      }
    >({
      query: ({ sourcingId, ...body }) => ({
        url: ops(`placement/loads/${sourcingId}/offer`),
        method: 'POST',
        body,
      }),
      invalidatesTags: (result, error, { sourcingId }) => [
        ...loadTags(sourcingId),
        { type: 'PlacementShipperBid' as const, id: sourcingId },
        { type: 'PlacementTimeline' as const, id: sourcingId },
      ],
    }),

    /** "Send to Super Admin" from the floor prompt. */
    requestFloorApproval: builder.mutation<
      unknown,
      {
        sourcingId: string;
        kind: FloorApprovalKind;
        partnerBidId?: string;
        price: number;
        note: string;
      }
    >({
      query: ({ sourcingId, ...body }) => ({
        url: ops(`placement/loads/${sourcingId}/floor-approvals`),
        method: 'POST',
        body,
      }),
      invalidatesTags: (result, error, { sourcingId }) => [
        ...loadTags(sourcingId),
        { type: 'PlacementTimeline' as const, id: sourcingId },
      ],
    }),

    // --- Shipper bid (ADM-PLC-012) ----------------------------------------------------------
    getShipperBid: builder.query<ShipperBidThread, string>({
      query: (sourcingId) => ({
        url: ops(`placement/loads/${sourcingId}/shipper-bid`),
      }),
      transformResponse: unwrap<ShipperBidThread>,
      providesTags: (result, error, sourcingId) => [
        { type: 'PlacementShipperBid' as const, id: sourcingId },
      ],
    }),

    /** "Ask the broker" on the shipper's Negotiate price: a lower rate to the broker behind the
     *  bid on WhatsApp (PLC-05). Placement never accepts the shipper's price for him. */
    askBroker: builder.mutation<unknown, { sourcingId: string; rate: number }>({
      query: ({ sourcingId, rate }) => ({
        url: ops(`placement/loads/${sourcingId}/shipper-bid/ask-broker`),
        method: 'POST',
        body: { rate },
      }),
      invalidatesTags: (result, error, { sourcingId }) =>
        afterShipper(sourcingId),
    }),

    /** The broker's answer to Ask the broker, recorded after a call. */
    recordBrokerAnswer: builder.mutation<
      unknown,
      { sourcingId: string; agreed: boolean }
    >({
      query: ({ sourcingId, agreed }) => ({
        url: ops(`placement/loads/${sourcingId}/shipper-bid/broker-answer`),
        method: 'POST',
        body: { agreed },
      }),
      invalidatesTags: (result, error, { sourcingId }) =>
        afterShipper(sourcingId),
    }),

    /** "Log shipper call". A revised rate counts as his acceptance (LS_N_0137); 409
     *  `below_floor` when it needs Super Admin first. */
    logShipperCall: builder.mutation<
      unknown,
      { sourcingId: string; body: ShipperCallBody }
    >({
      query: ({ sourcingId, body }) => ({
        url: ops(`placement/loads/${sourcingId}/shipper-calls`),
        method: 'POST',
        body,
      }),
      invalidatesTags: (result, error, { sourcingId }) =>
        afterShipper(sourcingId),
    }),

    // --- Truck and driver, memo -------------------------------------------------------------
    getMemoChecklist: builder.query<MemoChecklist, string>({
      query: (sourcingId) => ({
        url: ops(`placement/loads/${sourcingId}/checklist`),
      }),
      transformResponse: unwrap<MemoChecklist>,
      providesTags: (result, error, sourcingId) => [
        { type: 'PlacementChecklist' as const, id: sourcingId },
        { type: 'PlacementLoad' as const, id: sourcingId },
      ],
    }),

    /** "On acceptance" on the Load memo tab: each step ticked once it really happened. */
    getMemoAfterAcceptance: builder.query<MemoAfterAcceptance, string>({
      query: (sourcingId) => ({
        url: ops(`placement/loads/${sourcingId}/memo/after-acceptance`),
      }),
      transformResponse: unwrap<MemoAfterAcceptance>,
      providesTags: (result, error, sourcingId) => [
        { type: 'PlacementLoad' as const, id: sourcingId },
      ],
    }),

    /** "Remind broker": LS_N_0107 again, while the driver details are awaited. */
    remindBroker: builder.mutation<unknown, string>({
      query: (sourcingId) => ({
        url: ops(`placement/loads/${sourcingId}/remind-broker`),
        method: 'POST',
      }),
      invalidatesTags: (result, error, sourcingId) => [
        { type: 'PlacementTimeline' as const, id: sourcingId },
      ],
    }),

    withdrawMemo: builder.mutation<
      unknown,
      { sourcingId: string; loadId: string; reason: string }
    >({
      query: ({ loadId, reason }) => ({
        url: ops(`loads/${loadId}/memo/withdraw`),
        method: 'POST',
        body: { reason },
      }),
      invalidatesTags: (result, error, { sourcingId }) =>
        afterShipper(sourcingId),
    }),

    /** Truck cancelled (ADM-PLC-029): after the memo is accepted, before the load is Loaded. */
    truckCancelled: builder.mutation<
      unknown,
      {
        sourcingId: string;
        reason: TruckCancelReason;
        note?: string;
        next: 'new_truck' | 'reopen';
      }
    >({
      query: ({ sourcingId, ...body }) => ({
        url: ops(`placement/loads/${sourcingId}/truck-cancelled`),
        method: 'POST',
        body,
      }),
      invalidatesTags: (result, error, { sourcingId }) =>
        afterShipper(sourcingId),
    }),

    /** Mark lost (ADM-PLC-027): rates left out are filled in by the backend. No messages. */
    markLost: builder.mutation<
      unknown,
      {
        sourcingId: string;
        reasonCode: LostReason;
        note?: string;
        shipperRate?: number;
        brokerRate?: number;
        winningRate?: number;
      }
    >({
      query: ({ sourcingId, ...body }) => ({
        url: ops(`sourcings/${sourcingId}/lost`),
        method: 'POST',
        body,
      }),
      invalidatesTags: (result, error, { sourcingId }) =>
        afterShipper(sourcingId),
    }),

    // --- Timeline and bids after acceptance --------------------------------------------------
    getPlacementTimeline: builder.query<
      TimelineResponse,
      { sourcingId: string; filter: TimelineFilter }
    >({
      query: ({ sourcingId, filter }) => ({
        url: ops(`placement/loads/${sourcingId}/timeline`),
        params: filter === 'all' ? {} : { filter },
      }),
      transformResponse: unwrap<TimelineResponse>,
      providesTags: (result, error, { sourcingId }) => [
        { type: 'PlacementTimeline' as const, id: sourcingId },
      ],
    }),

    getFinalBids: builder.query<FinalBidsResponse, string>({
      query: (sourcingId) => ({
        url: ops(`placement/loads/${sourcingId}/final-bids`),
      }),
      transformResponse: unwrap<FinalBidsResponse>,
      providesTags: (result, error, sourcingId) => [
        { type: 'PlacementFinalBids' as const, id: sourcingId },
      ],
    }),

    // --- Approvals: below-floor prices (Super Admin) -----------------------------------------
    getFloorApprovals: builder.query<
      FloorApprovalQueueItem[],
      FloorApprovalStatus | void
    >({
      query: (status) => ({
        url: ops('placement/floor-approvals'),
        params: status ? { status } : {},
      }),
      transformResponse: unwrap<FloorApprovalQueueItem[]>,
      providesTags: [{ type: 'PlacementFloorApprovals' as const, id: 'LIST' }],
    }),

    decideFloorApproval: builder.mutation<
      unknown,
      {
        approvalId: string;
        sourcingId: string;
        approved: boolean;
        note?: string;
      }
    >({
      query: ({ approvalId, approved, note }) => ({
        url: ops(`placement/floor-approvals/${approvalId}/decision`),
        method: 'POST',
        body: { approved, ...(note ? { note } : {}) },
      }),
      invalidatesTags: (result, error, { sourcingId }) => [
        { type: 'PlacementFloorApprovals' as const, id: 'LIST' },
        ...afterShipper(sourcingId),
      ],
    }),

    // --- Handover doc additions: reassign, send memo, change truck, reject his price, cancel ---

    /** "Reassign" / "Mark as unclaimed": the owner hands the load on, or back to New loads. */
    reassignLoad: builder.mutation<
      unknown,
      {
        sourcingId: string;
        ownerId: string | null;
        reason: MoveLoadReason;
        note?: string;
      }
    >({
      query: ({ sourcingId, ...body }) => ({
        url: ops(`placement/loads/${sourcingId}/reassign`),
        method: 'POST',
        body,
      }),
      invalidatesTags: (result, error, { sourcingId }) => [
        ...loadTags(sourcingId),
        { type: 'PlacementTimeline' as const, id: sourcingId },
      ],
    }),

    /** "Send load memo" / "Resend memo". 409 `reason: checklist` until all four are ticked. */
    sendLoadMemo: builder.mutation<unknown, string>({
      query: (sourcingId) => ({
        url: ops(`placement/loads/${sourcingId}/memo`),
        method: 'POST',
      }),
      invalidatesTags: (result, error, sourcingId) => afterShipper(sourcingId),
    }),

    /** "Change truck": same broker and rate; Vahan runs; the same or a new driver. */
    changeTruck: builder.mutation<
      {
        memo: unknown;
        checks: {
          truck?: { status: string; failures?: string[] } | null;
          blockers: string[];
        };
      },
      {
        sourcingId: string;
        reason: ChangeTruckReason;
        note?: string;
        vehicleNumber: string;
        keepDriver: boolean;
      }
    >({
      query: ({ sourcingId, ...body }) => ({
        url: ops(`placement/loads/${sourcingId}/change-truck`),
        method: 'POST',
        body,
      }),
      transformResponse: unwrap<{
        memo: unknown;
        checks: {
          truck?: { status: string; failures?: string[] } | null;
          blockers: string[];
        };
      }>,
      invalidatesTags: (result, error, { sourcingId }) =>
        afterShipper(sourcingId),
    }),

    /** "Reject" on the shipper's Negotiate price: back to Collecting bids. */
    rejectShipperPrice: builder.mutation<unknown, string>({
      query: (sourcingId) => ({
        url: ops(`placement/loads/${sourcingId}/shipper-bid/reject-price`),
        method: 'POST',
      }),
      invalidatesTags: (result, error, sourcingId) => afterShipper(sourcingId),
    }),

    /** Super Admin's "Cancel load": the reason codes from Settings, and whether it can go now. */
    getLoadCancellation: builder.query<
      {
        canCancel: boolean;
        blocker: string | null;
        reasonCodes: { code: string; label: string }[];
      },
      string
    >({
      query: (loadId) => ({ url: ops(`loads/${loadId}/cancellation`) }),
      transformResponse: unwrap<{
        canCancel: boolean;
        blocker: string | null;
        reasonCodes: { code: string; label: string }[];
      }>,
    }),

    cancelPlacementLoad: builder.mutation<
      unknown,
      { sourcingId: string; loadId: string; reasonCode: string; note?: string }
    >({
      query: ({ loadId, reasonCode, note }) => ({
        url: ops(`loads/${loadId}/cancel`),
        method: 'POST',
        body: { reasonCode, ...(note ? { note } : {}) },
      }),
      invalidatesTags: (result, error, { sourcingId }) =>
        afterShipper(sourcingId),
    }),

    // --- Alerts (the bell) -------------------------------------------------------------------
    getStaffAlerts: builder.query<StaffAlertsResponse, void>({
      query: () => ({
        url: getBackendApiUrl('loadsmart-ops/notifications'),
        params: { limit: 50 },
      }),
      transformResponse: unwrap<StaffAlertsResponse>,
      providesTags: [{ type: 'StaffAlerts' as const, id: 'LIST' }],
    }),
    markStaffAlertRead: builder.mutation<unknown, string>({
      query: (id) => ({
        url: getBackendApiUrl(`loadsmart-ops/notifications/${id}/read`),
        method: 'POST',
      }),
      invalidatesTags: [{ type: 'StaffAlerts' as const, id: 'LIST' }],
    }),
    markAllStaffAlertsRead: builder.mutation<unknown, void>({
      query: () => ({
        url: getBackendApiUrl('loadsmart-ops/notifications/read-all'),
        method: 'POST',
      }),
      invalidatesTags: [{ type: 'StaffAlerts' as const, id: 'LIST' }],
    }),
  }),
});

export const {
  useGetPlacementQueueQuery,
  useClaimLoadMutation,
  useMoveLoadMutation,
  useGetPlacementHeaderQuery,
  useGetBrokersTableQuery,
  useSendRateRequestMutation,
  useSearchBrokersQuery,
  useAddBrokersMutation,
  useLogPlacementCallMutation,
  useAskTruckNumberMutation,
  useVerifyBidTruckByHandMutation,
  useSetMinCutMutation,
  useExtendBiddingMutation,
  useSendPlacementOfferMutation,
  useRequestFloorApprovalMutation,
  useGetShipperBidQuery,
  useAskBrokerMutation,
  useRecordBrokerAnswerMutation,
  useLogShipperCallMutation,
  useGetMemoChecklistQuery,
  useGetMemoAfterAcceptanceQuery,
  useRemindBrokerMutation,
  useWithdrawMemoMutation,
  useTruckCancelledMutation,
  useMarkLostMutation,
  useGetPlacementTimelineQuery,
  useGetFinalBidsQuery,
  useGetFloorApprovalsQuery,
  useDecideFloorApprovalMutation,
  useReassignLoadMutation,
  useSendLoadMemoMutation,
  useChangeTruckMutation,
  useRejectShipperPriceMutation,
  useGetLoadCancellationQuery,
  useCancelPlacementLoadMutation,
  useGetStaffAlertsQuery,
  useMarkStaffAlertReadMutation,
  useMarkAllStaffAlertsReadMutation,
} = placementApi;
