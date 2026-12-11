// GET /places/search — the backend's Google Places proxy (the same one the V2 frontend uses).
export type PlaceSearchRecord = {
  placeId: string;
  description?: string;
  mainText?: string;
  secondaryText?: string;
};

export type PlaceSearchResult = {
  id: string;
  // e.g. "Rampur"
  label: string;
  // e.g. "Uttar Pradesh, India"
  description?: string;
};

// GET /places/:placeId — the picked place's point and address parts.
export type PlaceDetails = {
  placeId: string;
  name: string | null;
  formattedAddress: string | null;
  lat: number | null;
  lng: number | null;
  city: string | null;
  state: string | null;
  pinCode: string | null;
};

export type PlaceSearchQueryArgs = {
  q: string;
  // Limits suggestions to cities/towns.
  type?: 'city';
};
