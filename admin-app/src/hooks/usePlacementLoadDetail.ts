import * as React from 'react';
import { toast } from 'sonner';

import { LOAD_POLL_MS } from '@/data/placement-v2-content';
import { getApiErrorMessage } from '@/lib/api/getApiErrorMessage';
import { mapPlacementLoad } from '@/lib/loadsmart-ops/mapPlacement';
import {
  useConfirmLoadMemoMutation,
  useGetPlacementLoadQuery,
  useNameLoadDriverMutation,
  useRerunPlacementChecksMutation,
  useUpdateDriverDocumentsMutation,
  useVerifyDriverManuallyMutation,
  useVerifyTruckManuallyMutation,
} from '@/store/api/loadsmartOpsApi';
import type {
  ManualDriverCheckBody,
  ManualTruckCheckBody,
  NameDriverBody,
  NameDriverResponse,
  UpdateDriverDocumentsBody,
} from '@/types/loadsmart-ops';

/**
 * The truck, driver and memo side of a placement load (`GET placement/loads/:id`): what the Truck
 * and driver and Load memo tabs show, and the driver / verification / memo actions their drawers
 * run. Bidding lives on the v2 endpoints (placementApi), not here.
 */
export function usePlacementLoadDetail(sourcingId: string) {
  const pageQuery = useGetPlacementLoadQuery(sourcingId, {
    skip: !sourcingId,
    pollingInterval: LOAD_POLL_MS,
    skipPollingIfUnfocused: true,
  });

  const [nameLoadDriver] = useNameLoadDriverMutation();
  const [updateDriverDocs] = useUpdateDriverDocumentsMutation();
  const [rerunPlacementChecks] = useRerunPlacementChecksMutation();
  const [verifyTruckManually] = useVerifyTruckManuallyMutation();
  const [verifyDriverManually] = useVerifyDriverManuallyMutation();
  const [confirmLoadMemo] = useConfirmLoadMemoMutation();

  const load = React.useMemo(
    () =>
      pageQuery.data ? mapPlacementLoad(pageQuery.data, [], []) : undefined,
    [pageQuery.data]
  );
  const loadId = load?.loadId;

  /** Runs a mutation, toasts the outcome, and re-throws on failure so the caller (a drawer) can
   *  keep itself open instead of closing over a rejected request. */
  const run = React.useCallback(
    async <T>(
      promise: Promise<T>,
      successMessage: string,
      failureMessage: string
    ): Promise<T> => {
      try {
        const result = await promise;
        toast.success(successMessage);
        return result;
      } catch (error) {
        toast.error(failureMessage, { description: getApiErrorMessage(error) });
        throw error;
      }
    },
    []
  );

  /** Tells Placement what the VAHAN and Sarathi checks answered. */
  const checked = React.useCallback(
    async (
      promise: Promise<NameDriverResponse>,
      saved: string,
      failureMessage: string
    ) => {
      try {
        const result = await promise;
        if (result?.memo) {
          toast.success(
            `${saved} Both checks passed — the load memo has gone to the shipper.`
          );
        } else if (result?.checks?.blockers?.length) {
          toast.warning(`${saved} The memo is on hold.`, {
            description: result.checks.blockers.join(' · '),
          });
        } else {
          toast.success(saved);
        }
        return result;
      } catch (error) {
        toast.error(failureMessage, { description: getApiErrorMessage(error) });
        throw error;
      }
    },
    []
  );

  const actions = React.useMemo(
    () => ({
      /** Saves the truck and driver; VAHAN and Sarathi run as part of it, and the memo goes out
       *  by itself once both pass. */
      nameDriver: (body: NameDriverBody) =>
        checked(
          nameLoadDriver({ loadId: loadId!, sourcingId, body }).unwrap(),
          'Truck and driver saved.',
          'Could not save the truck and driver'
        ),

      /** Replaces / adds the licence photos or RC copy; they go into the next memo. */
      updateDriverDocuments: (body: UpdateDriverDocumentsBody) =>
        run(
          updateDriverDocs({ loadId: loadId!, sourcingId, body }).unwrap(),
          'Document updated.',
          'Could not update the document'
        ),

      rerunChecks: () =>
        checked(
          rerunPlacementChecks({ loadId: loadId!, sourcingId }).unwrap(),
          'Checks re-run.',
          'Could not re-run the checks'
        ),

      /** "Verified by hand" when Vahan is down or has no record. */
      verifyTruckManually: (body: ManualTruckCheckBody) =>
        checked(
          verifyTruckManually({ loadId: loadId!, sourcingId, body }).unwrap(),
          'Truck verified by hand.',
          'Could not verify the truck'
        ),

      /** "Verified by hand" when Sarathi is down or has no record. */
      verifyDriverManually: (body: ManualDriverCheckBody) =>
        checked(
          verifyDriverManually({ loadId: loadId!, sourcingId, body }).unwrap(),
          'Licence verified by hand.',
          'Could not verify the licence'
        ),

      /** "Mark confirmed by shipper" — needs a shipper call logged since the memo went out. */
      confirmMemo: () =>
        run(
          confirmLoadMemo({ loadId: loadId!, sourcingId }).unwrap(),
          'Memo confirmed — the shipper accepted it on a call.',
          'Could not confirm the memo'
        ),
    }),
    [
      run,
      checked,
      sourcingId,
      loadId,
      nameLoadDriver,
      updateDriverDocs,
      rerunPlacementChecks,
      verifyTruckManually,
      verifyDriverManually,
      confirmLoadMemo,
    ]
  );

  return {
    load,
    isLoading: pageQuery.isLoading,
    isError: pageQuery.isError,
    error: pageQuery.error,
    actions,
  };
}
