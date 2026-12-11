'use client';

import * as React from 'react';

import {
  CITY_SEARCH_DEBOUNCE_MS,
  getIndianCityOptions,
  MIN_CITY_SEARCH_LENGTH,
} from '@/data/common/indian-locations';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useSearchPlacesQuery } from '@/store/api/placesApi';
import type { CommonSearchableSelectOption } from '@/types/components/admin';

const normalizeQuery = (query: string) =>
  query.trim().replace(/\s+/g, ' ').toLowerCase();

/**
 * City options for the selected state, the same way the V2 frontend's address form does it:
 * the built-in major cities, filtered by what's typed — and from 3 letters on, a Google city
 * search ("<query>, <state>") narrowed to results inside that state, so City stays pick-only.
 * The picked city stays listed so the field still shows it while searching.
 */
export function useStateCitySearch(state: string, selectedCity: string) {
  const [query, setQuery] = React.useState('');
  const normalizedQuery = normalizeQuery(query);
  const debouncedQuery = useDebouncedValue(
    normalizedQuery,
    CITY_SEARCH_DEBOUNCE_MS
  );
  const isSearchable =
    Boolean(state) && normalizedQuery.length >= MIN_CITY_SEARCH_LENGTH;
  const searchReady =
    isSearchable && debouncedQuery.length >= MIN_CITY_SEARCH_LENGTH;

  const { data: results, isFetching } = useSearchPlacesQuery(
    { q: `${debouncedQuery}, ${state}`, type: 'city' },
    { skip: !searchReady }
  );

  const builtInCities = getIndianCityOptions(state);
  let options: CommonSearchableSelectOption[];
  if (isSearchable) {
    // The secondary text ("Uttar Pradesh, India") is checked so other states never show.
    const stateName = state.toLowerCase();
    const inState = [
      ...new Set(
        (searchReady ? (results ?? []) : [])
          .filter((result) =>
            result.description?.toLowerCase().includes(stateName)
          )
          .map((result) => result.label)
          .filter(Boolean)
      ),
    ];
    options = inState.map((city) => ({ value: city, label: city }));
  } else {
    options = builtInCities.filter((option) =>
      option.label.toLowerCase().includes(normalizedQuery)
    );
  }
  if (
    selectedCity &&
    !options.some((option) => option.value === selectedCity)
  ) {
    options = [{ value: selectedCity, label: selectedCity }, ...options];
  }

  return {
    options,
    onSearchChange: setQuery,
    // Still waiting for the pause after typing, or for Google.
    loading: isSearchable && (isFetching || normalizedQuery !== debouncedQuery),
  };
}
