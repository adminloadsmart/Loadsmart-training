import { baseApi } from '@/store/api/baseApi';
import { getBackendApiUrl } from '@/lib/api/apiBaseUrl';
import type { ApiDataResponse } from '@/types/auth';
import type {
  BlacklistCandidate,
  BlacklistEntry,
  BlacklistListResponse,
  BlacklistPartyType,
  CreateBlacklistBody,
} from '@/types/blacklist';

const unwrap = <T>(r: ApiDataResponse<T>) => r.data;

export const blacklistApi = baseApi
  .enhanceEndpoints({ addTagTypes: ['Blacklist'] })
  .injectEndpoints({
    endpoints: (builder) => ({
      getBlacklist: builder.query<BlacklistListResponse, void>({
        query: () => ({ url: getBackendApiUrl('loadsmart-ops/blacklist') }),
        transformResponse: unwrap<BlacklistListResponse>,
        providesTags: ['Blacklist'],
      }),
      getBlacklistReasonCodes: builder.query<string[], void>({
        query: () => ({ url: getBackendApiUrl('loadsmart-ops/blacklist/reason-codes') }),
        transformResponse: unwrap<string[]>,
      }),
      getBlacklistCandidates: builder.query<
        BlacklistCandidate[],
        { type: BlacklistPartyType; brokerId?: string }
      >({
        query: ({ type, brokerId }) => ({
          url: getBackendApiUrl(
            `loadsmart-ops/blacklist/candidates?type=${type}${brokerId ? `&brokerId=${encodeURIComponent(brokerId)}` : ''}`
          ),
        }),
        transformResponse: unwrap<BlacklistCandidate[]>,
        providesTags: ['Blacklist'],
      }),
      createBlacklist: builder.mutation<BlacklistEntry, CreateBlacklistBody>({
        query: (body) => ({ url: getBackendApiUrl('loadsmart-ops/blacklist'), method: 'POST', body }),
        transformResponse: unwrap<BlacklistEntry>,
        invalidatesTags: ['Blacklist'],
      }),
      liftBlacklist: builder.mutation<BlacklistEntry, { id: string; reason: string }>({
        query: ({ id, reason }) => ({
          url: getBackendApiUrl(`loadsmart-ops/blacklist/${id}/lift`),
          method: 'POST',
          body: { reason },
        }),
        transformResponse: unwrap<BlacklistEntry>,
        invalidatesTags: ['Blacklist'],
      }),
    }),
  });

export const {
  useGetBlacklistQuery,
  useGetBlacklistReasonCodesQuery,
  useGetBlacklistCandidatesQuery,
  useCreateBlacklistMutation,
  useLiftBlacklistMutation,
} = blacklistApi;
