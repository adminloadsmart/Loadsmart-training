'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';

import { CommonButton } from '@/components/admin/ui/CommonButton';
import { CommonChoiceCards } from '@/components/admin/ui/CommonChoiceCards';
import { CommonEmptyState } from '@/components/admin/ui/CommonDataTable';
import { CommonFormField } from '@/components/admin/ui/CommonFormField';
import { CommonInputText } from '@/components/admin/ui/CommonInputText';
import { CommonLoadingState } from '@/components/admin/ui/CommonLoadingState';
import { CommonSectionCard } from '@/components/admin/ui/CommonSectionCard';
import { Pip } from '@/components/admin/ui/Pip';
import { EditLoadReviewCard } from '@/components/tracking/edit/EditLoadReviewCard';
import {
  EDIT_LOAD_COPY,
  EDIT_LOAD_FIELD_LABELS,
  EDIT_LOAD_ROUTE_FIELDS,
  EDIT_LOAD_SAVABLE_FIELDS,
  EDIT_LOAD_UNLOCKED_AFTER_ACCEPT,
} from '@/data/tracking-detail';
import {
  EDIT_LOAD_TRUCK_OPTIONS,
  RECEIVER_MOBILE_REGEX,
} from '@/data/tracking-ui';
import { getApiErrorMessage } from '@/lib/api/getApiErrorMessage';
import { getOrderedRevealMotion } from '@/lib/animations';
import {
  canEditPickupTime,
  canEditReceiver,
  changedEditFields,
  editLoadValuesFrom,
  isEditLocked,
  isHalfHourSlot,
} from '@/lib/loadsmart-ops/mapEditLoad';
import {
  useGetAllLoadQuery,
  useEditLoadDetailsMutation,
  useSetLoadUnloadingDetailsMutation,
} from '@/store/api/loadsmartOpsApi';
import type { EditLoadDetailsBody } from '@/types/loadsmart-ops';
import type {
  EditLoadField,
  EditLoadFormProps,
  EditLoadScreenProps,
  EditLoadValues,
} from '@/types/components/tracking';

export function EditLoadScreen({ loadId }: EditLoadScreenProps) {
  const { data: panel, isLoading, isError, error } = useGetAllLoadQuery(loadId);

  if (!panel) {
    return (
      <CommonLoadingState isLoading={isLoading} label="Loading load">
        <CommonEmptyState
          title="Load not found"
          description={
            isError
              ? getApiErrorMessage(error)
              : 'It may have been closed or moved off the tracking desk.'
          }
        />
      </CommonLoadingState>
    );
  }

  // Keyed by load so the form re-initialises when the user switches loads.
  return <EditLoadForm key={panel.load.id} panel={panel} />;
}

function EditLoadForm({ panel }: EditLoadFormProps) {
  const router = useRouter();
  const loadId = panel.load.id;
  const detailHref = `/tracking/${loadId}`;
  const initial = React.useMemo(() => editLoadValuesFrom(panel), [panel]);
  const [values, setValues] = React.useState<EditLoadValues>(initial);
  // "Preview: load with bids" — shows the locked layout without touching data.
  const [previewLocked, setPreviewLocked] = React.useState(false);
  const [submitted, setSubmitted] = React.useState(false);
  const [saveUnloading, { isLoading: savingReceiver }] =
    useSetLoadUnloadingDetailsMutation();
  const [saveDetails, { isLoading: savingDetails }] =
    useEditLoadDetailsMutation();
  const saving = savingReceiver || savingDetails;

  const locked = isEditLocked(panel) || previewLocked;
  const receiverOpen = canEditReceiver(panel);
  const changed = changedEditFields(initial, values);

  const isDisabled = (key: EditLoadField) => {
    if (key === 'receiverName' || key === 'receiverPhone') return !receiverOpen;
    if (key === 'pickupAt') return !canEditPickupTime(panel);
    return locked && !EDIT_LOAD_UNLOCKED_AFTER_ACCEPT.has(key);
  };

  const set = <K extends EditLoadField>(key: K, value: EditLoadValues[K]) =>
    setValues((current) => ({ ...current, [key]: value }));

  const receiverChanged =
    changed.includes('receiverName') || changed.includes('receiverPhone');
  const receiverErrors = {
    receiverName:
      receiverChanged && !values.receiverName.trim()
        ? 'Add the receiver name'
        : undefined,
    receiverPhone:
      receiverChanged && !RECEIVER_MOBILE_REGEX.test(values.receiverPhone)
        ? 'Enter a 10-digit mobile number'
        : undefined,
  };
  const pickupAtError =
    changed.includes('pickupAt') && values.pickupAt
      ? isHalfHourSlot(values.pickupAt)
        ? undefined
        : 'Pickup time must be on the hour or half hour'
      : undefined;
  const showError = (key: keyof typeof receiverErrors) =>
    submitted ? receiverErrors[key] : undefined;

  const handleSave = async () => {
    setSubmitted(true);
    if (receiverErrors.receiverName || receiverErrors.receiverPhone) return;
    if (pickupAtError) return;
    const notSaved = changed.filter(
      (key) => !EDIT_LOAD_SAVABLE_FIELDS.has(key)
    );
    const details: EditLoadDetailsBody = {
      ...(changed.includes('pickupAt') && values.pickupAt
        ? { pickupAt: new Date(values.pickupAt).toISOString() }
        : {}),
      ...(changed.includes('pickupArea') && values.pickupArea.trim()
        ? { pickupArea: { areaLocality: values.pickupArea.trim() } }
        : {}),
      ...(changed.includes('dropArea') && values.dropArea.trim()
        ? { dropArea: { areaLocality: values.dropArea.trim() } }
        : {}),
    };
    try {
      if (Object.keys(details).length) {
        await saveDetails({ loadId, body: details }).unwrap();
      }
      if (receiverChanged) {
        await saveUnloading({
          loadId,
          body: {
            receiverName: values.receiverName.trim(),
            receiverPhone: values.receiverPhone,
          },
        }).unwrap();
      }
      const savedSomething = Object.keys(details).length > 0 || receiverChanged;
      if (!savedSomething) {
        toast.info("Changes can't be saved yet", {
          description:
            'City, delivery date and truck changes have no admin API yet. Nothing was sent.',
        });
        return;
      }
      if (notSaved.length) {
        toast.info('Changes saved', {
          description: `${notSaved.length} other field(s) can't be saved yet — city, delivery date and truck changes have no admin API.`,
        });
      } else {
        toast.success('Load updated', {
          description: `Changes saved on ${panel.load.code}.`,
        });
      }
      router.push(detailHref);
    } catch (saveError) {
      toast.error("Couldn't save the changes", {
        description: getApiErrorMessage(saveError),
      });
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <CommonButton
          asChild
          variant="ghost"
          size="sm"
          className="px-2 text-primary hover:text-primary"
          label={
            <Link href={detailHref}>
              <ArrowLeft className="size-4" />
              {EDIT_LOAD_COPY.back}
            </Link>
          }
        />
        <span aria-hidden="true" className="h-4 w-px bg-border" />
        <h3 className="font-poppins text-[17px] font-bold">
          Edit load · {panel.load.code}
        </h3>
        {panel.load.route === 'loadsmart' ? (
          <Pip
            label={EDIT_LOAD_COPY.flow}
            tone="blue"
            dot={false}
            highContrast
            className="px-2.5 py-1 text-[11px]"
          />
        ) : null}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="flex min-w-0 flex-col gap-4">
          <motion.div
            {...getOrderedRevealMotion(0)}
            className="flex flex-wrap items-center gap-3 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3"
          >
            <p className="min-w-0 flex-1 text-[12.5px] text-foreground">
              {locked ? EDIT_LOAD_COPY.locked : EDIT_LOAD_COPY.open}
            </p>
            {isEditLocked(panel) ? null : (
              <CommonButton
                label={
                  previewLocked
                    ? EDIT_LOAD_COPY.previewOpen
                    : EDIT_LOAD_COPY.previewLocked
                }
                variant="outline"
                size="xs"
                className="bg-card"
                onClick={() => setPreviewLocked((current) => !current)}
              />
            )}
          </motion.div>

          <motion.div {...getOrderedRevealMotion(1)}>
            <CommonSectionCard
              title="Route"
              description="Where the load starts, ends, and when."
              bodyClassName="grid grid-cols-1 gap-4 sm:grid-cols-2"
            >
              {EDIT_LOAD_ROUTE_FIELDS.map(({ field, type }) => (
                <CommonInputText
                  key={field}
                  id={`edit-${field}`}
                  label={EDIT_LOAD_FIELD_LABELS[field]}
                  labelClassName="text-foreground"
                  type={type}
                  value={values[field]}
                  disabled={isDisabled(field)}
                  onChange={(event) => set(field, event.target.value)}
                  error={field === 'pickupAt' ? pickupAtError : undefined}
                />
              ))}
            </CommonSectionCard>
          </motion.div>

          <motion.div {...getOrderedRevealMotion(2)}>
            <CommonSectionCard
              title="Truck requirement"
              description={EDIT_LOAD_COPY.truckHint}
            >
              <CommonFormField label="Truck type">
                <fieldset
                  disabled={isDisabled('truckBody')}
                  className="disabled:pointer-events-none disabled:opacity-50"
                >
                  <CommonChoiceCards
                    ariaLabel="Truck type"
                    options={EDIT_LOAD_TRUCK_OPTIONS}
                    value={values.truckBody}
                    onChange={(truckBody) => set('truckBody', truckBody)}
                  />
                </fieldset>
              </CommonFormField>
            </CommonSectionCard>
          </motion.div>

          <motion.div {...getOrderedRevealMotion(3)}>
            <CommonSectionCard
              title="Drop site receiver"
              description={EDIT_LOAD_COPY.receiverHint}
              bodyClassName="grid grid-cols-1 gap-4 sm:grid-cols-2"
            >
              <CommonInputText
                id="edit-receiverName"
                label={EDIT_LOAD_FIELD_LABELS.receiverName}
                labelClassName="text-foreground"
                placeholder="Who signs for the goods"
                value={values.receiverName}
                disabled={isDisabled('receiverName')}
                onChange={(event) => set('receiverName', event.target.value)}
                error={showError('receiverName')}
              />
              <CommonInputText
                id="edit-receiverPhone"
                label={EDIT_LOAD_FIELD_LABELS.receiverPhone}
                labelClassName="text-foreground"
                type="tel"
                inputMode="numeric"
                leadingAddon="+91"
                placeholder="10-digit mobile"
                value={values.receiverPhone}
                disabled={isDisabled('receiverPhone')}
                onChange={(event) =>
                  set(
                    'receiverPhone',
                    event.target.value.replace(/\D/g, '').slice(0, 10)
                  )
                }
                error={showError('receiverPhone')}
              />
            </CommonSectionCard>
          </motion.div>
        </div>

        <EditLoadReviewCard
          initial={initial}
          values={values}
          changed={changed}
          saving={saving}
          onSave={handleSave}
          onDiscard={() => {
            setValues(initial);
            setSubmitted(false);
          }}
        />
      </div>
    </div>
  );
}
