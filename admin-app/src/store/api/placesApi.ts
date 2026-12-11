import { getBackendApiUrl } from '@/lib/api/apiBaseUrl';
import { baseApi } from '@/store/api/baseApi';
import type { ApiDataResponse } from '@/types/auth';
import type {
  PlaceDetails,
  PlaceSearchQueryArgs,
  PlaceSearchRecord,
  PlaceSearchResult,
} from '@/types/places';

export const placesApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    searchPlaces: builder.query<PlaceSearchResult[], PlaceSearchQueryArgs>({
      query: (params) => ({
        url: getBackendApiUrl('places/search'),
        params,
      }),
      // Place names don't change minute to minute — reuse answers instead of paying Google again.
      keepUnusedDataFor: 30 * 60,
      transformResponse: (response: ApiDataResponse<PlaceSearchRecord[]>) =>
        (response.data ?? []).map((record) => ({
          id: record.placeId,
          label: record.mainText ?? record.description ?? '',
          description: record.secondaryText,
        })),
    }),
    getPlaceDetails: builder.query<PlaceDetails, string>({
      query: (placeId) => ({
        url: getBackendApiUrl(`places/${encodeURIComponent(placeId)}`),
      }),
      keepUnusedDataFor: 30 * 60,
      transformResponse: (response: ApiDataResponse<PlaceDetails>) =>
        response.data,
    }),
  }),
});

export const { useSearchPlacesQuery, useLazyGetPlaceDetailsQuery } = placesApi;
