import {
  clearRefreshTokenCookie,
  getRefreshTokenCookie,
} from '@/lib/api/refreshTokenCookie';
import { getBackendApiUrl } from '@/lib/api/apiBaseUrl';
import { toBackendPhoneNumber } from '@/lib/auth/phone';
import { baseApi } from '@/store/api/baseApi';
import type {
  ApiDataResponse,
  BackendRefreshSessionResponse,
  BackendVerifyLoginOtpResponse,
  ChangePasswordBody,
  CurrentUserProfile,
  LoginOtpRequestBody,
  LoginOtpRequestResponse,
  LoginWithPasswordBody,
  LoginWithPasswordResponse,
  UpdateProfileBody,
  VerifyLoginOtpBody,
} from '@/types/auth';

const unwrap = <T>(response: ApiDataResponse<T>) => response.data;

export const authApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getCurrentUser: builder.query<CurrentUserProfile, void>({
      query: () => ({
        url: getBackendApiUrl('auth/me'),
      }),
      transformResponse: unwrap<CurrentUserProfile>,
      providesTags: ['User'],
    }),
    updateProfile: builder.mutation<CurrentUserProfile, UpdateProfileBody>({
      query: (body) => ({
        url: getBackendApiUrl('auth/me'),
        method: 'PATCH',
        body,
      }),
      transformResponse: unwrap<CurrentUserProfile>,
      invalidatesTags: ['User'],
    }),
    changePassword: builder.mutation<{ success: boolean }, ChangePasswordBody>({
      query: (body) => ({
        url: getBackendApiUrl('auth/password/change'),
        method: 'POST',
        body,
      }),
    }),
    requestLoginOtp: builder.mutation<
      LoginOtpRequestResponse,
      LoginOtpRequestBody
    >({
      query: (body) => ({
        url: getBackendApiUrl('auth/login/otp/request'),
        method: 'POST',
        body: {
          ...body,
          phoneNumber: toBackendPhoneNumber(body.phoneNumber),
          portal: 'platform',
        },
      }),
    }),
    verifyLoginOtp: builder.mutation<
      BackendVerifyLoginOtpResponse,
      VerifyLoginOtpBody & { loginToken: string }
    >({
      query: ({ loginToken, ...body }) => ({
        url: getBackendApiUrl('auth/login/otp/verify'),
        method: 'POST',
        headers: {
          Authorization: `Bearer ${loginToken}`,
        },
        body,
      }),
    }),
    loginWithPassword: builder.mutation<
      LoginWithPasswordResponse,
      LoginWithPasswordBody
    >({
      query: (body) => ({
        url: getBackendApiUrl('auth/login'),
        method: 'POST',
        body: {
          ...body,
          phoneNumber: toBackendPhoneNumber(body.phoneNumber),
          portal: 'platform',
        },
      }),
    }),
    refreshSession: builder.mutation<BackendRefreshSessionResponse, void>({
      query: () => ({
        url: getBackendApiUrl('auth/refresh'),
        method: 'POST',
        body: {
          refreshToken: getRefreshTokenCookie(),
          portal: 'platform',
        },
      }),
    }),
    logout: builder.mutation<{ data: { success: boolean } }, void>({
      query: () => ({
        url: getBackendApiUrl('auth/logout'),
        method: 'POST',
        // Backend requires refreshToken in the body (auth.validators.ts's
        // logout schema) — without it the call 400s as "Validation failed".
        body: { refreshToken: getRefreshTokenCookie() },
      }),
      async onQueryStarted(_, { queryFulfilled }) {
        try {
          await queryFulfilled;
        } finally {
          clearRefreshTokenCookie();
        }
      },
    }),
  }),
});

export const {
  useGetCurrentUserQuery,
  useUpdateProfileMutation,
  useChangePasswordMutation,
  useRequestLoginOtpMutation,
  useVerifyLoginOtpMutation,
  useLoginWithPasswordMutation,
  useRefreshSessionMutation,
  useLogoutMutation,
} = authApi;
