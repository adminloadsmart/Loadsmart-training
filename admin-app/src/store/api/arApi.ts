import { getBackendApiUrl } from '@/lib/api/apiBaseUrl';
import { baseApi } from '@/store/api/baseApi';
import type {
  ArActivity,
  ArBillingParty,
  ArCancelReason,
  ArCombined,
  ArCombinedDetail,
  ArCombinedPaymentBody,
  ArContactMode,
  ArDetail,
  ArInvoiceBody,
  ArPaymentBody,
  ArPaymentEditBody,
  ArPodTracker,
  ArQueue,
  ArRow,
  ArShipperDetail,
  ArShipperSummary,
  ArTrackerShipper,
} from '@/types/ar-api';
import type { ApiDataResponse } from '@/types/auth';

// Receivables tickets on the ops console API (/v1/loadsmart-ops/ar): the queue,
// one ticket's page, payments, invoices, the original POD and shippers.

const ar = (path: string) => getBackendApiUrl(`loadsmart-ops/ar/${path}`);
const unwrap = <T>(response: ApiDataResponse<T>) => response.data;

// One change can move tickets between lists, close a sibling ticket and change
// a shipper's totals, so every change refreshes all Receivables data.
const ALL = [
  { type: 'Receivables' as const, id: 'AR' },
  { type: 'AllLoads' as const },
];
const TAG = [{ type: 'Receivables' as const, id: 'AR' }];

export type ArQueueArgs = {
  scope: 'mine' | 'unclaimed' | 'everyone';
  stage?: string;
  attention?: string;
  ownerId?: string;
  search?: string;
  page?: number;
  limit?: number;
};

export const arApi = baseApi.injectEndpoints({
  endpoints: (builder) => {
    const read = <T, A>(path: (args: A) => string) =>
      builder.query<T, A>({
        query: (args) => ar(path(args)),
        transformResponse: unwrap<T>,
        providesTags: TAG,
      });
    const change = <A>(
      request: (args: A) => { path: string; method: string; body?: unknown }
    ) =>
      builder.mutation<unknown, A>({
        query: (args) => {
          const { path, method, body } = request(args);
          return { url: ar(path), method, body };
        },
        // Also after a refusal: it usually means the screen was out of date.
        invalidatesTags: ALL,
      });
    type Ticket = { ticketId: string };

    return {
      getArQueue: read<ArQueue, ArQueueArgs>((args) => {
        const params = new URLSearchParams();
        for (const [key, value] of Object.entries(args)) {
          if (value !== undefined && value !== '')
            params.set(key, String(value));
        }
        return `tickets?${params}`;
      }),
      // The screens count and filter every ticket, so all pages are read at once.
      getArAllTickets: builder.query<ArRow[], void>({
        async queryFn(_args, _api, _extra, fetchWithBQ) {
          const rows: ArRow[] = [];
          for (let page = 1; page <= 10; page++) {
            const result = await fetchWithBQ(
              ar(`tickets?scope=everyone&limit=100&page=${page}`)
            );
            if (result.error) return { error: result.error };
            const queue = (result.data as ApiDataResponse<ArQueue>).data;
            rows.push(...queue.items);
            if (rows.length >= queue.total) break;
          }
          return { data: rows };
        },
        providesTags: TAG,
      }),
      getArTicket: read<ArDetail, string>((id) => `tickets/${id}`),
      getArActivity: read<ArActivity[], string>(
        (id) => `tickets/${id}/activity`
      ),
      getArShippers: read<ArShipperSummary[], void>(() => 'shippers'),
      getArShipper: read<ArShipperDetail, string>((id) => `shippers/${id}`),
      getArInvoiceTracker: read<ArTrackerShipper[], void>(
        () => 'invoice-tracker'
      ),
      getArPodTracker: read<ArPodTracker, void>(() => 'original-pod-tracker'),
      getArCombined: read<ArCombinedDetail, string>(
        (id) => `combined-invoices/${id}`
      ),

      // The Excel is saved straight to disk; nothing is kept in the store.
      downloadArSheet: builder.mutation<
        null,
        { fileName: string; ticketIds?: string[]; combinedId?: string }
      >({
        async queryFn(
          { fileName, ticketIds, combinedId },
          _api,
          _extra,
          fetchWithBQ
        ) {
          const result = await fetchWithBQ({
            url: ar(
              combinedId
                ? `combined-invoices/${combinedId}/sheet`
                : ticketIds!.length === 1
                  ? `tickets/${ticketIds![0]}/invoice-sheet`
                  : 'invoice-sheets'
            ),
            ...(!combinedId && ticketIds!.length > 1
              ? { method: 'POST', body: { ticketIds } }
              : {}),
            responseHandler: (response: Response) =>
              response.ok ? response.blob() : response.json(),
          });
          if (result.error) return { error: result.error };
          const url = URL.createObjectURL(result.data as Blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = fileName;
          link.click();
          URL.revokeObjectURL(url);
          return { data: null };
        },
      }),

      claimArTicket: change<Ticket>(({ ticketId }) => ({
        path: `tickets/${ticketId}/claim`,
        method: 'POST',
      })),
      releaseArTicket: change<Ticket>(({ ticketId }) => ({
        path: `tickets/${ticketId}/release`,
        method: 'POST',
      })),
      reassignArTicket: change<Ticket & { ownerId: string }>(
        ({ ticketId, ownerId }) => ({
          path: `tickets/${ticketId}/reassign`,
          method: 'POST',
          body: { ownerId },
        })
      ),
      moveArTicket: change<Ticket & { ownerId: string | null }>(
        ({ ticketId, ownerId }) => ({
          path: `tickets/${ticketId}/owner`,
          method: 'PATCH',
          body: { ownerId },
        })
      ),
      addArFollowUp: change<
        Ticket & {
          body: {
            mode: ArContactMode;
            withWhom: string;
            note: string;
            attachmentFileKey?: string;
            happenedAt?: string;
          };
        }
      >(({ ticketId, body }) => ({
        path: `tickets/${ticketId}/follow-ups`,
        method: 'POST',
        body,
      })),
      logArAdvanceRequest: change<
        Ticket & {
          body: {
            withWhom: string;
            note?: string;
            attachmentFileKey?: string;
          };
        }
      >(({ ticketId, body }) => ({
        path: `tickets/${ticketId}/advance-requests`,
        method: 'POST',
        body,
      })),
      addArReminder: change<
        Ticket & {
          body: {
            remindOn: string;
            remindTime: string;
            mode: ArContactMode;
            toWhom: string;
            note?: string;
          };
        }
      >(({ ticketId, body }) => ({
        path: `tickets/${ticketId}/reminders`,
        method: 'POST',
        body,
      })),
      completeArReminder: change<Ticket & { reminderId: string }>(
        ({ ticketId, reminderId }) => ({
          path: `tickets/${ticketId}/reminders/${reminderId}`,
          method: 'PATCH',
          body: { done: true },
        })
      ),
      deleteArReminder: change<Ticket & { reminderId: string }>(
        ({ ticketId, reminderId }) => ({
          path: `tickets/${ticketId}/reminders/${reminderId}`,
          method: 'DELETE',
        })
      ),
      saveArConsignee: change<
        Ticket & { body: { name: string; phone: string; email?: string } }
      >(({ ticketId, body }) => ({
        path: `tickets/${ticketId}/consignee-contact`,
        method: 'PUT',
        body,
      })),

      recordArPayment: change<Ticket & { body: ArPaymentBody }>(
        ({ ticketId, body }) => ({
          path: `tickets/${ticketId}/payments`,
          method: 'POST',
          body,
        })
      ),
      editArPayment: change<{ paymentId: string; body: ArPaymentEditBody }>(
        ({ paymentId, body }) => ({
          path: `payments/${paymentId}`,
          method: 'PATCH',
          body,
        })
      ),
      clearArCheque: change<{ paymentId: string; clearedOn: string }>(
        ({ paymentId, clearedOn }) => ({
          path: `payments/${paymentId}/cheque-cleared`,
          method: 'POST',
          body: { clearedOn },
        })
      ),
      bounceArCheque: change<{
        paymentId: string;
        bouncedOn: string;
        reason: string;
      }>(({ paymentId, bouncedOn, reason }) => ({
        path: `payments/${paymentId}/cheque-bounced`,
        method: 'POST',
        body: { bouncedOn, reason },
      })),
      writeOffArTicket: change<Ticket & { reason: string }>(
        ({ ticketId, reason }) => ({
          path: `tickets/${ticketId}/write-off`,
          method: 'POST',
          body: { reason },
        })
      ),
      reopenArTicket: change<Ticket & { reason: string }>(
        ({ ticketId, reason }) => ({
          path: `tickets/${ticketId}/reopen`,
          method: 'POST',
          body: { reason },
        })
      ),

      uploadArInvoice: change<Ticket & { body: ArInvoiceBody }>(
        ({ ticketId, body }) => ({
          path: `tickets/${ticketId}/invoice`,
          method: 'POST',
          body,
        })
      ),
      saveArAddresses: change<
        Ticket & {
          body: { billTo?: ArBillingParty; shipTo?: ArBillingParty };
        }
      >(({ ticketId, body }) => ({
        path: `tickets/${ticketId}/invoice/addresses`,
        method: 'PATCH',
        body,
      })),
      sendArInvoice: change<Ticket>(({ ticketId }) => ({
        path: `tickets/${ticketId}/invoice/send`,
        method: 'POST',
      })),
      reissueArInvoice: change<
        Ticket & {
          body: ArInvoiceBody & { reason: ArCancelReason; remark?: string };
        }
      >(({ ticketId, body }) => ({
        path: `tickets/${ticketId}/invoice/cancel-and-reissue`,
        method: 'POST',
        body,
      })),
      recordArInvoiceReceipt: change<Ticket & { receiptDate: string }>(
        ({ ticketId, receiptDate }) => ({
          path: `tickets/${ticketId}/invoice/receipt`,
          method: 'PATCH',
          body: { receiptDate },
        })
      ),

      createArCombined: builder.mutation<
        ArCombined,
        { invoices: (ArInvoiceBody & { ticketId: string })[] }
      >({
        query: (body) => ({
          url: ar('combined-invoices'),
          method: 'POST',
          body,
        }),
        transformResponse: unwrap<ArCombined>,
        invalidatesTags: ALL,
      }),
      sendArCombined: change<{ combinedId: string }>(({ combinedId }) => ({
        path: `combined-invoices/${combinedId}/send`,
        method: 'POST',
      })),
      cancelArCombined: change<{ combinedId: string }>(({ combinedId }) => ({
        path: `combined-invoices/${combinedId}`,
        method: 'DELETE',
      })),
      removeFromArCombined: change<{ combinedId: string; ticketId: string }>(
        ({ combinedId, ticketId }) => ({
          path: `combined-invoices/${combinedId}/tickets/${ticketId}`,
          method: 'DELETE',
        })
      ),
      attachArCombinedSummary: change<{ combinedId: string; fileKey: string }>(
        ({ combinedId, fileKey }) => ({
          path: `combined-invoices/${combinedId}/summary`,
          method: 'PUT',
          body: { fileKey },
        })
      ),
      recordArCombinedPayment: change<{
        combinedId: string;
        body: ArCombinedPaymentBody;
      }>(({ combinedId, body }) => ({
        path: `combined-invoices/${combinedId}/payments`,
        method: 'POST',
        body,
      })),

      sendArOriginalPods: change<{
        ticketIds: string[];
        sentVia: 'courier' | 'hand';
        courierName?: string;
        awb?: string;
        sentOn: string;
        expectedOn?: string;
      }>((body) => ({ path: 'original-pods/send', method: 'POST', body })),
      updateArPodDispatch: change<
        Ticket & {
          body: { courierName?: string; awb?: string; expectedOn?: string };
        }
      >(({ ticketId, body }) => ({
        path: `tickets/${ticketId}/original-pod`,
        method: 'PATCH',
        body,
      })),
      receiveArPod: change<Ticket & { receivedOn: string }>(
        ({ ticketId, receivedOn }) => ({
          path: `tickets/${ticketId}/original-pod/received`,
          method: 'POST',
          body: { receivedOn },
        })
      ),
      saveArShipperBilling: change<{
        tenantId: string;
        body: {
          creditDays?: number;
          shipperAdvancePercent?: number;
          billingInstructions?: { head: string; notBilledUnder: number }[];
          billingNote?: string | null;
          billTo?: ArBillingParty | null;
          shipTo?: ArBillingParty | null;
          weeklyCombinedBilling?: boolean;
        };
      }>(({ tenantId, body }) => ({
        path: `shippers/${tenantId}`,
        method: 'PATCH',
        body,
      })),
    };
  },
});

export const {
  useGetArQueueQuery,
  useGetArAllTicketsQuery,
  useGetArTicketQuery,
  useGetArActivityQuery,
  useGetArShippersQuery,
  useGetArShipperQuery,
  useGetArInvoiceTrackerQuery,
  useGetArPodTrackerQuery,
  useGetArCombinedQuery,
  useClaimArTicketMutation,
  useReleaseArTicketMutation,
  useReassignArTicketMutation,
  useMoveArTicketMutation,
  useAddArFollowUpMutation,
  useLogArAdvanceRequestMutation,
  useAddArReminderMutation,
  useCompleteArReminderMutation,
  useDeleteArReminderMutation,
  useSaveArConsigneeMutation,
  useRecordArPaymentMutation,
  useEditArPaymentMutation,
  useClearArChequeMutation,
  useBounceArChequeMutation,
  useWriteOffArTicketMutation,
  useReopenArTicketMutation,
  useUploadArInvoiceMutation,
  useSaveArAddressesMutation,
  useSendArInvoiceMutation,
  useReissueArInvoiceMutation,
  useRecordArInvoiceReceiptMutation,
  useCreateArCombinedMutation,
  useSendArCombinedMutation,
  useCancelArCombinedMutation,
  useRemoveFromArCombinedMutation,
  useAttachArCombinedSummaryMutation,
  useRecordArCombinedPaymentMutation,
  useSendArOriginalPodsMutation,
  useUpdateArPodDispatchMutation,
  useReceiveArPodMutation,
  useSaveArShipperBillingMutation,
} = arApi;
