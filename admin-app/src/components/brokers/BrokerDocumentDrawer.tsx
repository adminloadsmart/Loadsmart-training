'use client';

import * as React from 'react';
import { toast } from 'sonner';

import { CommonButton } from '@/components/admin/ui/CommonButton';
import { CommonDropdown } from '@/components/admin/ui/CommonDropdown';
import { CommonFormField } from '@/components/admin/ui/CommonFormField';
import { CommonInputText } from '@/components/admin/ui/CommonInputText';
import { CommonSideDrawer } from '@/components/admin/ui/CommonSideDrawer';
import { CommonTextarea } from '@/components/admin/ui/CommonTextarea';
import { getApiErrorMessage } from '@/lib/api/getApiErrorMessage';
import {
  BROKER_DOCUMENT_RULES,
  BROKER_DOCUMENT_TYPES,
  formatAadhaar,
  normaliseDocumentNumber,
} from '@/lib/brokers';
import { useSaveBrokerDocumentMutation } from '@/store/api/loadsmartOpsApi';
import type { BrokerDocument, BrokerDocumentType } from '@/types/loadsmart-ops';

type Props = {
  brokerId: string;
  /** The document to edit; null adds a new one. */
  document: BrokerDocument | null;
  /** The broker's documents — PAN, Aadhaar and GST can be on file only once. */
  existing: BrokerDocument[];
  open: boolean;
  onClose: () => void;
};

type Form = {
  docType: BrokerDocumentType;
  docNumber: string;
  issuedOn: string;
  expiresOn: string;
  note: string;
};
type Errors = Partial<Record<keyof Form, string>>;

const TYPES = Object.keys(BROKER_DOCUMENT_TYPES) as BrokerDocumentType[];
const today = () => new Date().toISOString().slice(0, 10);

/** An older Aadhaar record kept only its last 4 digits — it starts empty to be re-entered. */
const toForm = (d: BrokerDocument | null, type: BrokerDocumentType): Form => ({
  docType: d?.docType ?? type,
  docNumber:
    d?.docType === 'aadhaar'
      ? /^\d{12}$/.test(d.docNumber ?? '')
        ? formatAadhaar(d.docNumber!)
        : ''
      : (d?.docNumber ?? ''),
  issuedOn: d?.issuedOn ?? '',
  expiresOn: d?.expiresOn ?? '',
  note: d?.note ?? '',
});

/** Same rules as the backend (broker-document.rules.ts). */
function validate(form: Form): Errors {
  const errors: Errors = {};
  const rule = BROKER_DOCUMENT_RULES[form.docType];
  const number = normaliseDocumentNumber(form.docType, form.docNumber);
  if (!number) {
    if (rule.numberRequired)
      errors.docNumber = `Enter the ${rule.numberLabel.toLowerCase()}.`;
  } else if (!rule.pattern.test(number)) {
    errors.docNumber = rule.message;
  }
  if (rule.issuedOnRequired && !form.issuedOn)
    errors.issuedOn = 'Enter the issue date.';
  else if (form.issuedOn && form.issuedOn > today())
    errors.issuedOn = "Issue date can't be in the future.";
  if (rule.expiresOnRequired && !form.expiresOn)
    errors.expiresOn = 'Enter the valid-till date.';
  else if (form.issuedOn && form.expiresOn && form.expiresOn < form.issuedOn)
    errors.expiresOn = 'Must be after the issue date.';
  if (rule.noteRequired && !form.note.trim())
    errors.note = 'Describe what this document is.';
  return errors;
}

export function BrokerDocumentDrawer({
  brokerId,
  document,
  existing,
  open,
  onClose,
}: Props) {
  const [saveDocument, { isLoading }] = useSaveBrokerDocumentMutation();

  // Types that can be on file once and already are (other than this one) can't be picked.
  const taken = new Set(
    existing
      .filter(
        (d) => d.id !== document?.id && BROKER_DOCUMENT_RULES[d.docType].single
      )
      .map((d) => d.docType)
  );
  const firstFree = TYPES.find((t) => !taken.has(t)) ?? 'other';

  const [form, setForm] = React.useState<Form>(() =>
    toForm(document, firstFree)
  );
  const [submitted, setSubmitted] = React.useState(false);

  const [wasOpen, setWasOpen] = React.useState(false);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setForm(toForm(document, firstFree));
      setSubmitted(false);
    }
  }

  const rule = BROKER_DOCUMENT_RULES[form.docType];
  const errors = submitted ? validate(form) : {};

  const set = <K extends keyof Form>(key: K, value: Form[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const changeType = (type: BrokerDocumentType) =>
    // Each type has its own number format, so the number starts again.
    setForm((f) => ({ ...f, docType: type, docNumber: '' }));

  const onNumberChange = (raw: string) => {
    if (rule.numeric) {
      const digits = raw.replace(/\D/g, '').slice(0, 12);
      // Aadhaar reads as "2345 6789 0123".
      set(
        'docNumber',
        form.docType === 'aadhaar'
          ? digits.replace(/(\d{4})(?=\d)/g, '$1 ')
          : digits
      );
    } else {
      set('docNumber', raw.toUpperCase().replace(/[^A-Z0-9/ -]/g, ''));
    }
  };

  const submit = async () => {
    setSubmitted(true);
    if (Object.keys(validate(form)).length > 0) return;
    const number = normaliseDocumentNumber(form.docType, form.docNumber);
    try {
      await saveDocument({
        brokerId,
        documentId: document?.id,
        body: {
          docType: form.docType,
          docNumber: number || null,
          issuedOn: form.issuedOn || null,
          expiresOn: form.expiresOn || null,
          note: form.note.trim() || null,
        },
      }).unwrap();
      toast.success(document ? 'Document saved' : 'Document added');
      onClose();
    } catch (error) {
      toast.error('Could not save the document', {
        description: getApiErrorMessage(error),
      });
    }
  };

  return (
    <CommonSideDrawer
      open={open}
      onClose={onClose}
      title={document ? 'Edit document' : 'Add document'}
      description="Record the document's details. No file is uploaded."
      footer={
        <div className="flex w-full justify-end gap-2">
          <CommonButton label="Cancel" variant="outline" onClick={onClose} />
          <CommonButton
            label={isLoading ? 'Saving…' : 'Save document'}
            onClick={submit}
            disabled={isLoading}
          />
        </div>
      }
    >
      <div className="flex flex-col gap-5 px-5 pb-5">
        <CommonFormField
          label="Document type"
          required
          hint={
            taken.size
              ? `${[...taken].map((t) => BROKER_DOCUMENT_TYPES[t]).join(', ')} already on file — edit ${taken.size === 1 ? 'it' : 'those'} instead.`
              : undefined
          }
        >
          <CommonDropdown
            value={form.docType}
            onValueChange={(v) => changeType(v as BrokerDocumentType)}
            options={TYPES.filter((t) => !taken.has(t)).map((t) => ({
              value: t,
              label: BROKER_DOCUMENT_TYPES[t],
            }))}
            ariaLabel="Document type"
          />
        </CommonFormField>
        <div className="flex flex-col gap-1.5">
          <CommonInputText
            id="document-number"
            label={rule.numberLabel}
            required={rule.numberRequired}
            maxLength={rule.maxLength}
            inputMode={rule.numeric ? 'numeric' : undefined}
            autoComplete="off"
            placeholder={rule.placeholder}
            value={form.docNumber}
            error={errors.docNumber}
            onChange={(e) => onNumberChange(e.target.value)}
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <CommonInputText
            id="document-issued-on"
            label={form.docType === 'agreement' ? 'Signed on' : 'Issued on'}
            required={rule.issuedOnRequired}
            type="date"
            max={today()}
            value={form.issuedOn}
            error={errors.issuedOn}
            onChange={(e) => set('issuedOn', e.target.value)}
          />
          <CommonInputText
            id="document-expires-on"
            label="Valid till"
            required={rule.expiresOnRequired}
            type="date"
            min={form.issuedOn || undefined}
            value={form.expiresOn}
            error={errors.expiresOn}
            onChange={(e) => set('expiresOn', e.target.value)}
          />
        </div>
        <CommonFormField
          label="Note"
          htmlFor="document-note"
          required={rule.noteRequired}
          error={errors.note}
          hint={`${form.note.length}/500`}
        >
          <CommonTextarea
            id="document-note"
            rows={3}
            maxLength={500}
            placeholder={
              rule.noteRequired ? 'What is this document?' : undefined
            }
            value={form.note}
            onChange={(e) => set('note', e.target.value)}
          />
        </CommonFormField>
      </div>
    </CommonSideDrawer>
  );
}
