'use client';

import * as React from 'react';
import { Plus, X } from 'lucide-react';
import { toast } from 'sonner';

import { CommonButton } from '@/components/admin/ui/CommonButton';
import { CommonDropdown } from '@/components/admin/ui/CommonDropdown';
import { CommonFormField } from '@/components/admin/ui/CommonFormField';
import { CommonInputText } from '@/components/admin/ui/CommonInputText';
import { CommonSideDrawer } from '@/components/admin/ui/CommonSideDrawer';
import { CommonTextarea } from '@/components/admin/ui/CommonTextarea';
import { getApiErrorMessage } from '@/lib/api/getApiErrorMessage';
import { TERM_HEADS, termsToBody } from '@/lib/shipper-terms';
import { useSaveShipperTermsMutation } from '@/store/api/loadsmartOpsApi';
import type { ShipperTerms } from '@/types/loadsmart-ops';

type Props = {
  tenantId: string;
  terms: ShipperTerms;
  open: boolean;
  onClose: () => void;
};

type Rule = { head: string; amount: string };

const numOrNull = (text: string): number | null =>
  text.trim() === '' ? null : Number(text);

const SELECT_CLASS =
  'rounded-xl border border-border bg-card px-3 py-2.5 text-[13px] outline-none';

export function EditTermsDrawer({ tenantId, terms, open, onClose }: Props) {
  const [save, { isLoading }] = useSaveShipperTermsMutation();
  const initial = React.useMemo(() => termsToBody(terms), [terms]);

  const [advance, setAdvance] = React.useState('');
  const [advanceDays, setAdvanceDays] = React.useState('');
  const [balancePayer, setBalancePaidBy] = React.useState(initial.balancePayer);
  const [creditDays, setCreditDays] = React.useState('');
  const [podType, setPodType] = React.useState(initial.podType);
  const [physicalLr, setPhysicalLr] = React.useState(false);
  const [lrNote, setLrNote] = React.useState('');
  const [preapproved, setPreapproved] = React.useState<Rule[]>([]);
  const [billing, setBilling] = React.useState<Rule[]>([]);
  const [billingNote, setBillingNote] = React.useState('');
  // '' = not set: invoices take Settings' default.
  const [gstTreatment, setGstTreatment] = React.useState<
    '' | 'forward_charge' | 'reverse_charge'
  >('');

  // Start from what is saved each time the drawer opens.
  const [wasOpen, setWasOpen] = React.useState(false);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setAdvance(initial.shipperAdvancePercent?.toString() ?? '');
      setAdvanceDays(initial.shipperAdvanceDays?.toString() ?? '');
      setBalancePaidBy(initial.balancePayer);
      setCreditDays(initial.creditDays?.toString() ?? '');
      setPodType(initial.podType);
      setPhysicalLr(initial.physicalLr);
      setLrNote(initial.physicalLrNote ?? '');
      setPreapproved(
        initial.preapprovedCharges.map((c) => ({
          head: c.head,
          amount: c.maxAmount?.toString() ?? '',
        }))
      );
      setBilling(
        initial.billingInstructions.map((c) => ({
          head: c.head,
          amount: c.notBilledUnder.toString(),
        }))
      );
      setBillingNote(initial.billingNote ?? '');
      setGstTreatment(initial.gstTreatment ?? '');
    }
  }

  const submit = async () => {
    try {
      await save({
        tenantId,
        body: {
          shipperAdvancePercent: numOrNull(advance),
          shipperAdvanceDays: numOrNull(advanceDays),
          balancePayer,
          podType,
          creditDays: numOrNull(creditDays),
          physicalLr,
          physicalLrNote: physicalLr ? lrNote.trim() || null : null,
          preapprovedCharges: preapproved.map((rule) => ({
            head: rule.head,
            maxAmount: numOrNull(rule.amount),
          })),
          billingInstructions: billing
            .filter((rule) => rule.amount.trim() !== '')
            .map((rule) => ({
              head: rule.head,
              notBilledUnder: Number(rule.amount),
            })),
          billingNote: billingNote.trim() || null,
          gstTreatment: gstTreatment || null,
        },
      }).unwrap();
      toast.success('Terms saved', {
        description: 'They apply to new loads.',
      });
      onClose();
    } catch (error) {
      toast.error('Could not save the terms', {
        description: getApiErrorMessage(error),
      });
    }
  };

  const headOptions = TERM_HEADS.map((h) => ({
    value: h.value,
    label: h.label,
  }));

  const ruleEditor = (
    rules: Rule[],
    setRules: (next: Rule[]) => void,
    amountLabel: string
  ) => (
    <div className="flex flex-col gap-2">
      {rules.map((rule, index) => (
        <div key={index} className="flex items-center gap-2">
          <CommonDropdown
            value={rule.head}
            onValueChange={(head) =>
              setRules(rules.map((r, i) => (i === index ? { ...r, head } : r)))
            }
            options={headOptions}
            ariaLabel="Charge"
            className="w-[190px]"
          />
          <input
            type="number"
            min={0}
            value={rule.amount}
            placeholder={amountLabel}
            onChange={(event) =>
              setRules(
                rules.map((r, i) =>
                  i === index ? { ...r, amount: event.target.value } : r
                )
              )
            }
            className={`${SELECT_CLASS} w-full`}
          />
          <button
            type="button"
            aria-label="Remove"
            onClick={() => setRules(rules.filter((_, i) => i !== index))}
            className="rounded-lg p-2 text-muted-foreground hover:bg-muted"
          >
            <X className="size-4" />
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={() =>
          setRules([...rules, { head: TERM_HEADS[0].value, amount: '' }])
        }
        className="inline-flex w-fit items-center gap-1.5 text-[13px] font-medium text-primary"
      >
        <Plus className="size-4" />
        Add
      </button>
    </div>
  );

  return (
    <CommonSideDrawer
      open={open}
      onClose={onClose}
      title="Edit terms"
      description="Applies to new loads. Loads already posted keep their terms."
      footer={
        <div className="flex justify-end gap-2">
          <CommonButton label="Cancel" variant="outline" onClick={onClose} />
          <CommonButton
            label={isLoading ? 'Saving…' : 'Save terms'}
            onClick={submit}
            disabled={isLoading}
          />
        </div>
      }
    >
      <div className="flex flex-col gap-5 px-5 pb-5">
        <div className="grid grid-cols-2 gap-3">
          <CommonInputText
            id="terms-advance"
            label="Shipper advance (%)"
            type="number"
            min={0}
            max={100}
            value={advance}
            onChange={(e) => setAdvance(e.target.value)}
          />
          <CommonInputText
            id="terms-advance-days"
            label="Due within (days of loading)"
            type="number"
            min={0}
            max={30}
            value={advanceDays}
            onChange={(e) => setAdvanceDays(e.target.value)}
          />
        </div>

        <CommonFormField label="Balance paid by">
          <CommonDropdown
            value={balancePayer}
            onValueChange={(v) =>
              setBalancePaidBy(v as 'shipper' | 'consignee')
            }
            options={[
              { value: 'shipper', label: 'Shipper' },
              { value: 'consignee', label: 'Consignee' },
            ]}
            ariaLabel="Balance paid by"
          />
        </CommonFormField>

        <CommonInputText
          id="terms-credit"
          label="Balance due (days from invoice receipt)"
          type="number"
          min={0}
          value={creditDays}
          placeholder="Default from Settings"
          onChange={(e) => setCreditDays(e.target.value)}
        />

        <CommonFormField
          label="GST treatment"
          hint="Prefilled on this shipper's freight invoices."
        >
          <CommonDropdown
            value={gstTreatment || 'settings'}
            onValueChange={(v) =>
              setGstTreatment(
                v === 'settings'
                  ? ''
                  : (v as 'forward_charge' | 'reverse_charge')
              )
            }
            options={[
              { value: 'settings', label: 'Default from Settings' },
              { value: 'forward_charge', label: 'Forward charge' },
              { value: 'reverse_charge', label: 'Reverse charge' },
            ]}
            ariaLabel="GST treatment"
          />
        </CommonFormField>

        <CommonFormField label="POD type">
          <CommonDropdown
            value={podType}
            onValueChange={(v) => setPodType(v as 'image' | 'original')}
            options={[
              { value: 'image', label: 'ePOD (POD image)' },
              { value: 'original', label: 'Original POD (physical)' },
            ]}
            ariaLabel="POD type"
          />
        </CommonFormField>

        <CommonFormField label="Physical LR">
          <label className="flex items-center gap-2 text-[13px]">
            <input
              type="checkbox"
              checked={physicalLr}
              onChange={(e) => setPhysicalLr(e.target.checked)}
            />
            This shipper needs a physical LR
          </label>
          {physicalLr ? (
            <input
              value={lrNote}
              maxLength={300}
              placeholder="e.g. 1 book of 20 issued 3 Aug"
              onChange={(e) => setLrNote(e.target.value)}
              className={`${SELECT_CLASS} mt-2 w-full`}
            />
          ) : null}
        </CommonFormField>

        <CommonFormField
          label="Preapproved charges"
          hint="Raised under these heads are approved at once, up to the amount (empty: any amount)."
        >
          {ruleEditor(preapproved, setPreapproved, 'Up to ₹ (optional)')}
        </CommonFormField>

        <CommonFormField
          label="Billing"
          hint="Charges under the amount are not billed."
        >
          {ruleEditor(billing, setBilling, 'Bill only above ₹')}
        </CommonFormField>

        <CommonFormField label="Billing note">
          <CommonTextarea
            id="terms-billing-note"
            value={billingNote}
            maxLength={1000}
            onChange={(e) => setBillingNote(e.target.value)}
          />
        </CommonFormField>
      </div>
    </CommonSideDrawer>
  );
}
