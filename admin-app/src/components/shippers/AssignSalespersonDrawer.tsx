'use client';

import * as React from 'react';
import { toast } from 'sonner';

import {
  FormDrawer,
  InfoNote,
  LabeledDropdown,
} from '@/components/payables/PayablesForms';
import { FIELD_AGENT_TEAM } from '@/data/employees-data';
import { getApiErrorMessage } from '@/lib/api/getApiErrorMessage';
import {
  useAssignSalespersonMutation,
  useGetStaffQuery,
} from '@/store/api/organisationsApi';

// Picks the shipper's salesperson from the Sales team (salesperson or ASM). Shared by the
// Shippers master's "Assign" and the application review, where approval needs one.

export function AssignSalespersonDrawer({
  shipper,
  onClose,
  onAssigned,
}: {
  /** Null keeps the drawer closed. */
  shipper: { id: string; name: string; salesUserId?: string | null } | null;
  onClose: () => void;
  onAssigned?: (name: string) => void;
}) {
  const { data } = useGetStaffQuery(
    { team: FIELD_AGENT_TEAM, limit: 100 },
    { skip: !shipper }
  );
  const [assign, assigning] = useAssignSalespersonMutation();
  // What was picked in this opening; until then, whoever is on the account now.
  const [picked, setPicked] = React.useState<string | null>(null);
  const userId = picked ?? shipper?.salesUserId ?? '';
  const close = () => {
    setPicked(null);
    onClose();
  };

  const staff = data?.items ?? [];
  const options = staff.map((member) => ({
    value: member.id,
    label: member.fullName ?? member.id,
  }));

  async function save() {
    if (!shipper || !userId) return;
    try {
      await assign({ organizationId: shipper.id, userId }).unwrap();
      const name =
        staff.find((member) => member.id === userId)?.fullName ??
        'the salesperson';
      toast.success(`${name} is now the salesperson for ${shipper.name}`);
      onAssigned?.(name);
      close();
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  }

  return (
    <FormDrawer
      open={shipper !== null}
      title="Assign salesperson"
      subtitle={shipper?.name}
      submitLabel={assigning.isLoading ? 'Assigning…' : 'Assign salesperson'}
      canSubmit={
        Boolean(userId) &&
        userId !== shipper?.salesUserId &&
        !assigning.isLoading
      }
      onClose={close}
      onSubmit={save}
    >
      <LabeledDropdown
        className="sm:col-span-2"
        label="Salesperson"
        value={userId}
        placeholder={
          options.length ? 'Pick a salesperson' : 'No one on the Sales team yet'
        }
        options={options}
        onChange={setPicked}
      />
      <InfoNote>
        The salesperson owns this shipper&apos;s account. An application
        can&apos;t be approved without one. It replaces the owner of the
        referral code the shipper signed up with, if any.
      </InfoNote>
    </FormDrawer>
  );
}
