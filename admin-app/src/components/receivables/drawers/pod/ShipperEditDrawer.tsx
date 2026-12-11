'use client';

import * as React from 'react';
import { run, send, upload } from '@/components/receivables/model/api';
import { arApi } from '@/store/api/arApi';

import { commit, overlay, S } from '@/components/receivables/model/store';
import type { Combined, Shipper } from '@/components/receivables/model/types';
import { GSTIN_RE } from '@/components/receivables/model/util';
import {
  Check,
  Drawer,
  FileInput,
  Foot,
  G2,
  MUT,
  Note,
  SM,
  useForm,
} from '@/components/receivables/ui';
import { cn } from '@/lib/utils';

import { CommonFormField } from '@/components/admin/ui/CommonFormField';
import { Input } from '@/components/admin/ui/Input';
import { CommonTextarea } from '@/components/admin/ui/CommonTextarea';

/* ---------- shipper master and combined summary ---------- */
export function ShipperEditDrawer({ s: shipper }: { s: Shipper }) {
  const form = useForm({
    addr: shipper.addr,
    gstin: shipper.gstin,
    credit: String(shipper.credit),
    adv: String(shipper.adv),
    sbi: shipper.sbi,
  });
  const [weekly, setWeekly] = React.useState(shipper.weekly);
  const save = () => {
    const normalizedGstin = form.v.gstin.toUpperCase();
    const isValid = form.check({
      addr: form.v.addr ? '' : 'Enter the address',
      gstin: GSTIN_RE.test(normalizedGstin) ? '' : 'Not a valid GSTIN',
      credit: /^\d{1,3}$/.test(form.v.credit) ? '' : 'Whole days, 0 to 999',
      adv: /^\d{1,3}$/.test(form.v.adv) && +form.v.adv <= 100 ? '' : '0 to 100',
    });
    if (!isValid) return;
    run(
      () =>
        send(
          arApi.endpoints.saveArShipperBilling.initiate({
            tenantId: shipper.id,
            body: {
              billTo: {
                name: shipper.name,
                address: form.v.addr,
                gstin: normalizedGstin,
              },
              creditDays: +form.v.credit,
              shipperAdvancePercent: +form.v.adv,
              billingNote: form.v.sbi || null,
              weeklyCombinedBilling: weekly,
            },
          })
        ),
      'Shipper saved'
    );
  };
  return (
    <Drawer title={`Edit ${shipper.name}`} foot={<Foot onClick={save} />}>
      <Note kind="ctx">
        Applies to invoices raised from now on. Invoices already sent keep their
        values.
      </Note>
      <CommonFormField label="Bill-to address" required error={form.err.addr}>
        <CommonTextarea {...form.input('addr')} />
      </CommonFormField>
      <CommonFormField label="GSTIN" required error={form.err.gstin}>
        <Input maxLength={15} {...form.input('gstin')} className="uppercase" />
      </CommonFormField>
      <div className={G2}>
        <CommonFormField label="Credit days" required error={form.err.credit}>
          <Input inputMode="numeric" {...form.input('credit')} />
        </CommonFormField>
        <CommonFormField
          label="Default advance %"
          required
          error={form.err.adv}
        >
          <Input inputMode="numeric" {...form.input('adv')} />
        </CommonFormField>
      </div>
      <CommonFormField label="Special billing instructions">
        <CommonTextarea {...form.input('sbi')} />
      </CommonFormField>
      <Check checked={weekly} onChange={setWeekly}>
        Weekly combined billing
      </Check>
      <div className={cn(SM, MUT)}>
        POD term ({shipper.pod === 'original' ? 'Original POD' : 'POD image'})
        and balance paid by ({shipper.paidBy}) are set by the approval team.
      </div>
    </Drawer>
  );
}

export function SummarySheetDrawer({ c: combined }: { c: Combined }) {
  const [file, setFile] = React.useState<File | null>(null);
  const [err, setErr] = React.useState('');
  const save = () => {
    if (!file) return setErr('Choose the summary sheet');
    run(async () => {
      const key = await upload(file, 'loads/invoice');
      if (combined.id === 'new' && S.cmbDraft)
        S.cmbDraft.summary = { name: file.name, key };
      else
        await send(
          arApi.endpoints.attachArCombinedSummary.initiate({
            combinedId: combined.id,
            fileKey: key,
          })
        );
      overlay.drawer = null;
      commit();
    }, 'Summary sheet uploaded');
  };
  return (
    <Drawer
      title="Upload summary sheet from accounts"
      foot={<Foot label="Upload" onClick={save} />}
    >
      <CommonFormField
        label="Summary sheet (PDF or image)"
        required
        error={err}
      >
        <FileInput accept=".pdf,.jpg,.jpeg,.png" onFile={setFile} bad={!!err} />
      </CommonFormField>
    </Drawer>
  );
}
