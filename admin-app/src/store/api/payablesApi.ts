import { getBackendApiUrl } from '@/lib/api/apiBaseUrl';
import { baseApi } from '@/store/api/baseApi';
import type {
  ApApiApproval,
  ApApiLoad,
  ApApiQueue,
  ApApiStatus,
  ApCallBody,
  ApPaymentBody,
} from '@/types/ap-api';
import type { ApiDataResponse } from '@/types/auth';
import type { RecordPaymentBody } from '@/types/payables-api';

// Payables on the ops console API (/v1/loadsmart-ops): the queue, one load's
// page, the original POD, deductions, balance requests and their payments.

const ops = (path: string) => getBackendApiUrl(`loadsmart-ops/${path}`);
const unwrap = <T>(response: ApiDataResponse<T>) => response.data;

// Every change to a load refreshes its page, the queue and the approvals.
const loadTags = (loadId: string) => [
  { type: 'Payables' as const, id: loadId },
  { type: 'Payables' as const, id: 'QUEUE' },
  { type: 'Payables' as const, id: 'APPROVALS' },
  { type: 'AllLoads' as const, id: loadId },
];

export type ApQueueArgs = {
  view: 'new' | 'mine' | 'all';
  status?: ApApiStatus;
  search?: string;
  ownerId?: string;
  page?: number;
  limit?: number;
};

export const payablesApi = baseApi.injectEndpoints({
  endpoints: (builder) => {
    // A change to one load: `loadId` is only for the cache tags.
    const change = <T extends { loadId: string }>(
      request: (args: T) => { url: string; method: string; body?: unknown }
    ) =>
      builder.mutation<unknown, T>({
        query: request,
        invalidatesTags: (result, error, { loadId }) => loadTags(loadId),
      });

    return {
      getApQueue: builder.query<ApApiQueue, ApQueueArgs>({
        query: ({ view, status, search, ownerId, page, limit }) => {
          const params = new URLSearchParams({ view });
          if (limit) params.set('limit', String(limit));
          if (status) params.set('status', status);
          if (search) params.set('search', search);
          if (ownerId) params.set('ownerId', ownerId);
          if (page && page > 1) params.set('page', String(page));
          return ops(`payables/loads?${params}`);
        },
        transformResponse: unwrap<ApApiQueue>,
        providesTags: [{ type: 'Payables', id: 'QUEUE' }],
      }),
      getApLoad: builder.query<ApApiLoad, string>({
        query: (loadId) => ops(`payables/loads/${loadId}`),
        transformResponse: unwrap<ApApiLoad>,
        providesTags: (result, error, loadId) => [
          { type: 'Payables', id: loadId },
        ],
      }),
      getApApprovals: builder.query<ApApiApproval[], void>({
        query: () => ops('approvals?type=balance'),
        transformResponse: (
          response: ApiDataResponse<{ balances: ApApiApproval[] }>
        ) => response.data.balances,
        providesTags: [{ type: 'Payables', id: 'APPROVALS' }],
      }),

      claimApLoad: change<{ loadId: string }>(({ loadId }) => ({
        url: ops(`loads/${loadId}/payables/claim`),
        method: 'POST',
      })),
      unclaimApLoad: change<{ loadId: string }>(({ loadId }) => ({
        url: ops(`loads/${loadId}/payables/unclaim`),
        method: 'POST',
      })),
      reassignApLoad: change<{ loadId: string; ownerId: string }>(
        ({ loadId, ownerId }) => ({
          url: ops(`loads/${loadId}/payables/reassign`),
          method: 'POST',
          body: { ownerId },
        })
      ),

      setApPodMethod: change<{
        loadId: string;
        body: {
          method: 'driver' | 'courier';
          courierName?: string;
          awb?: string;
          expectedOn: string;
          note?: string;
        };
      }>(({ loadId, body }) => ({
        url: ops(`loads/${loadId}/ap/pod`),
        method: 'PUT',
        body,
      })),
      markApPodReceived: change<{ loadId: string; receivedOn: string }>(
        ({ loadId, receivedOn }) => ({
          url: ops(`loads/${loadId}/ap/pod/received`),
          method: 'POST',
          body: { receivedOn },
        })
      ),
      markApPodLost: change<{
        loadId: string;
        body: { lostBy: 'courier' | 'driver'; lostOn: string; note?: string };
      }>(({ loadId, body }) => ({
        url: ops(`loads/${loadId}/ap/pod/lost`),
        method: 'POST',
        body,
      })),
      clearApPodLost: change<{ loadId: string }>(({ loadId }) => ({
        url: ops(`loads/${loadId}/ap/pod/lost`),
        method: 'DELETE',
      })),

      saveApDeduction: change<{
        loadId: string;
        deductionId?: string;
        body: { amount: number; reason: string };
      }>(({ loadId, deductionId, body }) => ({
        url: ops(
          `loads/${loadId}/deductions${deductionId ? `/${deductionId}` : ''}`
        ),
        method: deductionId ? 'PATCH' : 'POST',
        body,
      })),
      removeApDeduction: change<{ loadId: string; deductionId: string }>(
        ({ loadId, deductionId }) => ({
          url: ops(`loads/${loadId}/deductions/${deductionId}`),
          method: 'DELETE',
        })
      ),

      raiseApRequest: change<{
        loadId: string;
        body: { amount?: number; note?: string };
      }>(({ loadId, body }) => ({
        url: ops(`loads/${loadId}/balance-requests`),
        method: 'POST',
        body,
      })),
      withdrawApRequest: change<{ loadId: string; requestId: string }>(
        ({ requestId }) => ({
          url: ops(`balance-requests/${requestId}/withdraw`),
          method: 'POST',
        })
      ),
      decideApRequest: change<{
        loadId: string;
        requestId: string;
        decision: 'approved' | 'rejected';
        reason?: string;
      }>(({ requestId, decision, reason }) => ({
        url: ops(`balance-requests/${requestId}/decision`),
        method: 'POST',
        body: { decision, ...(reason ? { reason } : {}) },
      })),
      saveApPayment: change<{
        loadId: string;
        requestId: string;
        paymentId?: string;
        body: ApPaymentBody;
      }>(({ requestId, paymentId, body }) => ({
        url: ops(
          `balance-requests/${requestId}/payments${paymentId ? `/${paymentId}` : ''}`
        ),
        method: paymentId ? 'PATCH' : 'POST',
        body,
      })),
      saveApCall: change<{ loadId: string; callId?: string; body: ApCallBody }>(
        ({ loadId, callId, body }) => ({
          url: ops(
            `loads/${loadId}/original-pod/calls${
              callId ? `/${encodeURIComponent(callId)}` : ''
            }`
          ),
          method: callId ? 'PATCH' : 'POST',
          body,
        })
      ),

      recordPartnerPayment: builder.mutation<unknown, RecordPaymentBody>({
        query: ({
          loadId,
          type,
          utrReference,
          proofFileKey,
          amount,
          mode,
        }) => ({
          url: ops(`loads/${loadId}/partner-${type}`),
          method: 'POST',
          body: {
            utrReference,
            ...(proofFileKey ? { proofFileKey } : {}),
            ...(amount !== undefined ? { amount } : {}),
            ...(mode ? { mode } : {}),
          },
        }),
        // The load page (panel and payments) shows the advance paid and the stage it opened.
        invalidatesTags: (result, error, { loadId }) => [
          ...loadTags(loadId),
          { type: 'AllLoads' as const, id: 'LIST' },
          { type: 'LoadPayments' as const, id: loadId },
          'TrackingInbox',
        ],
      }),
    };
  },
});

export const {
  useGetApQueueQuery,
  useGetApLoadQuery,
  useGetApApprovalsQuery,
  useClaimApLoadMutation,
  useUnclaimApLoadMutation,
  useReassignApLoadMutation,
  useSetApPodMethodMutation,
  useMarkApPodReceivedMutation,
  useMarkApPodLostMutation,
  useClearApPodLostMutation,
  useSaveApDeductionMutation,
  useRemoveApDeductionMutation,
  useRaiseApRequestMutation,
  useWithdrawApRequestMutation,
  useDecideApRequestMutation,
  useSaveApPaymentMutation,
  useSaveApCallMutation,
  useRecordPartnerPaymentMutation,
} = payablesApi;
