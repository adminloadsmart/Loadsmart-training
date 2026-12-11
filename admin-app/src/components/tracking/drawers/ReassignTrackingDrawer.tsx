'use client';

import * as React from 'react';
import { toast } from 'sonner';

import {
  TrackingCancelButton,
  TrackingDrawer,
  TrackingField,
  TrackingPrimaryButton,
} from '@/components/tracking/ui/TrackingDrawer';
import { getApiErrorMessage } from '@/lib/api/getApiErrorMessage';
import { useReassignTrackingLoadMutation } from '@/store/api/loadsmartOpsApi';
import { useGetStaffQuery } from '@/store/api/organisationsApi';
import { INPUT_CLASSES } from '@/data/console-ui';

/** Reassign: hand the load to another Tracking member (the owner or Super Admin). */
export function ReassignTrackingDrawer({
  loadId,
  reference,
  currentOwnerId,
  onClose,
}: {
  loadId: string;
  reference: string;
  currentOwnerId: string | null;
  onClose: () => void;
}) {
  const staff = useGetStaffQuery({
    team: 'ls_tracking',
    status: 'active',
    limit: 100,
  });
  const [ownerId, setOwnerId] = React.useState('');
  const [submitted, setSubmitted] = React.useState(false);
  const [reassign, { isLoading }] = useReassignTrackingLoadMutation();

  const options = (staff.data?.items ?? []).filter(
    (member) => member.id !== currentOwnerId
  );
  const error =
    submitted && !ownerId ? 'Choose who takes the load.' : undefined;

  const handleSave = async () => {
    setSubmitted(true);
    if (!ownerId) return;
    try {
      await reassign({ loadId, ownerId }).unwrap();
      const name = options.find((member) => member.id === ownerId)?.fullName;
      toast.success(`${reference} reassigned`, {
        description: name ? `${name} has the load now.` : undefined,
      });
      onClose();
    } catch (saveError) {
      toast.error('Could not reassign the load', {
        description: getApiErrorMessage(saveError),
      });
    }
  };

  return (
    <TrackingDrawer
      open
      onClose={onClose}
      title="Reassign load"
      subtitle={`${reference} · moves to the chosen member's My loads`}
      footer={
        <>
          <TrackingCancelButton onClick={onClose} />
          <TrackingPrimaryButton onClick={handleSave} disabled={isLoading}>
            {isLoading ? 'Reassigning…' : 'Reassign'}
          </TrackingPrimaryButton>
        </>
      }
    >
      <TrackingField
        id="reassign-owner"
        label="Tracking member"
        required
        error={
          error ?? (staff.isError ? getApiErrorMessage(staff.error) : undefined)
        }
      >
        <select
          id="reassign-owner"
          value={ownerId}
          disabled={staff.isLoading}
          onChange={(event) => setOwnerId(event.target.value)}
          className={INPUT_CLASSES}
        >
          <option value="">
            {staff.isLoading ? 'Loading the team…' : 'Choose a member'}
          </option>
          {options.map((member) => (
            <option key={member.id} value={member.id}>
              {member.fullName}
              {member.employeeId ? ` · ${member.employeeId}` : ''}
            </option>
          ))}
        </select>
      </TrackingField>
    </TrackingDrawer>
  );
}
