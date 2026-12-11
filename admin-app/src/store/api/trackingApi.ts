import { API_BASE_URL } from '@/lib/api/apiBaseUrl';
import { baseApi } from '@/store/api/baseApi';
import type {
  TrackingEvent,
  TrackingTrack,
  TrackingTrackParams,
  TrackingTrip,
  TrackingTripFastag,
} from '@/types/tracking-map-api';

// loadsmart-tracking runs separately from the main API. Its paths are made absolute so RTK Query
// skips the main base URL but still goes through baseApi's auth/401-refresh handling. With
// NEXT_PUBLIC_TRACKING_API_URL unset they fall back to the main API — same convention the shipper
// frontend uses for this same service.
const TRACKING_API_BASE_URL = (
  process.env.NEXT_PUBLIC_TRACKING_API_URL?.trim() || API_BASE_URL
).replace(/\/$/, '');

const trackingUrl = (path: string) => `${TRACKING_API_BASE_URL}${path}`;

// Every tracking success body is `{ data: ... }`.
interface TrackingEnvelope<T> {
  data: T;
}

const unwrap = <T>(response: TrackingEnvelope<T>) => response.data;

/** List bodies are either a bare array or wrapped under one key (e.g. `{ events }`). */
function unwrapList<T>(key: string) {
  return (response: TrackingEnvelope<T[] | Record<string, T[]>>) => {
    const data = response.data;
    return Array.isArray(data) ? data : (data?.[key] ?? []);
  };
}

export const trackingApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getTrackingTrip: builder.query<TrackingTrip, string>({
      query: (tripId) => ({
        url: trackingUrl(`/trips/${tripId}`),
        method: 'GET',
      }),
      transformResponse: unwrap<TrackingTrip>,
    }),
    getTrackingTripTrack: builder.query<TrackingTrack, TrackingTrackParams>({
      query: ({ tripId, ...params }) => ({
        url: trackingUrl(`/trips/${tripId}/track`),
        method: 'GET',
        params,
      }),
      transformResponse: unwrap<TrackingTrack>,
    }),
    // Halt / over-speeding / deviation / night-driving / FASTag-toll rule episodes.
    getTrackingTripEvents: builder.query<TrackingEvent[], string>({
      query: (tripId) => ({
        url: trackingUrl(`/trips/${tripId}/events`),
        method: 'GET',
      }),
      transformResponse: unwrapList<TrackingEvent>('events'),
    }),
    getTrackingTripFastag: builder.query<TrackingTripFastag, string>({
      query: (tripId) => ({
        url: trackingUrl(`/trips/${tripId}/fastag`),
        method: 'GET',
      }),
      transformResponse: unwrap<TrackingTripFastag>,
    }),
  }),
});

export const {
  useGetTrackingTripQuery,
  useGetTrackingTripTrackQuery,
  useGetTrackingTripEventsQuery,
  useGetTrackingTripFastagQuery,
} = trackingApi;
