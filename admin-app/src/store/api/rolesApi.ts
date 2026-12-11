import { getBackendApiUrl } from '@/lib/api/apiBaseUrl';
import { baseApi } from '@/store/api/baseApi';
import type { ApiDataResponse } from '@/types/auth';
import type { Role, RoleListQueryArgs } from '@/types/roles';

const unwrap = <T>(response: ApiDataResponse<T>) => response.data;

export const rolesApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getRoles: builder.query<Role[], RoleListQueryArgs | void>({
      query: (params) => ({
        url: getBackendApiUrl('roles'),
        params: params ?? undefined,
      }),
      transformResponse: unwrap<Role[]>,
      providesTags: [{ type: 'Role', id: 'LIST' }],
    }),
  }),
});

export const { useGetRolesQuery } = rolesApi;
