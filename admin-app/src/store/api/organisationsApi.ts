import { getBackendApiUrl } from '@/lib/api/apiBaseUrl';
import { baseApi } from '@/store/api/baseApi';
import type { ApiDataResponse } from '@/types/auth';
import type {
  AssignStaffBody,
  AuditEntry,
  AuditListQueryArgs,
  CreatedStaff,
  CreateStaffBody,
  CreateTeamMemberBody,
  DeleteStaffBody,
  Organisation,
  OrganisationDetail,
  OrganisationDocument,
  OrganisationListQueryArgs,
  OrganisationsSummary,
  OrganisationsSummaryQueryArgs,
  PaginatedData,
  ReasonBody,
  Staff,
  StaffSummary,
  StaffListQueryArgs,
  StaffTeamOption,
  UpdateDocumentVerificationBody,
  UpdateOrganisationStatusBody,
  UpdateStaffBody,
  ResetTeamMemberPasswordBody,
  ResetTeamMemberPasswordResult,
  UpdateTeamMemberBody,
  UpsertDocumentFileBody,
} from '@/types/organisation';

const unwrap = <T>(response: ApiDataResponse<T>) => response.data;

export const organisationsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getOrganisationsSummary: builder.query<
      OrganisationsSummary,
      OrganisationsSummaryQueryArgs
    >({
      query: (params) => ({
        url: getBackendApiUrl('admin/organizations/summary'),
        params,
      }),
      transformResponse: unwrap<OrganisationsSummary>,
      providesTags: [{ type: 'Organisation' as const, id: 'LIST' }],
    }),
    getOrganisations: builder.query<
      PaginatedData<Organisation>,
      OrganisationListQueryArgs
    >({
      query: (params) => ({
        url: getBackendApiUrl('admin/organizations'),
        params,
      }),
      transformResponse: unwrap<PaginatedData<Organisation>>,
      providesTags: (result) =>
        result
          ? [
              ...result.items.map((org) => ({
                type: 'Organisation' as const,
                id: org.id,
              })),
              { type: 'Organisation' as const, id: 'LIST' },
            ]
          : [{ type: 'Organisation' as const, id: 'LIST' }],
    }),

    getOrganisation: builder.query<OrganisationDetail, string>({
      query: (organizationId) => ({
        url: getBackendApiUrl(`admin/organizations/${organizationId}`),
      }),
      transformResponse: unwrap<OrganisationDetail>,
      providesTags: (result, error, organizationId) => [
        { type: 'Organisation', id: organizationId },
      ],
    }),

    getOrganisationAudit: builder.query<
      PaginatedData<AuditEntry>,
      AuditListQueryArgs
    >({
      query: ({ organizationId, ...params }) => ({
        url: getBackendApiUrl(`admin/organizations/${organizationId}/audit`),
        params,
      }),
      transformResponse: unwrap<PaginatedData<AuditEntry>>,
      providesTags: (result, error, { organizationId }) => [
        { type: 'OrganisationAudit', id: organizationId },
      ],
    }),

    getStaffMember: builder.query<Staff, string>({
      query: (staffId) => ({ url: getBackendApiUrl(`admin/staff/${staffId}`) }),
      transformResponse: unwrap<Staff>,
      providesTags: (_result, _error, staffId) => [
        { type: 'Staff', id: staffId },
        { type: 'Staff', id: 'LIST' },
      ],
    }),

    getStaffSummary: builder.query<StaffSummary, void>({
      query: () => ({ url: getBackendApiUrl('admin/staff/summary') }),
      transformResponse: unwrap<StaffSummary>,
      providesTags: [{ type: 'Staff', id: 'LIST' }],
    }),

    getStaff: builder.query<PaginatedData<Staff>, StaffListQueryArgs | void>({
      query: (params) => ({
        url: getBackendApiUrl('admin/staff'),
        params: params ?? undefined,
      }),
      // The teams backend sends `region` where it used to send `coverage`; every consumer still
      // reads `coverage`, so fill it here.
      transformResponse: (
        response: ApiDataResponse<
          PaginatedData<Staff & { region?: string | null }>
        >
      ) => ({
        ...response.data,
        items: response.data.items.map((item) => ({
          ...item,
          coverage: item.coverage ?? item.region ?? '',
        })),
      }),
      providesTags: [{ type: 'Staff', id: 'LIST' }],
    }),

    createStaff: builder.mutation<CreatedStaff, CreateStaffBody>({
      query: (body) => ({
        url: getBackendApiUrl('admin/staff'),
        method: 'POST',
        body,
      }),
      transformResponse: unwrap<CreatedStaff>,
      // A sales hire also gets a referral code, so the Referral Codes list changes too.
      invalidatesTags: [
        { type: 'Staff', id: 'LIST' },
        { type: 'ReferralCode', id: 'LIST' },
      ],
    }),

    updateStaff: builder.mutation<Staff, UpdateStaffBody>({
      query: ({ userId, ...body }) => ({
        url: getBackendApiUrl(`admin/staff/${userId}`),
        method: 'PATCH',
        body,
      }),
      transformResponse: unwrap<Staff>,
      invalidatesTags: [{ type: 'Staff', id: 'LIST' }],
    }),

    // The teams a member can be hired into — `id` is the roleId POST /admin/staff takes.
    getStaffTeams: builder.query<StaffTeamOption[], void>({
      query: () => ({ url: getBackendApiUrl('admin/staff/teams') }),
      transformResponse: unwrap<StaffTeamOption[]>,
    }),

    createTeamMember: builder.mutation<CreatedStaff, CreateTeamMemberBody>({
      query: (body) => ({
        url: getBackendApiUrl('admin/staff'),
        method: 'POST',
        body,
      }),
      transformResponse: unwrap<CreatedStaff>,
      // A sales hire also gets a referral code, so the Referral Codes list changes too.
      invalidatesTags: [
        { type: 'Staff', id: 'LIST' },
        { type: 'ReferralCode', id: 'LIST' },
      ],
    }),

    updateTeamMember: builder.mutation<Staff, UpdateTeamMemberBody>({
      query: ({ userId, ...body }) => ({
        url: getBackendApiUrl(`admin/staff/${userId}`),
        method: 'PATCH',
        body,
      }),
      transformResponse: unwrap<Staff>,
      invalidatesTags: (_result, _error, { userId }) => [
        { type: 'Staff', id: 'LIST' },
        { type: 'Staff', id: userId },
      ],
    }),

    // Super Admin only: the new password (typed, or generated when left empty) is emailed to the
    // member's work email; nothing changes if the email can't be sent.
    resetTeamMemberPassword: builder.mutation<
      ResetTeamMemberPasswordResult,
      ResetTeamMemberPasswordBody
    >({
      query: ({ userId, password }) => ({
        url: getBackendApiUrl(`admin/staff/${userId}/reset-password`),
        method: 'POST',
        body: password ? { password } : {},
      }),
      transformResponse: unwrap<ResetTeamMemberPasswordResult>,
    }),

    deleteStaff: builder.mutation<void, DeleteStaffBody>({
      query: ({ userId }) => ({
        url: getBackendApiUrl(`admin/staff/${userId}`),
        method: 'DELETE',
      }),
      invalidatesTags: [{ type: 'Staff', id: 'LIST' }],
    }),

    updateOrganisationStatus: builder.mutation<
      Organisation,
      UpdateOrganisationStatusBody
    >({
      query: ({ organizationId, status, reason }) => ({
        url: getBackendApiUrl(`admin/organizations/${organizationId}`),
        method: 'PATCH',
        body: { status, reason },
      }),
      transformResponse: unwrap<Organisation>,
      invalidatesTags: (result, error, { organizationId }) => [
        { type: 'Organisation', id: organizationId },
        { type: 'Organisation', id: 'LIST' },
      ],
    }),

    updateDocumentVerification: builder.mutation<
      OrganisationDocument,
      UpdateDocumentVerificationBody
    >({
      query: ({ organizationId, documentId, verificationStatus, reason }) => ({
        url: getBackendApiUrl(
          `admin/organizations/${organizationId}/documents/${documentId}`
        ),
        method: 'PATCH',
        body: {
          verificationStatus,
          ...(reason ? { reason } : {}),
        },
      }),
      transformResponse: unwrap<OrganisationDocument>,
      invalidatesTags: (result, error, { organizationId }) => [
        { type: 'Organisation', id: organizationId },
      ],
    }),

    // Admin upload/replace on the shipper's behalf — a single upsert by
    // (organizationId, documentType); the backend replaces the file whether
    // or not a document of that type already exists, and resets
    // verificationStatus to "pending" as a side effect.
    upsertDocumentFile: builder.mutation<
      OrganisationDocument,
      UpsertDocumentFileBody
    >({
      query: ({ organizationId, ...body }) => ({
        url: getBackendApiUrl(
          `admin/organizations/${organizationId}/documents`
        ),
        method: 'POST',
        body,
      }),
      transformResponse: unwrap<OrganisationDocument>,
      invalidatesTags: (result, error, { organizationId }) => [
        { type: 'Organisation', id: organizationId },
      ],
    }),

    assignOnlineVerifier: builder.mutation<Organisation, AssignStaffBody>({
      query: ({ organizationId, userId }) => ({
        url: getBackendApiUrl(
          `admin/organizations/${organizationId}/online-verifier`
        ),
        method: 'PATCH',
        body: { userId },
      }),
      transformResponse: unwrap<Organisation>,
      invalidatesTags: (result, error, { organizationId }) => [
        { type: 'Organisation', id: organizationId },
        { type: 'Organisation', id: 'LIST' },
      ],
    }),

    // The shipper's salesperson (a Sales team member) — before or after approval. Approving an
    // application needs one.
    assignSalesperson: builder.mutation<Organisation, AssignStaffBody>({
      query: ({ organizationId, userId }) => ({
        url: getBackendApiUrl(
          `admin/organizations/${organizationId}/salesperson`
        ),
        method: 'PATCH',
        body: { userId },
      }),
      transformResponse: unwrap<Organisation>,
      invalidatesTags: (result, error, { organizationId }) => [
        { type: 'Organisation', id: organizationId },
        { type: 'Organisation', id: 'LIST' },
        { type: 'ShipperAccounts', id: 'LIST' },
      ],
    }),

    assignPhysicalAgent: builder.mutation<Organisation, AssignStaffBody>({
      query: ({ organizationId, userId }) => ({
        url: getBackendApiUrl(
          `admin/organizations/${organizationId}/physical-agent`
        ),
        method: 'PATCH',
        body: { userId },
      }),
      transformResponse: unwrap<Organisation>,
      invalidatesTags: (result, error, { organizationId }) => [
        { type: 'Organisation', id: organizationId },
        { type: 'Organisation', id: 'LIST' },
      ],
    }),

    approvePhysicalKyc: builder.mutation<
      Organisation,
      { organizationId: string }
    >({
      query: ({ organizationId }) => ({
        url: getBackendApiUrl(
          `admin/organizations/${organizationId}/physical-kyc/approve`
        ),
        method: 'POST',
      }),
      transformResponse: unwrap<Organisation>,
      invalidatesTags: (result, error, { organizationId }) => [
        { type: 'Organisation', id: organizationId },
        { type: 'Organisation', id: 'LIST' },
      ],
    }),

    approveOrganisation: builder.mutation<
      Organisation,
      { organizationId: string }
    >({
      query: ({ organizationId }) => ({
        url: getBackendApiUrl(`admin/organizations/${organizationId}/approve`),
        method: 'POST',
      }),
      transformResponse: unwrap<Organisation>,
      invalidatesTags: (result, error, { organizationId }) => [
        { type: 'Organisation', id: organizationId },
        { type: 'Organisation', id: 'LIST' },
      ],
    }),

    rejectOrganisation: builder.mutation<Organisation, ReasonBody>({
      query: ({ organizationId, reason }) => ({
        url: getBackendApiUrl(`admin/organizations/${organizationId}/reject`),
        method: 'POST',
        body: { reason },
      }),
      transformResponse: unwrap<Organisation>,
      invalidatesTags: (result, error, { organizationId }) => [
        { type: 'Organisation', id: organizationId },
        { type: 'Organisation', id: 'LIST' },
      ],
    }),

    denyOrganisation: builder.mutation<Organisation, ReasonBody>({
      query: ({ organizationId, reason }) => ({
        url: getBackendApiUrl(`admin/organizations/${organizationId}/deny`),
        method: 'POST',
        body: { reason },
      }),
      transformResponse: unwrap<Organisation>,
      invalidatesTags: (result, error, { organizationId }) => [
        { type: 'Organisation', id: organizationId },
        { type: 'Organisation', id: 'LIST' },
      ],
    }),
  }),
});

export const {
  useGetOrganisationsQuery,
  useGetOrganisationsSummaryQuery,
  useGetOrganisationQuery,
  useGetOrganisationAuditQuery,
  useGetStaffQuery,
  useGetStaffMemberQuery,
  useResetTeamMemberPasswordMutation,
  useGetStaffSummaryQuery,
  useCreateStaffMutation,
  useUpdateStaffMutation,
  useDeleteStaffMutation,
  useGetStaffTeamsQuery,
  useCreateTeamMemberMutation,
  useUpdateTeamMemberMutation,
  useUpdateOrganisationStatusMutation,
  useUpdateDocumentVerificationMutation,
  useUpsertDocumentFileMutation,
  useAssignOnlineVerifierMutation,
  useAssignPhysicalAgentMutation,
  useAssignSalespersonMutation,
  useApprovePhysicalKycMutation,
  useApproveOrganisationMutation,
  useRejectOrganisationMutation,
  useDenyOrganisationMutation,
} = organisationsApi;
