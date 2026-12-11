'use client';

import * as React from 'react';
import { Paperclip } from 'lucide-react';
import { toast } from 'sonner';

import { CommonButton } from '@/components/admin/ui/CommonButton';
import { CommonDropdown } from '@/components/admin/ui/CommonDropdown';
import { CommonFormField } from '@/components/admin/ui/CommonFormField';
import { CommonInputText } from '@/components/admin/ui/CommonInputText';
import { CommonSideDrawer } from '@/components/admin/ui/CommonSideDrawer';
import { CommonTextarea } from '@/components/admin/ui/CommonTextarea';
import { LicencePhoto } from '@/components/placement/detail/LicencePhoto';
import {
  EMPLOYEE_NAME_REGEX,
  EMPLOYEE_PHONE_REGEX,
  toMobileDigits,
} from '@/data/employees-data';
import {
  acceptForPurpose,
  validateFileForPurpose,
} from '@/data/upload-policies';
import { usePresignedUpload } from '@/hooks/usePresignedUpload';
import { getApiErrorMessage } from '@/lib/api/getApiErrorMessage';
import { MIN_DRIVER_AGE, latestDateOfBirth } from '@/lib/broker-drivers';
import {
  formatLicenceNumber,
  formatStoredLicenceNumber,
  licenceNumberError,
  normalizeLicenceNumber,
} from '@/lib/driving-licence';
import { formatInputPreservingCaret } from '@/lib/format-input-caret';
import {
  useCreateBrokerDriverMutation,
  useGetBrokersQuery,
  useUpdateBrokerDriverMutation,
} from '@/store/api/loadsmartOpsApi';
import type {
  BrokerDriverDetail,
  BrokerDriverStatus,
  UpdateBrokerDriverBody,
} from '@/types/loadsmart-ops';

type Props = {
  open: boolean;
  onClose: () => void;
  /** Edit this driver; omitted = add a new one. */
  driver?: BrokerDriverDetail;
  /** Preselects the broker when adding from a broker's drivers. */
  defaultBrokerId?: string;
  onSaved?: (driver: BrokerDriverDetail) => void;
};

type PhotoKey = 'front' | 'back';

type Form = {
  brokerId: string;
  fullName: string;
  mobile: string;
  isOnWhatsapp: boolean;
  licenceNumber: string;
  dateOfBirth: string;
  status: BrokerDriverStatus;
  note: string;
};

type Errors = Partial<Record<keyof Form | PhotoKey, string>>;

const STATUS_OPTIONS = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
];

const PHOTO_LABEL: Record<PhotoKey, string> = {
  front: 'Driving licence (front)',
  back: 'Driving licence (back)',
};

const toForm = (d?: BrokerDriverDetail, brokerId?: string): Form => ({
  brokerId: d?.broker.id ?? brokerId ?? '',
  fullName: d?.fullName ?? '',
  mobile: d?.mobile ?? '',
  isOnWhatsapp: d?.isOnWhatsapp ?? true,
  licenceNumber: formatStoredLicenceNumber(d?.licenceNumber),
  dateOfBirth: d?.dateOfBirth ?? '',
  status: d?.status ?? 'active',
  note: d?.note ?? '',
});

/** Checks a field only when it's new or changed, so an older record (a licence Placement saved
 *  before the format check) can still be edited. */
function validate(form: Form, d?: BrokerDriverDetail): Errors {
  const errors: Errors = {};
  if (!d && !form.brokerId) errors.brokerId = 'Pick the broker.';
  const name = form.fullName.trim();
  if (!name) errors.fullName = 'Enter the driver name.';
  else if (name !== d?.fullName && !EMPLOYEE_NAME_REGEX.test(name))
    errors.fullName = "Use letters, spaces, . and ' only.";
  if (!EMPLOYEE_PHONE_REGEX.test(form.mobile))
    errors.mobile = 'Enter a valid 10-digit mobile number.';
  // An unchanged licence saved before this rule passes as it is.
  const licence = normalizeLicenceNumber(form.licenceNumber);
  const licenceError = licenceNumberError(form.licenceNumber);
  if (!licence) errors.licenceNumber = 'Enter the licence number.';
  else if (licence !== d?.licenceNumber && licenceError)
    errors.licenceNumber = licenceError;
  if (!form.dateOfBirth) {
    if (!d?.dateOfBirth) errors.dateOfBirth = 'Enter the date of birth.';
  } else if (form.dateOfBirth !== d?.dateOfBirth) {
    if (form.dateOfBirth > latestDateOfBirth())
      errors.dateOfBirth = `Driver must be at least ${MIN_DRIVER_AGE} years old.`;
    else if (form.dateOfBirth < '1940-01-01')
      errors.dateOfBirth = 'Enter a valid date of birth.';
  }
  return errors;
}

export function BrokerDriverDrawer({
  open,
  onClose,
  driver,
  defaultBrokerId,
  onSaved,
}: Props) {
  const isEdit = Boolean(driver);
  const [createDriver, { isLoading: creating }] =
    useCreateBrokerDriverMutation();
  const [updateDriver, { isLoading: updating }] =
    useUpdateBrokerDriverMutation();
  const { upload, isUploading } = usePresignedUpload();
  const { data: brokers, isLoading: brokersLoading } = useGetBrokersQuery(
    { limit: 100 },
    { skip: !open || isEdit }
  );

  const [form, setForm] = React.useState<Form>(() =>
    toForm(driver, defaultBrokerId)
  );
  const [files, setFiles] = React.useState<Record<PhotoKey, File | null>>({
    front: null,
    back: null,
  });
  const [errors, setErrors] = React.useState<Errors>({});
  const inputRefs = {
    front: React.useRef<HTMLInputElement>(null),
    back: React.useRef<HTMLInputElement>(null),
  };

  // Start from what is saved each time the drawer opens.
  const [wasOpen, setWasOpen] = React.useState(false);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setForm(toForm(driver, defaultBrokerId));
      setFiles({ front: null, back: null });
      setErrors({});
    }
  }

  const set = <K extends keyof Form>(key: K, value: Form[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const pickFile = (key: PhotoKey, file: File | undefined) => {
    if (!file) return;
    const error = validateFileForPurpose(file, 'masters/driver');
    if (error) {
      toast.error('File not accepted', { description: error });
      return;
    }
    setFiles((current) => ({ ...current, [key]: file }));
  };

  const saving = creating || updating || isUploading;

  const submit = async () => {
    const nextErrors = validate(form, driver);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    try {
      const [frontKey, backKey] = await Promise.all(
        (['front', 'back'] as PhotoKey[]).map((key) =>
          files[key]
            ? upload(files[key]!, 'masters/driver').then((f) => f.key)
            : Promise.resolve(undefined)
        )
      );
      const fullName = form.fullName.trim();
      const licenceNumber = normalizeLicenceNumber(form.licenceNumber);
      const note = form.note.trim() || null;

      if (!driver) {
        const saved = await createDriver({
          brokerId: form.brokerId,
          fullName,
          mobile: form.mobile,
          isOnWhatsapp: form.isOnWhatsapp,
          licenceNumber,
          dateOfBirth: form.dateOfBirth,
          licenceFrontFileKey: frontKey ?? null,
          licenceBackFileKey: backKey ?? null,
          status: form.status,
          note,
        }).unwrap();
        toast.success('Driver added');
        onSaved?.(saved);
        onClose();
        return;
      }

      // Only what changed.
      const body: UpdateBrokerDriverBody = {};
      if (fullName !== driver.fullName) body.fullName = fullName;
      if (form.mobile !== driver.mobile) body.mobile = form.mobile;
      if (form.isOnWhatsapp !== driver.isOnWhatsapp)
        body.isOnWhatsapp = form.isOnWhatsapp;
      if (licenceNumber !== driver.licenceNumber)
        body.licenceNumber = licenceNumber;
      if (form.dateOfBirth && form.dateOfBirth !== driver.dateOfBirth)
        body.dateOfBirth = form.dateOfBirth;
      if (form.status !== driver.status) body.status = form.status;
      if (note !== driver.note) body.note = note;
      if (frontKey) body.licenceFrontFileKey = frontKey;
      if (backKey) body.licenceBackFileKey = backKey;
      if (Object.keys(body).length === 0) {
        onClose();
        return;
      }
      const saved = await updateDriver({
        driverId: driver.id,
        body,
      }).unwrap();
      toast.success('Driver saved');
      onSaved?.(saved);
      onClose();
    } catch (error) {
      toast.error(
        isEdit ? 'Could not save the driver' : 'Could not add the driver',
        {
          description: getApiErrorMessage(error),
        }
      );
    }
  };

  const brokerOptions = (brokers?.items ?? []).map((b) => ({
    value: b.id,
    label: `${b.brokerName} · ${b.base}`,
  }));

  return (
    <CommonSideDrawer
      open={open}
      onClose={onClose}
      title={isEdit ? 'Edit driver' : 'Add driver'}
      description={
        isEdit
          ? `Driver for ${driver!.broker.name}.`
          : 'A driver the broker puts on Loadsmart loads.'
      }
      className="sm:max-w-[560px]"
      footer={
        <div className="flex w-full justify-end gap-2">
          <CommonButton label="Cancel" variant="outline" onClick={onClose} />
          <CommonButton
            label={
              isUploading
                ? 'Uploading…'
                : saving
                  ? 'Saving…'
                  : isEdit
                    ? 'Save driver'
                    : 'Add driver'
            }
            onClick={() => void submit()}
            disabled={saving}
          />
        </div>
      }
    >
      <div className="flex flex-col gap-4 px-5 pb-5 sm:grid sm:grid-cols-2">
        {isEdit ? null : (
          <CommonFormField
            label="Broker"
            required
            error={errors.brokerId}
            className="sm:col-span-2"
          >
            <CommonDropdown
              value={form.brokerId}
              onValueChange={(v) => set('brokerId', v)}
              options={brokerOptions}
              placeholder={
                brokersLoading ? 'Loading brokers…' : 'Pick a broker'
              }
              ariaLabel="Broker"
              disabled={brokersLoading}
            />
          </CommonFormField>
        )}
        <CommonInputText
          id="driver-name"
          label="Driver name"
          placeholder="Enter full name"
          required
          maxLength={150}
          value={form.fullName}
          error={errors.fullName}
          onChange={(e) => set('fullName', e.target.value)}
        />
        <CommonInputText
          id="driver-mobile"
          label="Driver mobile"
          type="tel"
          inputMode="numeric"
          placeholder="10-digit mobile number"
          leadingAddon="+91"
          required
          value={form.mobile}
          error={errors.mobile}
          onChange={(e) => set('mobile', toMobileDigits(e.target.value))}
        />
        <CommonInputText
          id="driver-licence"
          label="Driving licence number"
          placeholder="e.g. MH12 20110012345"
          required
          maxLength={30}
          autoComplete="off"
          value={form.licenceNumber}
          error={errors.licenceNumber}
          onChange={(e) =>
            set(
              'licenceNumber',
              formatInputPreservingCaret(e.currentTarget, formatLicenceNumber)
            )
          }
        />
        <CommonInputText
          id="driver-dob"
          label="Date of birth"
          type="date"
          required={!driver?.dateOfBirth}
          max={latestDateOfBirth()}
          value={form.dateOfBirth}
          error={errors.dateOfBirth}
          onChange={(e) => set('dateOfBirth', e.target.value)}
        />
        <label className="flex items-center gap-2 text-[13px] sm:col-span-2">
          <input
            type="checkbox"
            checked={form.isOnWhatsapp}
            onChange={(e) => set('isOnWhatsapp', e.target.checked)}
          />
          On WhatsApp
        </label>

        {(['front', 'back'] as PhotoKey[]).map((key) => {
          const saved = driver?.photos[key] ?? null;
          return (
            <CommonFormField
              key={key}
              label={PHOTO_LABEL[key]}
              aside="JPG, PNG or PDF, up to 5 MB"
            >
              <input
                ref={inputRefs[key]}
                type="file"
                accept={acceptForPurpose('masters/driver')}
                className="hidden"
                onChange={(event) => {
                  pickFile(key, event.target.files?.[0]);
                  event.target.value = '';
                }}
              />
              {!files[key] && saved ? (
                <LicencePhoto
                  fileKey={saved.key}
                  url={saved.url}
                  label="Uploaded"
                  className="mb-2 h-24"
                />
              ) : null}
              <div className="flex items-center gap-2">
                <CommonButton
                  label={
                    <>
                      <Paperclip className="size-3.5" />
                      {files[key] || saved ? 'Replace file' : 'Attach file'}
                    </>
                  }
                  variant="outline"
                  size="sm"
                  onClick={() => inputRefs[key].current?.click()}
                />
                {files[key] ? (
                  <span className="truncate text-[12px] text-muted-foreground">
                    {files[key]!.name}
                  </span>
                ) : null}
              </div>
            </CommonFormField>
          );
        })}

        <CommonFormField label="Status" className="sm:col-span-2">
          <CommonDropdown
            value={form.status}
            onValueChange={(v) => set('status', v as BrokerDriverStatus)}
            options={STATUS_OPTIONS}
            ariaLabel="Status"
          />
        </CommonFormField>
        <CommonFormField
          label="Note"
          htmlFor="driver-note"
          className="sm:col-span-2"
        >
          <CommonTextarea
            id="driver-note"
            rows={3}
            maxLength={500}
            placeholder="Anything Placement should know about this driver"
            value={form.note}
            onChange={(e) => set('note', e.target.value)}
          />
        </CommonFormField>
      </div>
    </CommonSideDrawer>
  );
}
