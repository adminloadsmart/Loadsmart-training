import {
  createApi,
  fetchBaseQuery,
  type BaseQueryFn,
  type FetchArgs,
  type FetchBaseQueryError,
} from '@reduxjs/toolkit/query/react';

import { getBackendApiUrl } from '@/lib/api/apiBaseUrl';
import {
  clearRefreshTokenCookie,
  getRefreshTokenCookie,
  setRefreshTokenCookie,
} from '@/lib/api/refreshTokenCookie';
import { stripRefreshToken } from '@/lib/auth/session';
import { clearSession, updateSession } from '@/store/slices/authSlice';
import type { RootState } from '@/store';
import type { BackendRefreshSessionResponse } from '@/types/auth';
import { TRAINING, mockBaseQuery } from '@/training/mockBaseQuery';

const rawBaseQuery = fetchBaseQuery({
  baseUrl: '',
  credentials: 'include',
  prepareHeaders: (headers, { getState }) => {
    const accessToken = (getState() as RootState).auth.accessToken;

    if (accessToken) {
      headers.set('Authorization', `Bearer ${accessToken}`);
    }

    return headers;
  },
});

const getRequestUrl = (args: string | FetchArgs) =>
  typeof args === 'string' ? args : args.url;

const shouldSkipReauth = (args: string | FetchArgs) => {
  const url = getRequestUrl(args);
  return url.includes('/auth/login/');
};

const baseQueryWithReauth: BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError
> = async (args, api, extraOptions) => {
  const result = await rawBaseQuery(args, api, extraOptions);

  if (result.error?.status !== 401 || shouldSkipReauth(args)) {
    return result;
  }

  const refreshToken = getRefreshTokenCookie();

  if (!refreshToken) {
    api.dispatch(clearSession());
    return result;
  }

  const refreshResult = await rawBaseQuery(
    {
      url: getBackendApiUrl('auth/refresh'),
      method: 'POST',
      body: { refreshToken, portal: 'platform' },
    },
    api,
    extraOptions
  );

  if (refreshResult.data) {
    const session = (refreshResult.data as BackendRefreshSessionResponse).data;
    setRefreshTokenCookie(session.refreshToken);
    api.dispatch(updateSession(stripRefreshToken(session)));
    return rawBaseQuery(args, api, extraOptions);
  }

  clearRefreshTokenCookie();
  api.dispatch(clearSession());
  return result;
};

export const baseApi = createApi({
  reducerPath: 'api',
  baseQuery: TRAINING ? mockBaseQuery : baseQueryWithReauth,
  tagTypes: [
    'Auth',
    'User',
    'Organisation',
    'OrganisationAudit',
    'Staff',
    'Role',
    'VerificationQueue',
    'LoadConsole',
    'ReferralCode',
    'Analytics',
    'AllLoads',
    'TrackingInbox',
    'TrackingAlerts',
    'PostingShippers',
    'ShipperAccounts',
    'Brokers',
    'BrokerDrivers',
    'Settings',
    'LoadCalls',
    'LoadPayments',
    'Payables',
    'Receivables',
    'PlacementBoard',
    'PlacementLoad',
    'PlacementBrokers',
    'PlacementCalls',
    'PlacementBidHistory',
    'Partners',
    // Placement console v2.
    'PlacementQueue',
    'PlacementHeader',
    'StaffAlerts',
    'PlacementShipperBid',
    'PlacementTimeline',
    'PlacementChecklist',
    'PlacementFinalBids',
    'PlacementFloorApprovals',
  ],
  endpoints: () => ({}),
});
