'use client';

import * as React from 'react';
import { Lock } from 'lucide-react';
import { toast } from 'sonner';

import {
  TrackingCancelButton,
  TrackingDrawer,
  TrackingField,
  TrackingPrimaryButton,
} from '@/components/tracking/ui/TrackingDrawer';
import {
  AT_DROP_OR_LATER,
  isDeliveredStatus,
  LOADED_OR_LATER,
} from '@/data/tracking-console';
import { getApiErrorMessage } from '@/lib/api/getApiErrorMessage';
import {
  useEditLoadDetailsMutation,
  useSetLoadUnloadingDetailsMutation,
} from '@/store/api/loadsmartOpsApi';
import type { EditLoadDetailsBody } from '@/types/loadsmart-ops';
import type { TrackingDrawerProps } from '@/types/components/tracking';
import {
  ALERT,
  INPUT_CLASSES,
  LAYOUT,
  SECTION_HEADING_CLASSES,
} from '@/data/console-ui';
import { cn } from '@/lib/utils';

// Backend windows: the pickup address until Loaded, the receiver until the truck reaches the
// drop, the drop address until delivered.
// No admin API changes these yet, so they show the load's values without editing.
const NO_API_HINT = "Can't be changed from Tracking yet.";

const digitsOf = (value: string) => value.replace(/\D/g, '').slice(-10);

// The rules for the fields this drawer can edit. A required field must be filled whether or not
// it changed, so an empty receiver or address can't be saved past.
const addressRule = (value: string, point: string) =>
  !value.trim()
    ? `Enter the ${point} address.`
    : value.trim().length < 5
      ? 'Enter the full address.'
      : undefined;
const nameRule = (value: string) =>
  !value.trim()
    ? "Enter the receiver's name."
    : value.trim().length < 2
      ? 'Enter the full name.'
      : !/^[\p{L} .'-]+$/u.test(value.trim())
        ? "Use letters only (spaces, . ' and - are fine)."
        : undefined;
const mobileRule = (value: string) =>
  !value
    ? "Enter the receiver's mobile number."
    : !/^[6-9]\d{9}$/.test(value)
      ? 'Enter a valid 10-digit mobile number starting with 6, 7, 8 or 9.'
      : undefined;

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <h3 className={cn(SECTION_HEADING_CLASSES, '!mt-[22px]')}>{children}</h3>
  );
}

/** Edit load: the truck, the driver, and each point's address and contact. */
export function EditLoadDrawer({ detail, open, onClose }: TrackingDrawerProps) {
  const { load } = detail;
  const status = load.rawStatus;
  const byId = (id: string) =>
    detail.contacts.find((contact) => contact.id === id);
  const driver = byId('driver');
  const loadingContact = byId('loading-point');
  const receiver = byId('unloading-point');

  const canPickup = !LOADED_OR_LATER.includes(status);
  const canReceiver = !AT_DROP_OR_LATER.includes(status);
  const canDrop = !isDeliveredStatus(status);

  const [pickupStreet, setPickupStreet] = React.useState(
    detail.pickupStreet.street
  );
  const [dropStreet, setDropStreet] = React.useState(detail.dropStreet.street);
  const [receiverName, setReceiverName] = React.useState(
    receiver && receiver.name !== '—' ? receiver.name : ''
  );
  const [receiverPhone, setReceiverPhone] = React.useState(
    receiver?.phone ? digitsOf(receiver.phone) : ''
  );
  const [submitted, setSubmitted] = React.useState(false);
  const [saveDetails, { isLoading: savingDetails }] =
    useEditLoadDetailsMutation();
  const [saveReceiver, { isLoading: savingReceiver }] =
    useSetLoadUnloadingDetailsMutation();
  const saving = savingDetails || savingReceiver;

  const pickupChanged =
    canPickup && pickupStreet.trim() !== detail.pickupStreet.street;
  const dropChanged = canDrop && dropStreet.trim() !== detail.dropStreet.street;
  const receiverChanged =
    canReceiver &&
    (receiverName.trim() !==
      (receiver && receiver.name !== '—' ? receiver.name : '') ||
      receiverPhone !== (receiver?.phone ? digitsOf(receiver.phone) : ''));

  // Only the fields still open for editing are checked; locked ones show the load's values.
  const errors = {
    pickup: canPickup ? addressRule(pickupStreet, 'loading point') : undefined,
    drop: canDrop ? addressRule(dropStreet, 'unloading point') : undefined,
    receiverName: canReceiver ? nameRule(receiverName) : undefined,
    receiverPhone: canReceiver ? mobileRule(receiverPhone) : undefined,
  };
  const show = (key: keyof typeof errors) =>
    submitted ? errors[key] : undefined;

  const handleSave = async () => {
    setSubmitted(true);
    if (Object.values(errors).some(Boolean)) return;
    if (!pickupChanged && !dropChanged && !receiverChanged) {
      onClose();
      return;
    }
    const body: EditLoadDetailsBody = {
      ...(pickupChanged
        ? { pickupArea: { addressLine1: pickupStreet.trim() } }
        : {}),
      ...(dropChanged ? { dropArea: { addressLine1: dropStreet.trim() } } : {}),
    };
    try {
      if (pickupChanged || dropChanged) {
        await saveDetails({ loadId: load.id, body }).unwrap();
      }
      if (receiverChanged) {
        await saveReceiver({
          loadId: load.id,
          body: {
            receiverName: receiverName.trim(),
            receiverPhone,
          },
        }).unwrap();
      }
      toast.success('Load updated', {
        description: `Changes saved on ${load.loadNo}.`,
      });
      onClose();
    } catch (error) {
      toast.error("Couldn't save the changes", {
        description: getApiErrorMessage(error),
      });
    }
  };

  const readOnly = cn(
    INPUT_CLASSES,
    'cursor-not-allowed bg-slate-100 text-[#5C6779]'
  );

  return (
    <TrackingDrawer
      open={open}
      onClose={onClose}
      title="Edit load"
      subtitle={detail.elrNumber ?? load.loadNo}
      footer={
        <>
          <TrackingCancelButton onClick={onClose} />
          <TrackingPrimaryButton onClick={handleSave} disabled={saving}>
            {saving ? 'Saving…' : 'Save changes'}
          </TrackingPrimaryButton>
        </>
      }
    >
      <div className={LAYOUT.twoColumns}>
        <TrackingField id="edit-truck" label="Truck number" hint={NO_API_HINT}>
          <input
            id="edit-truck"
            value={load.vehicleNo !== '—' ? load.vehicleNo : ''}
            readOnly
            disabled
            className={readOnly}
          />
        </TrackingField>
        <TrackingField
          id="edit-driver-mobile"
          label="Driver mobile"
          hint={NO_API_HINT}
        >
          <input
            id="edit-driver-mobile"
            value={driver?.phone ?? ''}
            readOnly
            disabled
            className={readOnly}
          />
        </TrackingField>
      </div>
      <TrackingField id="edit-driver-name" label="Driver name">
        <input
          id="edit-driver-name"
          value={driver && driver.name !== '—' ? driver.name : ''}
          readOnly
          disabled
          className={readOnly}
        />
      </TrackingField>

      <SectionLabel>Loading point</SectionLabel>
      <TrackingField
        id="edit-pickup-address"
        label="Address"
        required={canPickup}
        hint={
          canPickup
            ? detail.pickupStreet.rest || undefined
            : "Can't change once the truck is loaded."
        }
        error={show('pickup')}
      >
        <input
          id="edit-pickup-address"
          value={pickupStreet}
          onChange={(event) => setPickupStreet(event.target.value)}
          disabled={!canPickup}
          maxLength={255}
          aria-invalid={Boolean(show('pickup'))}
          className={canPickup ? INPUT_CLASSES : readOnly}
        />
      </TrackingField>
      <div className={LAYOUT.twoColumns}>
        <TrackingField id="edit-pickup-name" label="Contact name">
          <input
            id="edit-pickup-name"
            value={
              loadingContact && loadingContact.name !== '—'
                ? loadingContact.name
                : ''
            }
            readOnly
            disabled
            className={readOnly}
          />
        </TrackingField>
        <TrackingField
          id="edit-pickup-phone"
          label="Contact number"
          hint={NO_API_HINT}
        >
          <input
            id="edit-pickup-phone"
            value={loadingContact?.phone ?? ''}
            readOnly
            disabled
            className={readOnly}
          />
        </TrackingField>
      </div>

      <SectionLabel>Unloading point</SectionLabel>
      <TrackingField
        id="edit-drop-address"
        label="Address"
        required={canDrop}
        hint={
          canDrop
            ? detail.dropStreet.rest || undefined
            : "Can't change once the load is delivered."
        }
        error={show('drop')}
      >
        <input
          id="edit-drop-address"
          value={dropStreet}
          onChange={(event) => setDropStreet(event.target.value)}
          disabled={!canDrop}
          maxLength={255}
          aria-invalid={Boolean(show('drop'))}
          className={canDrop ? INPUT_CLASSES : readOnly}
        />
      </TrackingField>
      <div className={LAYOUT.twoColumns}>
        <TrackingField
          id="edit-drop-name"
          label="Contact name"
          required={canReceiver}
          error={show('receiverName')}
        >
          <input
            id="edit-drop-name"
            value={receiverName}
            onChange={(event) => setReceiverName(event.target.value)}
            disabled={!canReceiver}
            maxLength={150}
            aria-invalid={Boolean(show('receiverName'))}
            className={canReceiver ? INPUT_CLASSES : readOnly}
          />
        </TrackingField>
        <TrackingField
          id="edit-drop-phone"
          label="Contact number"
          required={canReceiver}
          hint={
            canReceiver
              ? undefined
              : "Can't change once the truck is at the drop."
          }
          error={show('receiverPhone')}
        >
          <input
            id="edit-drop-phone"
            type="tel"
            inputMode="numeric"
            value={receiverPhone}
            onChange={(event) =>
              setReceiverPhone(
                event.target.value.replace(/\D/g, '').slice(0, 10)
              )
            }
            disabled={!canReceiver}
            aria-invalid={Boolean(show('receiverPhone'))}
            className={canReceiver ? INPUT_CLASSES : readOnly}
          />
        </TrackingField>
      </div>

      <div
        className={cn(ALERT.base, ALERT.blue, '!mt-[20px] !mr-0 !mb-0 !ml-0')}
      >
        <Lock />
        <p>
          Rate, route, dates and truck requirement can&apos;t be changed by
          Tracking.
        </p>
      </div>
    </TrackingDrawer>
  );
}
