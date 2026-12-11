'use client';

import { COURIERS, TODAY, iso } from '@/components/receivables/model/util';
import { G2, useForm } from '@/components/receivables/ui';

import { CommonFormField } from '@/components/admin/ui/CommonFormField';
import { Input } from '@/components/admin/ui/Input';
import { CommonDropdown } from '@/components/admin/ui/CommonDropdown';
import { opts } from '@/components/receivables/ui';

// Courier, AWB or hand carrier: shared by sending and editing.
export function useCourier(init: {
  via: string;
  other: string;
  awb: string;
  hand: string;
  sent: string;
  exp: string;
}) {
  const form = useForm(init);
  const fields = (withSent: boolean) => (
    <>
      <CommonFormField label="Sent via" required>
        <CommonDropdown options={opts(COURIERS)} {...form.select('via')} />
      </CommonFormField>
      {form.v.via === 'Other courier' && (
        <CommonFormField label="Courier name" required error={form.err.other}>
          <Input {...form.input('other')} />
        </CommonFormField>
      )}
      {form.v.via === 'By hand' ? (
        <CommonFormField label="Carried by" required error={form.err.hand}>
          <Input {...form.input('hand')} />
        </CommonFormField>
      ) : (
        <CommonFormField
          label="AWB or docket number"
          required
          error={form.err.awb}
        >
          <Input autoComplete="off" {...form.input('awb')} />
        </CommonFormField>
      )}
      {withSent ? (
        <div className={G2}>
          <CommonFormField label="Sent on" required error={form.err.sent}>
            <Input type="date" max={iso(TODAY)} {...form.input('sent')} />
          </CommonFormField>
          <CommonFormField
            label="Expected delivery"
            required
            error={form.err.exp}
          >
            <Input type="date" {...form.input('exp')} />
          </CommonFormField>
        </div>
      ) : (
        <CommonFormField
          label="Expected delivery"
          required
          error={form.err.exp}
        >
          <Input type="date" {...form.input('exp')} />
        </CommonFormField>
      )}
    </>
  );
  const errors = (awbMsg: string): Record<string, string> => {
    const values = form.v;
    if (values.via === 'By hand')
      return { hand: values.hand ? '' : 'Who is carrying it?' };
    return {
      other:
        values.via === 'Other courier' && !values.other
          ? 'Enter the courier name'
          : '',
      awb: /^[A-Za-z0-9]{5,20}$/.test(values.awb) ? '' : awbMsg,
    };
  };
  const value = () => {
    const isHand = form.v.via === 'By hand';
    return {
      via: form.v.via === 'Other courier' ? form.v.other : form.v.via,
      awb: isHand ? '' : form.v.awb,
      hand: isHand ? form.v.hand : '',
    };
  };
  return { form, fields, errors, value };
}
