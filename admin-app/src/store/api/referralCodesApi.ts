import { getBackendApiUrl } from '@/lib/api/apiBaseUrl';
import { baseApi } from '@/store/api/baseApi';
import type { ApiDataResponse } from '@/types/auth';
import type { PaginatedData } from '@/types/organisation';
import type {
  CreateReferralCodeBody,
  ReferralCodeDetail,
  ReferralCodeListQueryArgs,
  ReferralCodeRecord,
  ReferralCodesSummary,
  SetReferralCodeStatusBody,
  UpdateReferralCodeBody,
} from '@/types/referral-code';

const unwrap = <T>(response: ApiDataResponse<T>) => response.data;

export const referralCodesApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getReferralCodes: builder.query<
      PaginatedData<ReferralCodeRecord>,
      ReferralCodeListQueryArgs | void
    >({
      query: (params) => ({
        url: getBackendApiUrl('admin/referral-codes'),
        params: params ?? undefined,
      }),
      transformResponse: unwrap<PaginatedData<ReferralCodeRecord>>,
      providesTags: (result) =>
        result
          ? [
              ...result.items.map((code) => ({
                type: 'ReferralCode' as const,
                id: code.id,
              })),
              { type: 'ReferralCode' as const, id: 'LIST' },
            ]
          : [{ type: 'ReferralCode' as const, id: 'LIST' }],
    }),

    getReferralCodesSummary: builder.query<ReferralCodesSummary, void>({
      query: () => ({ url: getBackendApiUrl('admin/referral-codes/summary') }),
      transformResponse: unwrap<ReferralCodesSummary>,
      providesTags: [{ type: 'ReferralCode' as const, id: 'LIST' }],
    }),

    getReferralCode: builder.query<ReferralCodeDetail, string>({
      query: (referralCodeId) => ({
        url: getBackendApiUrl(`admin/referral-codes/${referralCodeId}`),
      }),
      transformResponse: unwrap<ReferralCodeDetail>,
      providesTags: (result, error, referralCodeId) => [
        { type: 'ReferralCode', id: referralCodeId },
      ],
    }),

    createReferralCode: builder.mutation<
      ReferralCodeRecord,
      CreateReferralCodeBody
    >({
      query: (body) => ({
        url: getBackendApiUrl('admin/referral-codes'),
        method: 'POST',
        body,
      }),
      transformResponse: unwrap<ReferralCodeRecord>,
      invalidatesTags: [{ type: 'ReferralCode', id: 'LIST' }],
    }),

    updateReferralCode: builder.mutation<
      ReferralCodeRecord,
      UpdateReferralCodeBody
    >({
      query: ({ referralCodeId, ...body }) => ({
        url: getBackendApiUrl(`admin/referral-codes/${referralCodeId}`),
        method: 'PATCH',
        body,
      }),
      transformResponse: unwrap<ReferralCodeRecord>,
      invalidatesTags: (result, error, { referralCodeId }) => [
        { type: 'ReferralCode', id: referralCodeId },
        { type: 'ReferralCode', id: 'LIST' },
      ],
    }),

    setReferralCodeStatus: builder.mutation<
      ReferralCodeRecord,
      SetReferralCodeStatusBody
    >({
      query: ({ referralCodeId, status }) => ({
        url: getBackendApiUrl(`admin/referral-codes/${referralCodeId}/status`),
        method: 'PATCH',
        body: { status },
      }),
      transformResponse: unwrap<ReferralCodeRecord>,
      invalidatesTags: (result, error, { referralCodeId }) => [
        { type: 'ReferralCode', id: referralCodeId },
        { type: 'ReferralCode', id: 'LIST' },
      ],
    }),

    deleteReferralCode: builder.mutation<{ success: boolean }, string>({
      query: (referralCodeId) => ({
        url: getBackendApiUrl(`admin/referral-codes/${referralCodeId}`),
        method: 'DELETE',
      }),
      transformResponse: unwrap<{ success: boolean }>,
      invalidatesTags: (result, error, referralCodeId) => [
        { type: 'ReferralCode', id: referralCodeId },
        { type: 'ReferralCode', id: 'LIST' },
      ],
    }),
  }),
});

export const {
  useGetReferralCodesQuery,
  useGetReferralCodeQuery,
  useCreateReferralCodeMutation,
  useGetReferralCodesSummaryQuery,
  useUpdateReferralCodeMutation,
  useSetReferralCodeStatusMutation,
  useDeleteReferralCodeMutation,
} = referralCodesApi;
