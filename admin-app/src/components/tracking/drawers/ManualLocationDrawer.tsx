'use client';

import * as React from 'react';
import { Loader2, MapPin } from 'lucide-react';
import { toast } from 'sonner';

import {
  TrackingCancelButton,
  TrackingDrawer,
  TrackingField,
  TrackingPrimaryButton,
} from '@/components/tracking/ui/TrackingDrawer';
import { TO_DROP_STATUSES } from '@/data/tracking-console';
import { getApiErrorMessage } from '@/lib/api/getApiErrorMessage';
import {
  useSetTrackingEtaMutation,
  useSetTrackingLocationMutation,
} from '@/store/api/loadsmartOpsApi';
import { useSearchPlacesQuery } from '@/store/api/placesApi';
import type { PlaceSearchResult } from '@/types/places';
import type { TrackingDrawerProps } from '@/types/components/tracking';
import {
  INPUT_CLASSES,
  LAYOUT,
  SECTION_HEADING_CLASSES,
  SUGGESTIONS,
  TEXT,
} from '@/data/console-ui';

/** How far ahead an ETA may be set. */
const ETA_MAX_DAYS = 30;

/** Debounces a value so the place search isn't sent on every key. */
function useDebounced(value: string, delay = 300) {
  const [debounced, setDebounced] = React.useState(value);
  React.useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delay);
    return () => window.clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

/**
 * Update location and ETA — from a driver call or a toll receipt. The place is picked from a
 * Google Places search; the server looks up its point and saves it on the load for the shipper's
 * map. The ETA (to the loading or the unloading point) is saved on its own, when it changes.
 */
export function ManualLocationDrawer({
  detail,
  open,
  onClose,
}: TrackingDrawerProps) {
  const toDrop = TO_DROP_STATUSES.includes(detail.load.rawStatus);
  const [initialDate, initialTime] = (detail.dropEta || '').split('T');
  const [query, setQuery] = React.useState('');
  const [place, setPlace] = React.useState<PlaceSearchResult | null>(null);
  const [listOpen, setListOpen] = React.useState(false);
  const [etaDate, setEtaDate] = React.useState(initialDate ?? '');
  const [etaTime, setEtaTime] = React.useState(initialTime?.slice(0, 5) ?? '');
  const [submitted, setSubmitted] = React.useState(false);
  // Checked against the clock on Save (not while rendering); cleared when the ETA changes.
  const [etaRange, setEtaRange] = React.useState<'past' | 'far' | null>(null);

  const search = useDebounced(query.trim());
  const { data: results = [], isFetching } = useSearchPlacesQuery(
    { q: search },
    { skip: search.length < 3 || Boolean(place) }
  );
  const [saveLocation, { isLoading: savingLocation }] =
    useSetTrackingLocationMutation();
  const [saveEta, { isLoading: savingEta }] = useSetTrackingEtaMutation();
  const isSaving = savingLocation || savingEta;

  const etaAt = etaDate && etaTime ? new Date(`${etaDate}T${etaTime}`) : null;
  const etaValid = Boolean(etaAt) && !Number.isNaN(etaAt!.getTime());
  const etaChanged =
    etaDate !== (initialDate ?? '') ||
    etaTime !== (initialTime?.slice(0, 5) ?? '');
  const sendEta = etaValid && etaChanged;

  // A typed place is only saved once picked from the list, so a half-typed one is an error
  // even when the ETA is being saved.
  const placeRule =
    query.trim() && !place
      ? 'Pick a place from the list, or clear the box.'
      : !place && !sendEta
        ? 'Search the place, or change the ETA.'
        : undefined;
  const dateRule = !etaDate
    ? etaTime
      ? 'Enter the date.'
      : undefined
    : etaTime && !etaValid
      ? 'Enter a valid date and time.'
      : etaRange === 'past'
        ? 'The ETA must be later than now.'
        : etaRange === 'far'
          ? `The ETA can't be more than ${ETA_MAX_DAYS} days ahead.`
          : undefined;
  const timeRule = etaDate && !etaTime ? 'Enter the time.' : undefined;
  const placeError = submitted ? placeRule : undefined;
  const dateError = submitted ? dateRule : undefined;
  const timeError = submitted ? timeRule : undefined;
  const changeEta = (set: (value: string) => void) => (value: string) => {
    set(value);
    setEtaRange(null);
  };

  const pick = (result: PlaceSearchResult) => {
    setPlace(result);
    setQuery([result.label, result.description].filter(Boolean).join(', '));
    setListOpen(false);
  };

  const handleSave = async () => {
    setSubmitted(true);
    const range =
      sendEta && etaAt
        ? etaAt.getTime() <= Date.now()
          ? 'past'
          : etaAt.getTime() - Date.now() > ETA_MAX_DAYS * 86_400_000
            ? 'far'
            : null
        : null;
    setEtaRange(range);
    if (placeRule || dateRule || timeRule || range) return;
    const loadId = detail.load.id;
    try {
      if (place) await saveLocation({ loadId, placeId: place.id }).unwrap();
      if (sendEta && etaAt) {
        await saveEta({
          loadId,
          etaAt: etaAt.toISOString(),
          target: toDrop ? 'unloading' : 'loading',
        }).unwrap();
      }
      toast.success(
        place && sendEta
          ? 'Location and ETA saved. The shipper portal shows the new ETA'
          : place
            ? `Location saved. ${detail.load.loadNo} is now at ${place.label}`
            : 'ETA saved. The shipper portal shows the new ETA'
      );
      onClose();
    } catch (error) {
      toast.error('Could not save', {
        description: getApiErrorMessage(error),
      });
    }
  };

  const showList = listOpen && !place && search.length >= 3;

  return (
    <TrackingDrawer
      open={open}
      onClose={onClose}
      title="Update location and ETA"
      subtitle={`${detail.elrNumber ?? detail.load.loadNo} · from a driver call or toll receipt`}
      footer={
        <>
          <TrackingCancelButton onClick={onClose} />
          <TrackingPrimaryButton onClick={handleSave} disabled={isSaving}>
            {isSaving ? 'Saving…' : 'Save'}
          </TrackingPrimaryButton>
        </>
      }
    >
      <TrackingField
        id="location-place"
        label="Current location"
        hint={
          placeError
            ? undefined
            : "Type at least 3 letters and pick a place from the Google list. Its point is plotted on the shipper's app."
        }
        error={placeError}
      >
        <div className={SUGGESTIONS.wrap}>
          <input
            id="location-place"
            type="text"
            role="combobox"
            aria-expanded={showList}
            aria-controls="location-place-list"
            aria-autocomplete="list"
            autoComplete="off"
            value={query}
            placeholder="Search a place on Google Maps"
            onChange={(event) => {
              setQuery(event.target.value);
              setPlace(null);
              setListOpen(true);
            }}
            onFocus={() => setListOpen(true)}
            onBlur={() => window.setTimeout(() => setListOpen(false), 150)}
            aria-invalid={Boolean(placeError)}
            className={INPUT_CLASSES}
          />
          {showList ? (
            <ul
              id="location-place-list"
              role="listbox"
              className={SUGGESTIONS.list}
            >
              {isFetching && !results.length ? (
                <li className={SUGGESTIONS.empty}>
                  <Loader2 className="animate-spin" />
                  Searching…
                </li>
              ) : results.length ? (
                results.map((result) => (
                  <li
                    key={result.id}
                    role="option"
                    aria-selected={false}
                    tabIndex={-1}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => pick(result)}
                  >
                    <MapPin />
                    <span>
                      {result.label}
                      {result.description ? (
                        <span className={TEXT.sub}> {result.description}</span>
                      ) : null}
                    </span>
                  </li>
                ))
              ) : (
                <li className={SUGGESTIONS.empty}>
                  No places found. Try a town, toll plaza or PIN code.
                </li>
              )}
            </ul>
          ) : null}
        </div>
      </TrackingField>

      <h3 className={SECTION_HEADING_CLASSES}>
        {toDrop ? 'ETA to the unloading point' : 'ETA to the loading point'}
      </h3>
      <div className={LAYOUT.twoColumns}>
        <TrackingField id="location-eta-date" label="Date" error={dateError}>
          <input
            id="location-eta-date"
            type="date"
            value={etaDate}
            onChange={(event) => changeEta(setEtaDate)(event.target.value)}
            aria-invalid={Boolean(dateError)}
            className={INPUT_CLASSES}
          />
        </TrackingField>
        <TrackingField id="location-eta-time" label="Time" error={timeError}>
          <input
            id="location-eta-time"
            type="time"
            value={etaTime}
            onChange={(event) => changeEta(setEtaTime)(event.target.value)}
            aria-invalid={Boolean(timeError)}
            className={INPUT_CLASSES}
          />
        </TrackingField>
      </div>
      <p className="!mt-[12px] !mr-0 !mb-0 !ml-0">
        Shows on the shipper portal. It is recalculated once the truck is moving
        on GPS or SIM.
        {detail.pickupWindow && detail.pickupWindow !== '—'
          ? ` Reporting time is ${detail.pickupWindow}.`
          : ''}
      </p>
    </TrackingDrawer>
  );
}
