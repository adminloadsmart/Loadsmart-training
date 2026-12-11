import { getBackendApiUrl } from '@/lib/api/apiBaseUrl';
import { baseApi } from '@/store/api/baseApi';
import type { ApiDataResponse } from '@/types/auth';
import type {
  AllLoadsQueryArgs,
  AllLoadsResponse,
  AnalyticsQueryArgs,
  AnalyticsResponse,
  BrokerDetail,
  BrokerDriverDetail,
  BrokerDriversQueryArgs,
  BrokerDriversResponse,
  CreateBrokerDriverBody,
  UpdateBrokerDriverBody,
  BrokerDocument,
  BrokerDocumentBody,
  BrokerNote,
  BrokersQueryArgs,
  BrokersResponse,
  UpdateBrokerBody,
  LoadCall,
  LoadDocumentFile,
  LoadPanelResponse,
  SimConsentActions,
  DecidePodBody,
  IssueElrBody,
  EditElrBody,
  ElrRevision,
  RaiseChargeBody,
  ReplyToChargeQueryBody,
  LoadPartnerPayment,
  ReviewDocumentBody,
  AddTrackingDocumentBody,
  PartnerAdvancePreview,
  TrackingAlert,
  UploadPodBody,
  LogCallBody,
  SaveSettingsBody,
  SettingsVersionView,
  TrackingInboxQueryArgs,
  TrackingApprovalsResponse,
  TrackingInboxResponse,
  UnloadingDetailsBody,
  EditLoadDetailsBody,
  PostForShipperArgs,
  PostForShipperResult,
  PostingCommodityRow,
  PostingCustomerRow,
  PostingCustomersQueryArgs,
  PostingPlaceRow,
  PostingPlacesQueryArgs,
  PostingShipperQueryArgs,
  PostingShipperRow,
  TruckOptionsQueryArgs,
  BrokerTruckOptionsQueryArgs,
  ShipperAccountsQueryArgs,
  ShipperAccountsResponse,
  ShipperAccountProfile,
  ShipperTermsBody,
  ShipperLoadingPointRow,
  ShipperConsigneeRow,
  ShipperDocumentRow,
  ShipperInvoiceRow,
  ShipperActivityRow,
  TruckOptionsResponse,
  BidHistoryResponse,
  BrokerCallInput,
  ConfirmMemoBody,
  ExtendBidWindowBody,
  ManualDriverCheckBody,
  ManualTruckCheckBody,
  NameDriverBody,
  DriverLookupResponse,
  NameDriverResponse,
  PartnerBidInput,
  PlacementBidWindow,
  PlacementBoardQueryArgs,
  PlacementBoardResponse,
  PlacementBrokerCallGroup,
  PlacementMatchedBroker,
  PlacementPageResponse,
  PlacementPartner,
  PlacementPartnerBidView,
  SendBidBody,
  BrokerCounterBody,
  SendBidsBody,
  SendBidsResponse,
  ShipperCounterAnswerBody,
  ShipperCounterView,
  SendRequirementBody,
  SendRequirementResponse,
  UpdateDriverDocumentsBody,
} from '@/types/loadsmart-ops';

const unwrap = <T>(response: ApiDataResponse<T>) => response.data;

export const loadsmartOpsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getAnalytics: builder.query<AnalyticsResponse, AnalyticsQueryArgs>({
      query: (params) => ({
        url: getBackendApiUrl('loadsmart-ops/analytics'),
        params,
      }),
      transformResponse: unwrap<AnalyticsResponse>,
      providesTags: [{ type: 'Analytics' as const, id: 'ANALYTICS' }],
    }),

    getAllLoads: builder.query<AllLoadsResponse, AllLoadsQueryArgs | void>({
      query: (params) => ({
        url: getBackendApiUrl('loadsmart-ops/all-loads'),
        params: params ?? undefined,
      }),
      transformResponse: unwrap<AllLoadsResponse>,
      providesTags: [{ type: 'AllLoads' as const, id: 'LIST' }],
    }),

    getShipperAccounts: builder.query<
      ShipperAccountsResponse,
      ShipperAccountsQueryArgs | void
    >({
      query: (params) => ({
        url: getBackendApiUrl('loadsmart-ops/shipper-accounts'),
        params: params ?? undefined,
      }),
      transformResponse: unwrap<ShipperAccountsResponse>,
      providesTags: [{ type: 'ShipperAccounts' as const, id: 'LIST' }],
    }),
    getBrokers: builder.query<BrokersResponse, BrokersQueryArgs | void>({
      query: (params) => ({
        url: getBackendApiUrl('loadsmart-ops/brokers'),
        params: params ?? undefined,
      }),
      transformResponse: unwrap<BrokersResponse>,
      providesTags: [{ type: 'Brokers' as const, id: 'LIST' }],
    }),
    /** One broker's page — profile, what Loadsmart added, KPIs, recent loads, notes. */
    getBroker: builder.query<BrokerDetail, string>({
      query: (brokerId) => ({
        url: getBackendApiUrl(`loadsmart-ops/brokers/${brokerId}`),
      }),
      transformResponse: unwrap<BrokerDetail>,
      providesTags: (result, error, brokerId) => [
        { type: 'Brokers' as const, id: brokerId },
      ],
    }),
    /** Saves the broker page's edits; the response is the refreshed page. */
    updateBroker: builder.mutation<
      BrokerDetail,
      { brokerId: string; body: UpdateBrokerBody }
    >({
      query: ({ brokerId, body }) => ({
        url: getBackendApiUrl(`loadsmart-ops/brokers/${brokerId}`),
        method: 'PATCH',
        body,
      }),
      transformResponse: unwrap<BrokerDetail>,
      // The list shows the contact, phone and lane too.
      invalidatesTags: (result, error, { brokerId }) =>
        error
          ? []
          : [
              { type: 'Brokers' as const, id: brokerId },
              { type: 'Brokers' as const, id: 'LIST' },
            ],
    }),
    addBrokerNote: builder.mutation<
      BrokerNote,
      { brokerId: string; body: string }
    >({
      query: ({ brokerId, body }) => ({
        url: getBackendApiUrl(`loadsmart-ops/brokers/${brokerId}/notes`),
        method: 'POST',
        body: { body },
      }),
      transformResponse: unwrap<BrokerNote>,
      invalidatesTags: (result, error, { brokerId }) =>
        error ? [] : [{ type: 'Brokers' as const, id: brokerId }],
    }),
    /** Add (no documentId) or replace a document's details. */
    saveBrokerDocument: builder.mutation<
      BrokerDocument,
      { brokerId: string; documentId?: string; body: BrokerDocumentBody }
    >({
      query: ({ brokerId, documentId, body }) => ({
        url: getBackendApiUrl(
          `loadsmart-ops/brokers/${brokerId}/documents${documentId ? `/${documentId}` : ''}`
        ),
        method: documentId ? 'PUT' : 'POST',
        body,
      }),
      transformResponse: unwrap<BrokerDocument>,
      invalidatesTags: (result, error, { brokerId }) =>
        error ? [] : [{ type: 'Brokers' as const, id: brokerId }],
    }),
    deleteBrokerDocument: builder.mutation<
      void,
      { brokerId: string; documentId: string }
    >({
      query: ({ brokerId, documentId }) => ({
        url: getBackendApiUrl(
          `loadsmart-ops/brokers/${brokerId}/documents/${documentId}`
        ),
        method: 'DELETE',
      }),
      invalidatesTags: (result, error, { brokerId }) =>
        error ? [] : [{ type: 'Brokers' as const, id: brokerId }],
    }),
    /** Masters → Drivers: the drivers brokers put on Loadsmart loads. */
    getBrokerDrivers: builder.query<
      BrokerDriversResponse,
      BrokerDriversQueryArgs | void
    >({
      query: (params) => ({
        url: getBackendApiUrl('loadsmart-ops/brokers/drivers'),
        params: params ?? undefined,
      }),
      transformResponse: unwrap<BrokerDriversResponse>,
      providesTags: [{ type: 'BrokerDrivers' as const, id: 'LIST' }],
    }),
    getBrokerDriver: builder.query<BrokerDriverDetail, string>({
      query: (driverId) => ({
        url: getBackendApiUrl(`loadsmart-ops/brokers/drivers/${driverId}`),
      }),
      transformResponse: unwrap<BrokerDriverDetail>,
      providesTags: (result, error, driverId) => [
        { type: 'BrokerDrivers' as const, id: driverId },
      ],
    }),
    createBrokerDriver: builder.mutation<
      BrokerDriverDetail,
      CreateBrokerDriverBody
    >({
      query: (body) => ({
        url: getBackendApiUrl('loadsmart-ops/brokers/drivers'),
        method: 'POST',
        body,
      }),
      transformResponse: unwrap<BrokerDriverDetail>,
      invalidatesTags: (result, error) =>
        error ? [] : [{ type: 'BrokerDrivers' as const, id: 'LIST' }],
    }),
    /** Saves a driver's edits (only the fields sent); the response is the refreshed page. */
    updateBrokerDriver: builder.mutation<
      BrokerDriverDetail,
      { driverId: string; body: UpdateBrokerDriverBody }
    >({
      query: ({ driverId, body }) => ({
        url: getBackendApiUrl(`loadsmart-ops/brokers/drivers/${driverId}`),
        method: 'PATCH',
        body,
      }),
      transformResponse: unwrap<BrokerDriverDetail>,
      invalidatesTags: (result, error, { driverId }) =>
        error
          ? []
          : [
              { type: 'BrokerDrivers' as const, id: driverId },
              { type: 'BrokerDrivers' as const, id: 'LIST' },
            ],
    }),
    getShipperAccount: builder.query<ShipperAccountProfile, string>({
      query: (tenantId) => ({
        url: getBackendApiUrl(`loadsmart-ops/shipper-accounts/${tenantId}`),
      }),
      transformResponse: unwrap<ShipperAccountProfile>,
      providesTags: (result, error, tenantId) => [
        { type: 'ShipperAccounts' as const, id: tenantId },
      ],
    }),
    getShipperLoadingPoints: builder.query<ShipperLoadingPointRow[], string>({
      query: (tenantId) => ({
        url: getBackendApiUrl(
          `loadsmart-ops/shipper-accounts/${tenantId}/loading-points`
        ),
      }),
      transformResponse: unwrap<ShipperLoadingPointRow[]>,
      providesTags: (result, error, tenantId) => [
        { type: 'ShipperAccounts' as const, id: tenantId },
      ],
    }),
    getShipperConsignees: builder.query<ShipperConsigneeRow[], string>({
      query: (tenantId) => ({
        url: getBackendApiUrl(
          `loadsmart-ops/shipper-accounts/${tenantId}/consignees`
        ),
      }),
      transformResponse: unwrap<ShipperConsigneeRow[]>,
      providesTags: (result, error, tenantId) => [
        { type: 'ShipperAccounts' as const, id: tenantId },
      ],
    }),
    getShipperDocuments: builder.query<ShipperDocumentRow[], string>({
      query: (tenantId) => ({
        url: getBackendApiUrl(
          `loadsmart-ops/shipper-accounts/${tenantId}/documents`
        ),
      }),
      transformResponse: unwrap<ShipperDocumentRow[]>,
      providesTags: (result, error, tenantId) => [
        { type: 'ShipperAccounts' as const, id: tenantId },
      ],
    }),
    getShipperInvoices: builder.query<ShipperInvoiceRow[], string>({
      query: (tenantId) => ({
        url: getBackendApiUrl(
          `loadsmart-ops/shipper-accounts/${tenantId}/invoices`
        ),
      }),
      transformResponse: unwrap<ShipperInvoiceRow[]>,
      providesTags: (result, error, tenantId) => [
        { type: 'ShipperAccounts' as const, id: tenantId },
      ],
    }),
    getShipperActivity: builder.query<ShipperActivityRow[], string>({
      query: (tenantId) => ({
        url: getBackendApiUrl(
          `loadsmart-ops/shipper-accounts/${tenantId}/activity`
        ),
      }),
      transformResponse: unwrap<ShipperActivityRow[]>,
      providesTags: (result, error, tenantId) => [
        { type: 'ShipperAccounts' as const, id: tenantId },
      ],
    }),
    saveShipperTerms: builder.mutation<
      ShipperAccountProfile,
      { tenantId: string; body: ShipperTermsBody }
    >({
      query: ({ tenantId, body }) => ({
        url: getBackendApiUrl(
          `loadsmart-ops/shipper-accounts/${tenantId}/terms`
        ),
        method: 'PUT',
        body,
      }),
      transformResponse: unwrap<ShipperAccountProfile>,
      invalidatesTags: (result, error, { tenantId }) => [
        { type: 'ShipperAccounts' as const, id: tenantId },
      ],
    }),
    getAllLoad: builder.query<LoadPanelResponse, string>({
      query: (loadId) => ({
        url: getBackendApiUrl(`loadsmart-ops/all-loads/${loadId}`),
      }),
      transformResponse: unwrap<LoadPanelResponse>,
      providesTags: (result, error, loadId) => [
        { type: 'AllLoads' as const, id: loadId },
      ],
    }),

    getTrackingInbox: builder.query<
      TrackingInboxResponse,
      TrackingInboxQueryArgs | void
    >({
      query: (params) => ({
        url: getBackendApiUrl('loadsmart-ops/tracking/inbox'),
        params: params ?? undefined,
      }),
      transformResponse: unwrap<TrackingInboxResponse>,
      providesTags: [{ type: 'TrackingInbox' as const, id: 'LIST' }],
    }),

    claimTrackingLoad: builder.mutation<unknown, string>({
      query: (loadId) => ({
        url: getBackendApiUrl(`loadsmart-ops/loads/${loadId}/tracking/claim`),
        method: 'POST',
      }),
      // Also refresh this load's panel so the detail screen drops the
      // "Claim this load" button straight away.
      invalidatesTags: (result, error, loadId) => [
        { type: 'TrackingInbox' as const, id: 'LIST' },
        { type: 'AllLoads' as const, id: 'LIST' },
        { type: 'AllLoads' as const, id: loadId },
      ],
    }),

    /** The ETA Tracking enters by hand (to the loading or the unloading point); shows on the
     *  shipper portal until the truck's own tracking gives one. */
    setTrackingEta: builder.mutation<
      unknown,
      { loadId: string; etaAt: string; target: 'loading' | 'unloading' }
    >({
      query: ({ loadId, etaAt, target }) => ({
        url: getBackendApiUrl(`loadsmart-ops/loads/${loadId}/tracking/eta`),
        method: 'POST',
        body: { etaAt, target },
      }),
      invalidatesTags: (result, error, { loadId }) => [
        { type: 'AllLoads' as const, id: loadId },
        { type: 'TrackingInbox' as const, id: 'LIST' },
      ],
    }),

    /** The truck's location from a Google place (Places search), plotted for the shipper. */
    setTrackingLocation: builder.mutation<
      unknown,
      { loadId: string; placeId: string }
    >({
      query: ({ loadId, placeId }) => ({
        url: getBackendApiUrl(
          `loadsmart-ops/loads/${loadId}/tracking/location`
        ),
        method: 'POST',
        body: { placeId },
      }),
      invalidatesTags: (result, error, { loadId }) => [
        { type: 'AllLoads' as const, id: loadId },
      ],
    }),

    /** "Mark as unclaimed": the load goes back to New loads (owner or Super Admin). */
    unclaimTrackingLoad: builder.mutation<unknown, string>({
      query: (loadId) => ({
        url: getBackendApiUrl(`loadsmart-ops/loads/${loadId}/tracking/unclaim`),
        method: 'POST',
      }),
      invalidatesTags: (result, error, loadId) => [
        { type: 'TrackingInbox' as const, id: 'LIST' },
        { type: 'AllLoads' as const, id: 'LIST' },
        { type: 'AllLoads' as const, id: loadId },
      ],
    }),

    /** Hands the load to another Tracking member (owner or Super Admin). */
    reassignTrackingLoad: builder.mutation<
      unknown,
      { loadId: string; ownerId: string }
    >({
      query: ({ loadId, ownerId }) => ({
        url: getBackendApiUrl(
          `loadsmart-ops/loads/${loadId}/tracking/reassign`
        ),
        method: 'POST',
        body: { ownerId },
      }),
      invalidatesTags: (result, error, { loadId }) => [
        { type: 'TrackingInbox' as const, id: 'LIST' },
        { type: 'AllLoads' as const, id: 'LIST' },
        { type: 'AllLoads' as const, id: loadId },
      ],
    }),

    /** "Send consent link" — the driver's SIM-tracking SMS, sent again through tracking. */
    resendSimConsent: builder.mutation<SimConsentActions, string>({
      query: (loadId) => ({
        url: getBackendApiUrl(
          `loadsmart-ops/loads/${loadId}/tracking/sim-consent/resend`
        ),
        method: 'POST',
      }),
      transformResponse: unwrap<SimConsentActions>,
      invalidatesTags: (result, error, loadId) => [
        { type: 'AllLoads' as const, id: loadId },
      ],
    }),

    /** "Start the trip" / "Has the truck started?" / "Release truck" once Loaded — a
     *  Loadsmart-carried load only. `in_transit_unloading` is the same trigger
     *  (`left_loading`) the shipper's own "Release the truck" uses. */
    updateTrackingStatus: builder.mutation<
      unknown,
      {
        loadId: string;
        toStatus:
          | 'in_transit_loading'
          | 'reached_loading'
          | 'in_transit_unloading'
          | 'reached_unloading';
      }
    >({
      query: ({ loadId, toStatus }) => ({
        url: getBackendApiUrl(`loadsmart-ops/loads/${loadId}/tracking/status`),
        method: 'PATCH',
        body: { toStatus },
      }),
      invalidatesTags: (result, error, { loadId }) => [
        { type: 'AllLoads' as const, id: loadId },
      ],
    }),

    getSettings: builder.query<SettingsVersionView, void>({
      query: () => ({ url: getBackendApiUrl('loadsmart-ops/settings') }),
      transformResponse: unwrap<SettingsVersionView>,
      providesTags: [{ type: 'Settings' as const, id: 'CURRENT' }],
    }),

    saveSettings: builder.mutation<SettingsVersionView, SaveSettingsBody>({
      query: (body) => ({
        url: getBackendApiUrl('loadsmart-ops/settings'),
        method: 'PUT',
        body,
      }),
      transformResponse: unwrap<SettingsVersionView>,
      invalidatesTags: [{ type: 'Settings' as const, id: 'CURRENT' }],
    }),

    getLoadCalls: builder.query<LoadCall[], string>({
      query: (loadId) => ({
        url: getBackendApiUrl(`loadsmart-ops/loads/${loadId}/calls`),
      }),
      transformResponse: unwrap<LoadCall[]>,
      providesTags: (result, error, loadId) => [
        { type: 'LoadCalls' as const, id: loadId },
      ],
    }),

    logLoadCall: builder.mutation<
      unknown,
      { loadId: string; body: LogCallBody }
    >({
      query: ({ loadId, body }) => ({
        url: getBackendApiUrl(`loadsmart-ops/loads/${loadId}/calls`),
        method: 'POST',
        body,
      }),
      invalidatesTags: (result, error, { loadId }) => [
        { type: 'LoadCalls' as const, id: loadId },
        { type: 'AllLoads' as const, id: loadId },
      ],
    }),

    getLoadPartnerPayments: builder.query<LoadPartnerPayment[], string>({
      query: (loadId) => ({
        url: getBackendApiUrl(`loadsmart-ops/loads/${loadId}/partner-payments`),
      }),
      transformResponse: unwrap<LoadPartnerPayment[]>,
      providesTags: (result, error, loadId) => [
        { type: 'LoadPayments' as const, id: loadId },
      ],
    }),

    raiseCarrierAdvance: builder.mutation<
      unknown,
      { loadId: string; chargeIds?: string[]; amount?: number; note?: string }
    >({
      query: ({ loadId, ...body }) => ({
        url: getBackendApiUrl(
          `loadsmart-ops/loads/${loadId}/partner-advance/raise`
        ),
        method: 'POST',
        body,
      }),
      invalidatesTags: (result, error, { loadId }) => [
        { type: 'LoadPayments' as const, id: loadId },
        { type: 'AllLoads' as const, id: loadId },
        { type: 'TrackingInbox' as const, id: 'LIST' },
      ],
    }),

    /** Tracking's Add document: one file of one type with its fields. */
    addTrackingDocument: builder.mutation<
      unknown,
      { loadId: string; body: AddTrackingDocumentBody }
    >({
      query: ({ loadId, body }) => ({
        url: getBackendApiUrl(`loadsmart-ops/loads/${loadId}/documents`),
        method: 'POST',
        body,
      }),
      invalidatesTags: (result, error, { loadId }) => [
        { type: 'AllLoads' as const, id: loadId },
      ],
    }),

    /** The load's current documents, each with a freshly signed download link. */
    getLoadDocuments: builder.query<LoadDocumentFile[], string>({
      query: (loadId) => ({
        url: getBackendApiUrl(`loadsmart-ops/loads/${loadId}/documents`),
      }),
      transformResponse: unwrap<LoadDocumentFile[]>,
      providesTags: (result, error, loadId) => [
        { type: 'AllLoads' as const, id: loadId },
      ],
    }),

    /** Every version of every document, older ones too — for the e-LR's version history. */
    getLoadDocumentHistory: builder.query<LoadDocumentFile[], string>({
      query: (loadId) => ({
        url: getBackendApiUrl(`loadsmart-ops/loads/${loadId}/documents`),
        params: { history: 'true' },
      }),
      transformResponse: unwrap<LoadDocumentFile[]>,
      providesTags: (result, error, loadId) => [
        { type: 'AllLoads' as const, id: loadId },
      ],
    }),

    getElrRevisions: builder.query<ElrRevision[], string>({
      query: (loadId) => ({
        url: getBackendApiUrl(`loadsmart-ops/loads/${loadId}/elr/revisions`),
      }),
      transformResponse: unwrap<ElrRevision[]>,
      providesTags: (result, error, loadId) => [
        { type: 'AllLoads' as const, id: loadId },
      ],
    }),

    editLoadElr: builder.mutation<
      unknown,
      { loadId: string; body: EditElrBody }
    >({
      query: ({ loadId, body }) => ({
        url: getBackendApiUrl(`loadsmart-ops/loads/${loadId}/elr`),
        method: 'PATCH',
        body,
      }),
      invalidatesTags: (result, error, { loadId }) => [
        { type: 'AllLoads' as const, id: loadId },
      ],
    }),

    reviewLoadDocument: builder.mutation<
      unknown,
      { loadId: string; documentId: string; body: ReviewDocumentBody }
    >({
      query: ({ loadId, documentId, body }) => ({
        url: getBackendApiUrl(
          `loadsmart-ops/loads/${loadId}/documents/${documentId}/review`
        ),
        method: 'POST',
        body,
      }),
      invalidatesTags: (result, error, { loadId }) => [
        { type: 'AllLoads' as const, id: loadId },
      ],
    }),

    uploadLoadPod: builder.mutation<
      unknown,
      { loadId: string; body: UploadPodBody }
    >({
      query: ({ loadId, body }) => ({
        url: getBackendApiUrl(`loadsmart-ops/loads/${loadId}/pod`),
        method: 'PATCH',
        body,
      }),
      invalidatesTags: (result, error, { loadId }) => [
        { type: 'AllLoads' as const, id: loadId },
        { type: 'TrackingInbox' as const, id: 'LIST' },
      ],
    }),

    /** Open alerts: the member's loads, or every load for Super Admin. */
    getTrackingAlerts: builder.query<TrackingAlert[], void>({
      query: () => ({
        url: getBackendApiUrl('loadsmart-ops/tracking/alerts?limit=500'),
      }),
      transformResponse: unwrap<TrackingAlert[]>,
      providesTags: [{ type: 'TrackingAlerts' as const, id: 'LIST' }],
    }),

    /** One load's open alerts, for the strips on the load page. */
    getLoadTrackingAlerts: builder.query<TrackingAlert[], string>({
      query: (loadId) => ({
        url: getBackendApiUrl(`loadsmart-ops/loads/${loadId}/tracking/alerts`),
      }),
      transformResponse: unwrap<TrackingAlert[]>,
      providesTags: [{ type: 'TrackingAlerts' as const, id: 'LIST' }],
    }),

    /** One load's closed alerts, for the Activity tab (the system's closes). */
    getLoadClosedTrackingAlerts: builder.query<TrackingAlert[], string>({
      query: (loadId) => ({
        url: getBackendApiUrl(
          `loadsmart-ops/loads/${loadId}/tracking/alerts?status=closed`
        ),
      }),
      transformResponse: unwrap<TrackingAlert[]>,
      providesTags: [{ type: 'TrackingAlerts' as const, id: 'LIST' }],
    }),

    /** Closes an alert with a remark (what the call found). */
    closeTrackingAlert: builder.mutation<
      unknown,
      { alertId: string; remark: string }
    >({
      query: ({ alertId, remark }) => ({
        url: getBackendApiUrl(`loadsmart-ops/tracking/alerts/${alertId}/close`),
        method: 'POST',
        body: { remark },
      }),
      invalidatesTags: [
        { type: 'TrackingAlerts' as const, id: 'LIST' },
        { type: 'TrackingInbox' as const, id: 'LIST' },
        // The close is written to the load's activity.
        { type: 'AllLoads' as const },
      ],
    }),

    getPartnerAdvancePreview: builder.query<PartnerAdvancePreview, string>({
      query: (loadId) => ({
        url: getBackendApiUrl(
          `loadsmart-ops/loads/${loadId}/partner-advance/preview`
        ),
      }),
      transformResponse: unwrap<PartnerAdvancePreview>,
      providesTags: (result, error, loadId) => [
        { type: 'AllLoads' as const, id: loadId },
      ],
    }),

    raiseLoadCharge: builder.mutation<
      unknown,
      { loadId: string; body: RaiseChargeBody }
    >({
      query: ({ loadId, body }) => ({
        url: getBackendApiUrl(`loadsmart-ops/loads/${loadId}/ls-charges`),
        method: 'POST',
        body,
      }),
      invalidatesTags: (result, error, { loadId }) => [
        { type: 'AllLoads' as const, id: loadId },
      ],
    }),

    replyToChargeQuery: builder.mutation<
      unknown,
      { loadId: string; chargeId: string; body: ReplyToChargeQueryBody }
    >({
      query: ({ loadId, chargeId, body }) => ({
        url: getBackendApiUrl(
          `loadsmart-ops/loads/${loadId}/ls-charges/${chargeId}/reply`
        ),
        method: 'POST',
        body,
      }),
      invalidatesTags: (result, error, { loadId }) => [
        { type: 'AllLoads' as const, id: loadId },
        { type: 'TrackingInbox' as const, id: 'LIST' },
        // Receivables shows the charge and what still blocks the invoice.
        { type: 'Receivables' as const, id: loadId },
        { type: 'Receivables' as const, id: 'BOARD' },
      ],
    }),

    // Super Admin's inbox for Tracking: carrier advances and charges to decide.
    getTrackingApprovals: builder.query<TrackingApprovalsResponse, void>({
      query: () =>
        getBackendApiUrl('loadsmart-ops/approvals?type=advance&type=charge'),
      transformResponse: unwrap<TrackingApprovalsResponse>,
      providesTags: [{ type: 'TrackingInbox' as const, id: 'LIST' }],
    }),
    decidePartnerAdvance: builder.mutation<
      unknown,
      {
        loadId: string;
        paymentId: string;
        decision: 'approved' | 'rejected';
        reason?: string;
      }
    >({
      query: ({ paymentId, decision, reason }) => ({
        url: getBackendApiUrl(
          `loadsmart-ops/partner-payments/${paymentId}/decision`
        ),
        method: 'POST',
        body: { decision, ...(reason ? { reason } : {}) },
      }),
      invalidatesTags: (result, error, { loadId }) => [
        { type: 'AllLoads' as const, id: loadId },
        { type: 'LoadPayments' as const, id: loadId },
        { type: 'TrackingInbox' as const, id: 'LIST' },
      ],
    }),
    // A charge paid now, recorded by the load's owner once the carrier is paid.
    recordChargePayment: builder.mutation<
      unknown,
      {
        loadId: string;
        chargeId: string;
        amount: number;
        mode: 'neft' | 'upi' | 'rtgs';
        utrReference: string;
        proofFileKey: string;
      }
    >({
      query: ({ loadId, chargeId, ...body }) => ({
        url: getBackendApiUrl(
          `loadsmart-ops/loads/${loadId}/ls-charges/${chargeId}/payment`
        ),
        method: 'POST',
        body,
      }),
      invalidatesTags: (result, error, { loadId }) => [
        { type: 'AllLoads' as const, id: loadId },
        { type: 'TrackingInbox' as const, id: 'LIST' },
      ],
    }),

    // The second approval, after the shipper approves (status pending_admin).
    decideChargeAsAdmin: builder.mutation<
      unknown,
      {
        loadId: string;
        chargeId: string;
        decision: 'approved' | 'rejected';
        reason?: string;
      }
    >({
      query: ({ loadId, chargeId, decision, reason }) => ({
        url: getBackendApiUrl(
          `loadsmart-ops/loads/${loadId}/ls-charges/${chargeId}/admin-decision`
        ),
        method: 'POST',
        body: { decision, ...(reason ? { reason } : {}) },
      }),
      invalidatesTags: (result, error, { loadId }) => [
        { type: 'AllLoads' as const, id: loadId },
        { type: 'TrackingInbox' as const, id: 'LIST' },
        // Receivables shows the charge and what still blocks the invoice.
        { type: 'Receivables' as const, id: loadId },
        { type: 'Receivables' as const, id: 'BOARD' },
      ],
    }),

    // --- Post a load on behalf of a shipper -------------------------------
    getPostingShippers: builder.query<
      PostingShipperRow[],
      PostingShipperQueryArgs
    >({
      query: (params) => ({
        url: getBackendApiUrl('loadsmart-ops/shippers'),
        params,
      }),
      transformResponse: unwrap<PostingShipperRow[]>,
      providesTags: [{ type: 'PostingShippers' as const, id: 'LIST' }],
    }),

    getPostingCustomers: builder.query<
      PostingCustomerRow[],
      PostingCustomersQueryArgs
    >({
      query: ({ tenantId, search }) => ({
        url: getBackendApiUrl(
          `loadsmart-ops/shippers/${tenantId}/posting/${search ? 'customers' : 'recent-customers'}`
        ),
        params: search ? { search } : undefined,
      }),
      transformResponse: unwrap<PostingCustomerRow[]>,
      keepUnusedDataFor: 60,
    }),

    getPostingLoadingPoints: builder.query<PostingPlaceRow[], string>({
      query: (tenantId) => ({
        url: getBackendApiUrl(
          `loadsmart-ops/shippers/${tenantId}/posting/loading-points`
        ),
      }),
      transformResponse: unwrap<PostingPlaceRow[]>,
      keepUnusedDataFor: 60,
    }),

    getPostingUnloadingPoints: builder.query<
      PostingPlaceRow[],
      Required<PostingPlacesQueryArgs>
    >({
      query: ({ tenantId, customerId }) => ({
        url: getBackendApiUrl(
          `loadsmart-ops/shippers/${tenantId}/posting/customers/${customerId}/unloading-points`
        ),
      }),
      transformResponse: unwrap<PostingPlaceRow[]>,
      keepUnusedDataFor: 60,
    }),

    getPostingCommodities: builder.query<PostingCommodityRow[], string>({
      query: (tenantId) => ({
        url: getBackendApiUrl(
          `loadsmart-ops/shippers/${tenantId}/posting/commodities`
        ),
      }),
      transformResponse: unwrap<PostingCommodityRow[]>,
      keepUnusedDataFor: 60,
    }),

    getPostingTruckOptions: builder.query<
      TruckOptionsResponse,
      TruckOptionsQueryArgs
    >({
      query: ({ tenantId, ...params }) => ({
        url: getBackendApiUrl(
          `loadsmart-ops/shippers/${tenantId}/posting/truck-options`
        ),
        params,
      }),
      transformResponse: unwrap<TruckOptionsResponse>,
      keepUnusedDataFor: 600,
    }),

    /** Edit added details' truck type steps — the transporters' list, no shipper. */
    getBrokerTruckOptions: builder.query<
      TruckOptionsResponse,
      BrokerTruckOptionsQueryArgs
    >({
      query: (params) => ({
        url: getBackendApiUrl('loadsmart-ops/brokers/truck-options'),
        params,
      }),
      transformResponse: unwrap<TruckOptionsResponse>,
      keepUnusedDataFor: 600,
    }),

    postLoadForShipper: builder.mutation<
      PostForShipperResult,
      PostForShipperArgs
    >({
      query: ({ tenantId, body, idempotencyKey }) => ({
        url: getBackendApiUrl(`loadsmart-ops/shippers/${tenantId}/loads`),
        method: 'POST',
        body,
        headers: { 'Idempotency-Key': idempotencyKey },
      }),
      transformResponse: unwrap<PostForShipperResult>,
      invalidatesTags: [
        { type: 'AllLoads' as const, id: 'LIST' },
        { type: 'PostingShippers' as const, id: 'LIST' },
      ],
    }),

    issueLoadElr: builder.mutation<
      unknown,
      { loadId: string; body: IssueElrBody }
    >({
      query: ({ loadId, body }) => ({
        url: getBackendApiUrl(`loadsmart-ops/loads/${loadId}/elr`),
        method: 'POST',
        body,
      }),
      invalidatesTags: (result, error, { loadId }) => [
        { type: 'AllLoads' as const, id: loadId },
      ],
    }),

    editLoadDetails: builder.mutation<
      unknown,
      { loadId: string; body: EditLoadDetailsBody }
    >({
      query: ({ loadId, body }) => ({
        url: getBackendApiUrl(`loadsmart-ops/loads/${loadId}/details`),
        method: 'PATCH',
        body,
      }),
      invalidatesTags: (result, error, { loadId }) => [
        { type: 'AllLoads' as const, id: loadId },
        { type: 'TrackingInbox' as const, id: 'LIST' },
      ],
    }),

    setLoadUnloadingDetails: builder.mutation<
      unknown,
      { loadId: string; body: UnloadingDetailsBody }
    >({
      query: ({ loadId, body }) => ({
        url: getBackendApiUrl(
          `loadsmart-ops/loads/${loadId}/unloading-details`
        ),
        method: 'PUT',
        body,
      }),
      invalidatesTags: (result, error, { loadId }) => [
        { type: 'AllLoads' as const, id: loadId },
      ],
    }),

    decideLoadPod: builder.mutation<
      unknown,
      { loadId: string; body: DecidePodBody }
    >({
      query: ({ loadId, body }) => ({
        url: getBackendApiUrl(`loadsmart-ops/loads/${loadId}/pod/decision`),
        method: 'POST',
        body,
      }),
      invalidatesTags: (result, error, { loadId }) => [
        { type: 'AllLoads' as const, id: loadId },
        { type: 'TrackingInbox' as const, id: 'LIST' },
      ],
    }),

    // --- Placement work queue and load page ---

    getPlacementBoard: builder.query<
      PlacementBoardResponse,
      PlacementBoardQueryArgs | void
    >({
      query: (params) => ({
        url: getBackendApiUrl('loadsmart-ops/placement/loads'),
        params: params ?? undefined,
      }),
      transformResponse: unwrap<PlacementBoardResponse>,
      providesTags: [{ type: 'PlacementBoard' as const, id: 'LIST' }],
    }),

    getPlacementLoad: builder.query<PlacementPageResponse, string>({
      query: (sourcingId) => ({
        url: getBackendApiUrl(`loadsmart-ops/placement/loads/${sourcingId}`),
      }),
      transformResponse: unwrap<PlacementPageResponse>,
      providesTags: (result, error, sourcingId) => [
        { type: 'PlacementLoad' as const, id: sourcingId },
      ],
    }),

    claimPlacementLoad: builder.mutation<unknown, string>({
      query: (sourcingId) => ({
        url: getBackendApiUrl(`loadsmart-ops/sourcings/${sourcingId}/claim`),
        method: 'POST',
      }),
      invalidatesTags: (result, error, sourcingId) => [
        { type: 'PlacementBoard' as const, id: 'LIST' },
        { type: 'PlacementLoad' as const, id: sourcingId },
        { type: 'PlacementHeader' as const, id: sourcingId },
        { type: 'PlacementQueue' as const, id: 'LIST' },
      ],
    }),

    getMatchedBrokers: builder.query<
      { brokers: PlacementMatchedBroker[] },
      string
    >({
      query: (sourcingId) => ({
        url: getBackendApiUrl(`loadsmart-ops/sourcings/${sourcingId}/brokers`),
      }),
      transformResponse: unwrap<{ brokers: PlacementMatchedBroker[] }>,
      providesTags: (result, error, sourcingId) => [
        { type: 'PlacementBrokers' as const, id: sourcingId },
      ],
    }),

    getPartners: builder.query<PlacementPartner[], void>({
      query: () => ({ url: getBackendApiUrl('loadsmart-ops/partners') }),
      transformResponse: unwrap<PlacementPartner[]>,
      providesTags: [{ type: 'Partners' as const, id: 'LIST' }],
    }),

    /** Adds several brokers from the broker master to the load's matched list in one go. */
    addSourcingBrokers: builder.mutation<
      {
        added: { brokerId: string; name: string }[];
        failed: { brokerId: string; reason: string }[];
      },
      { sourcingId: string; brokerIds: string[] }
    >({
      query: ({ sourcingId, brokerIds }) => ({
        url: getBackendApiUrl(
          `loadsmart-ops/sourcings/${sourcingId}/brokers/bulk`
        ),
        method: 'POST',
        body: { brokerIds },
      }),
      transformResponse: unwrap<{
        added: { brokerId: string; name: string }[];
        failed: { brokerId: string; reason: string }[];
      }>,
      invalidatesTags: (result, error, { sourcingId }) => [
        { type: 'PlacementBrokers' as const, id: sourcingId },
        { type: 'PlacementBoard' as const, id: 'LIST' },
      ],
    }),
    /** Adds a broker from the broker master (`GET /brokers`) to the load's matched list. */
    addSourcingBroker: builder.mutation<
      unknown,
      { sourcingId: string; brokerId: string }
    >({
      query: ({ sourcingId, brokerId }) => ({
        url: getBackendApiUrl(`loadsmart-ops/sourcings/${sourcingId}/brokers`),
        method: 'POST',
        body: { brokerId },
      }),
      invalidatesTags: (result, error, { sourcingId }) => [
        { type: 'PlacementBrokers' as const, id: sourcingId },
        { type: 'PlacementBoard' as const, id: 'LIST' },
      ],
    }),

    removeSourcingBroker: builder.mutation<
      unknown,
      { sourcingId: string; partnerId: string }
    >({
      query: ({ sourcingId, partnerId }) => ({
        url: getBackendApiUrl(
          `loadsmart-ops/sourcings/${sourcingId}/brokers/${partnerId}`
        ),
        method: 'DELETE',
      }),
      invalidatesTags: (result, error, { sourcingId }) => [
        { type: 'PlacementBrokers' as const, id: sourcingId },
        { type: 'PlacementBoard' as const, id: 'LIST' },
      ],
    }),

    getBidHistory: builder.query<
      BidHistoryResponse,
      { sourcingId: string; partnerId: string }
    >({
      query: ({ sourcingId, partnerId }) => ({
        url: getBackendApiUrl(
          `loadsmart-ops/sourcings/${sourcingId}/brokers/${partnerId}/bid-history`
        ),
      }),
      transformResponse: unwrap<BidHistoryResponse>,
      providesTags: (result, error, { sourcingId, partnerId }) => [
        {
          type: 'PlacementBidHistory' as const,
          id: `${sourcingId}:${partnerId}`,
        },
      ],
    }),

    logBrokerCall: builder.mutation<
      unknown,
      { sourcingId: string; body: BrokerCallInput }
    >({
      query: ({ sourcingId, body }) => ({
        url: getBackendApiUrl(
          `loadsmart-ops/sourcings/${sourcingId}/broker-calls`
        ),
        method: 'POST',
        body,
      }),
      invalidatesTags: (result, error, { sourcingId }) => [
        { type: 'PlacementCalls' as const, id: sourcingId },
        { type: 'PlacementLoad' as const, id: sourcingId },
      ],
    }),

    getBrokerCalls: builder.query<PlacementBrokerCallGroup[], string>({
      query: (sourcingId) => ({
        url: getBackendApiUrl(
          `loadsmart-ops/sourcings/${sourcingId}/broker-calls`
        ),
      }),
      transformResponse: unwrap<PlacementBrokerCallGroup[]>,
      providesTags: (result, error, sourcingId) => [
        { type: 'PlacementCalls' as const, id: sourcingId },
      ],
    }),

    /** PLC-01: asks the broker behind a bid with no truck number for it on WhatsApp. */
    askBrokerForTruck: builder.mutation<
      { askedAt: string },
      { sourcingId: string; bidId: string }
    >({
      query: ({ sourcingId, bidId }) => ({
        url: getBackendApiUrl(
          `loadsmart-ops/sourcings/${sourcingId}/bids/${bidId}/ask-truck`
        ),
        method: 'POST',
      }),
      transformResponse: unwrap<{ askedAt: string }>,
    }),

    extendBidWindow: builder.mutation<
      PlacementBidWindow,
      { sourcingId: string; body: ExtendBidWindowBody }
    >({
      query: ({ sourcingId, body }) => ({
        url: getBackendApiUrl(
          `loadsmart-ops/sourcings/${sourcingId}/bid-window`
        ),
        method: 'POST',
        body,
      }),
      transformResponse: unwrap<PlacementBidWindow>,
      invalidatesTags: (result, error, { sourcingId }) => [
        { type: 'PlacementLoad' as const, id: sourcingId },
        { type: 'PlacementHeader' as const, id: sourcingId },
      ],
    }),

    sendPlacementRequirement: builder.mutation<
      SendRequirementResponse,
      { sourcingId: string; body?: SendRequirementBody }
    >({
      query: ({ sourcingId, body }) => ({
        url: getBackendApiUrl(
          `loadsmart-ops/sourcings/${sourcingId}/requirement`
        ),
        method: 'POST',
        body: body ?? {},
      }),
      transformResponse: unwrap<SendRequirementResponse>,
      invalidatesTags: (result, error, { sourcingId }) => [
        { type: 'PlacementLoad' as const, id: sourcingId },
        { type: 'PlacementBrokers' as const, id: sourcingId },
      ],
    }),

    recordPartnerBid: builder.mutation<
      PlacementPartnerBidView,
      { sourcingId: string; body: PartnerBidInput }
    >({
      query: ({ sourcingId, body }) => ({
        url: getBackendApiUrl(
          `loadsmart-ops/sourcings/${sourcingId}/partner-bids`
        ),
        method: 'POST',
        body,
      }),
      transformResponse: unwrap<PlacementPartnerBidView>,
      invalidatesTags: (result, error, { sourcingId, body }) => [
        { type: 'PlacementBoard' as const, id: 'LIST' },
        { type: 'PlacementLoad' as const, id: sourcingId },
        {
          type: 'PlacementBidHistory' as const,
          id: `${sourcingId}:${body.partnerId}`,
        },
      ],
    }),

    sendPlacementBid: builder.mutation<
      unknown,
      { sourcingId: string; body: SendBidBody }
    >({
      query: ({ sourcingId, body }) => ({
        url: getBackendApiUrl(`loadsmart-ops/sourcings/${sourcingId}/send-bid`),
        method: 'POST',
        body,
      }),
      invalidatesTags: (result, error, { sourcingId }) => [
        { type: 'PlacementBoard' as const, id: 'LIST' },
        { type: 'PlacementLoad' as const, id: sourcingId },
        { type: 'PlacementHeader' as const, id: sourcingId },
        { type: 'PlacementQueue' as const, id: 'LIST' },
      ],
    }),

    sendPlacementBids: builder.mutation<
      SendBidsResponse,
      { sourcingId: string; body: SendBidsBody }
    >({
      query: ({ sourcingId, body }) => ({
        url: getBackendApiUrl(
          `loadsmart-ops/sourcings/${sourcingId}/send-bids`
        ),
        method: 'POST',
        body,
      }),
      transformResponse: unwrap<SendBidsResponse>,
      invalidatesTags: (result, error, { sourcingId }) => [
        { type: 'PlacementBoard' as const, id: 'LIST' },
        { type: 'PlacementLoad' as const, id: sourcingId },
        { type: 'PlacementHeader' as const, id: sourcingId },
        { type: 'PlacementQueue' as const, id: 'LIST' },
      ],
    }),

    counterPlacementBroker: builder.mutation<
      ShipperCounterView,
      { sourcingId: string; body: BrokerCounterBody }
    >({
      query: ({ sourcingId, body }) => ({
        url: getBackendApiUrl(
          `loadsmart-ops/sourcings/${sourcingId}/broker-counter`
        ),
        method: 'POST',
        body,
      }),
      transformResponse: unwrap<ShipperCounterView>,
      invalidatesTags: (result, error, { sourcingId }) => [
        { type: 'PlacementLoad' as const, id: sourcingId },
        { type: 'PlacementHeader' as const, id: sourcingId },
      ],
    }),

    answerShipperCounter: builder.mutation<
      unknown,
      {
        loadId: string;
        bidId: string;
        sourcingId: string;
        /** The broker behind Loadsmart's bid — their history gains the agreed rate. */
        partnerId?: string;
        body: ShipperCounterAnswerBody;
      }
    >({
      query: ({ loadId, bidId, body }) => ({
        url: getBackendApiUrl(
          `loadsmart-ops/loads/${loadId}/bids/${bidId}/counter-response`
        ),
        method: 'POST',
        body,
      }),
      invalidatesTags: (result, error, { sourcingId, partnerId }) => [
        { type: 'PlacementBoard' as const, id: 'LIST' },
        { type: 'PlacementLoad' as const, id: sourcingId },
        ...(partnerId
          ? [
              {
                type: 'PlacementBidHistory' as const,
                id: `${sourcingId}:${partnerId}`,
              },
            ]
          : []),
      ],
    }),

    /** Verify truck & driver: the driver on file for a licence / mobile, to fill the form. */
    lookupLoadDriver: builder.query<
      DriverLookupResponse,
      { loadId: string; licenceNumber?: string; mobile?: string }
    >({
      query: ({ loadId, ...params }) => ({
        url: getBackendApiUrl(`loadsmart-ops/loads/${loadId}/driver/lookup`),
        params,
      }),
      transformResponse: unwrap<DriverLookupResponse>,
    }),

    nameLoadDriver: builder.mutation<
      NameDriverResponse,
      { loadId: string; sourcingId: string; body: NameDriverBody }
    >({
      query: ({ loadId, body }) => ({
        url: getBackendApiUrl(`loadsmart-ops/loads/${loadId}/driver`),
        method: 'POST',
        body,
      }),
      transformResponse: unwrap<NameDriverResponse>,
      invalidatesTags: (result, error, { sourcingId }) => [
        { type: 'PlacementBoard' as const, id: 'LIST' },
        { type: 'PlacementLoad' as const, id: sourcingId },
        { type: 'PlacementHeader' as const, id: sourcingId },
        { type: 'PlacementQueue' as const, id: 'LIST' },
        { type: 'PlacementChecklist' as const, id: sourcingId },
      ],
    }),

    updateDriverDocuments: builder.mutation<
      unknown,
      { loadId: string; sourcingId: string; body: UpdateDriverDocumentsBody }
    >({
      query: ({ loadId, body }) => ({
        url: getBackendApiUrl(`loadsmart-ops/loads/${loadId}/driver/documents`),
        method: 'POST',
        body,
      }),
      invalidatesTags: (result, error, { sourcingId }) => [
        { type: 'PlacementLoad' as const, id: sourcingId },
        { type: 'PlacementHeader' as const, id: sourcingId },
      ],
    }),

    rerunPlacementChecks: builder.mutation<
      NameDriverResponse,
      { loadId: string; sourcingId: string }
    >({
      query: ({ loadId }) => ({
        url: getBackendApiUrl(
          `loadsmart-ops/loads/${loadId}/verifications/rerun`
        ),
        method: 'POST',
      }),
      transformResponse: unwrap<NameDriverResponse>,
      invalidatesTags: (result, error, { sourcingId }) => [
        { type: 'PlacementLoad' as const, id: sourcingId },
        { type: 'PlacementHeader' as const, id: sourcingId },
        { type: 'PlacementChecklist' as const, id: sourcingId },
      ],
    }),

    verifyTruckManually: builder.mutation<
      NameDriverResponse,
      { loadId: string; sourcingId: string; body: ManualTruckCheckBody }
    >({
      query: ({ loadId, body }) => ({
        url: getBackendApiUrl(
          `loadsmart-ops/loads/${loadId}/verifications/truck/manual`
        ),
        method: 'POST',
        body,
      }),
      transformResponse: unwrap<NameDriverResponse>,
      invalidatesTags: (result, error, { sourcingId }) => [
        { type: 'PlacementBoard' as const, id: 'LIST' },
        { type: 'PlacementLoad' as const, id: sourcingId },
        { type: 'PlacementHeader' as const, id: sourcingId },
        { type: 'PlacementQueue' as const, id: 'LIST' },
        { type: 'PlacementChecklist' as const, id: sourcingId },
      ],
    }),

    verifyDriverManually: builder.mutation<
      NameDriverResponse,
      { loadId: string; sourcingId: string; body: ManualDriverCheckBody }
    >({
      query: ({ loadId, body }) => ({
        url: getBackendApiUrl(
          `loadsmart-ops/loads/${loadId}/verifications/driver/manual`
        ),
        method: 'POST',
        body,
      }),
      transformResponse: unwrap<NameDriverResponse>,
      invalidatesTags: (result, error, { sourcingId }) => [
        { type: 'PlacementBoard' as const, id: 'LIST' },
        { type: 'PlacementLoad' as const, id: sourcingId },
        { type: 'PlacementHeader' as const, id: sourcingId },
        { type: 'PlacementQueue' as const, id: 'LIST' },
        { type: 'PlacementChecklist' as const, id: sourcingId },
      ],
    }),

    confirmLoadMemo: builder.mutation<
      unknown,
      { loadId: string; sourcingId: string; body?: ConfirmMemoBody }
    >({
      query: ({ loadId, body }) => ({
        url: getBackendApiUrl(`loadsmart-ops/loads/${loadId}/memo/confirm`),
        method: 'POST',
        body: body ?? {},
      }),
      invalidatesTags: (result, error, { sourcingId }) => [
        { type: 'PlacementBoard' as const, id: 'LIST' },
        { type: 'PlacementLoad' as const, id: sourcingId },
        { type: 'PlacementHeader' as const, id: sourcingId },
        { type: 'PlacementQueue' as const, id: 'LIST' },
      ],
    }),
  }),
});

export const {
  useLazyLookupLoadDriverQuery,
  useGetAnalyticsQuery,
  useGetAllLoadsQuery,
  useGetAllLoadQuery,
  useGetBrokersQuery,
  useGetBrokerDriversQuery,
  useLazyGetBrokerDriversQuery,
  useGetBrokerDriverQuery,
  useCreateBrokerDriverMutation,
  useUpdateBrokerDriverMutation,
  useGetBrokerQuery,
  useUpdateBrokerMutation,
  useAddBrokerNoteMutation,
  useSaveBrokerDocumentMutation,
  useDeleteBrokerDocumentMutation,
  useAddSourcingBrokersMutation,
  useLazyGetBrokersQuery,
  useGetShipperAccountsQuery,
  useLazyGetShipperAccountsQuery,
  useGetShipperAccountQuery,
  useSaveShipperTermsMutation,
  useGetShipperLoadingPointsQuery,
  useGetShipperConsigneesQuery,
  useGetShipperDocumentsQuery,
  useGetShipperInvoicesQuery,
  useGetShipperActivityQuery,
  useGetTrackingInboxQuery,
  useClaimTrackingLoadMutation,
  useUnclaimTrackingLoadMutation,
  useGetPartnerAdvancePreviewQuery,
  useGetTrackingAlertsQuery,
  useGetLoadTrackingAlertsQuery,
  useGetLoadClosedTrackingAlertsQuery,
  useCloseTrackingAlertMutation,
  useSetTrackingEtaMutation,
  useSetTrackingLocationMutation,
  useReassignTrackingLoadMutation,
  useResendSimConsentMutation,
  useUpdateTrackingStatusMutation,
  useGetSettingsQuery,
  useSaveSettingsMutation,
  useGetLoadCallsQuery,
  useLogLoadCallMutation,
  useGetLoadPartnerPaymentsQuery,
  useRaiseCarrierAdvanceMutation,
  useAddTrackingDocumentMutation,
  useReviewLoadDocumentMutation,
  useGetLoadDocumentsQuery,
  useLazyGetLoadDocumentsQuery,
  useGetLoadDocumentHistoryQuery,
  useGetElrRevisionsQuery,
  useEditLoadElrMutation,
  useUploadLoadPodMutation,
  useDecideLoadPodMutation,
  useSetLoadUnloadingDetailsMutation,
  useEditLoadDetailsMutation,
  useRaiseLoadChargeMutation,
  useReplyToChargeQueryMutation,
  useDecideChargeAsAdminMutation,
  useRecordChargePaymentMutation,
  useDecidePartnerAdvanceMutation,
  useGetTrackingApprovalsQuery,
  useIssueLoadElrMutation,
  useGetPostingShippersQuery,
  useGetPostingCustomersQuery,
  useGetPostingLoadingPointsQuery,
  useGetPostingUnloadingPointsQuery,
  useGetPostingCommoditiesQuery,
  useGetPostingTruckOptionsQuery,
  useGetBrokerTruckOptionsQuery,
  usePostLoadForShipperMutation,
  useGetPlacementBoardQuery,
  useGetPlacementLoadQuery,
  useClaimPlacementLoadMutation,
  useGetMatchedBrokersQuery,
  useGetPartnersQuery,
  useAddSourcingBrokerMutation,
  useRemoveSourcingBrokerMutation,
  useGetBidHistoryQuery,
  useLogBrokerCallMutation,
  useGetBrokerCallsQuery,
  useExtendBidWindowMutation,
  useAskBrokerForTruckMutation,
  useSendPlacementRequirementMutation,
  useRecordPartnerBidMutation,
  useSendPlacementBidMutation,
  useCounterPlacementBrokerMutation,
  useSendPlacementBidsMutation,
  useAnswerShipperCounterMutation,
  useNameLoadDriverMutation,
  useUpdateDriverDocumentsMutation,
  useRerunPlacementChecksMutation,
  useVerifyTruckManuallyMutation,
  useVerifyDriverManuallyMutation,
  useConfirmLoadMemoMutation,
} = loadsmartOpsApi;
