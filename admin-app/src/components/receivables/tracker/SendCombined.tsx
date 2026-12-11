'use client';

import * as React from 'react';
import { sendCombined } from '@/components/receivables/model/actions';
import { SH } from '@/components/receivables/data/records';
import type { Combined } from '@/components/receivables/model/types';
import {
  add,
  badEmails,
  fd,
  INR,
  TODAY,
} from '@/components/receivables/model/util';
import {
  BAD_INPUT,
  BIG,
  CALC,
  CARD,
  Chip,
  G2,
  HSTACK,
  MUT,
  SM,
  STACK,
  SUBMUT,
} from '@/components/receivables/ui';
import { cn } from '@/lib/utils';
import { Button } from '@/components/receivables/ui-button';
import { CommonSectionCard } from '@/components/admin/ui/CommonSectionCard';
import { CommonFormField } from '@/components/admin/ui/CommonFormField';
import { Input } from '@/components/admin/ui/Input';

/* ---------- one combined invoice ---------- */
export function SendCombined({
  combined,
  ready,
  why,
  total,
  count,
}: {
  combined: Combined;
  ready: boolean;
  why: string;
  total: number;
  count: number;
}) {
  const shipper = SH[combined.sh];
  const [to, setTo] = React.useState(combined.to);
  const [cc, setCc] = React.useState(combined.cc);
  const [errors, setErrors] = React.useState<{ to?: string; cc?: string }>({});
  const send = () => {
    const newErrors = {
      to: to && badEmails(to) ? 'Enter valid emails' : '',
      cc: cc && badEmails(cc) ? 'One of these emails is not valid' : '',
    };
    setErrors(newErrors);
    // The fields stay for the email still to be built; nothing is emailed yet.
    if (!newErrors.to && !newErrors.cc) sendCombined(combined);
  };
  return (
    <CommonSectionCard title="3 · Send the combined invoice">
      <div className={cn(G2, 'mb-[16px]')}>
        <CommonFormField label="Invoice receipt date">
          <div className={CALC}>{fd(TODAY)} (on send)</div>
        </CommonFormField>
        <CommonFormField label={`Due date · ${shipper.credit} credit days`}>
          <div className={CALC}>{fd(add(TODAY, shipper.credit))}</div>
        </CommonFormField>
        <CommonFormField label="Follow-up date">
          <div className={CALC}>
            {fd(
              shipper.credit <= 6
                ? add(TODAY, 1)
                : add(TODAY, shipper.credit - 6)
            )}
          </div>
        </CommonFormField>
      </div>
      <div
        className={cn(
          STACK,
          'rounded-[10px] border border-[#E3E7EE] bg-[#FAFBFD] px-[16px] py-[14px]'
        )}
      >
        <CommonFormField label="To" error={errors.to}>
          <Input
            value={to}
            onChange={(event) => setTo(event.target.value)}
            disabled={!ready}
            aria-invalid={!!errors.to}
            className={errors.to ? BAD_INPUT : undefined}
          />
        </CommonFormField>
        <CommonFormField label="CC" error={errors.cc}>
          <Input
            value={cc}
            onChange={(event) => setCc(event.target.value)}
            disabled={!ready}
            aria-invalid={!!errors.cc}
            className={errors.cc ? BAD_INPUT : undefined}
          />
        </CommonFormField>
        <div className={SM}>
          <span className={MUT}>Subject</span> &nbsp;{combined.number} · {count}{' '}
          loads · {INR(total)}
        </div>
        <div className={HSTACK}>
          <Chip>{count} invoice PDFs</Chip>
          <Chip>Summary sheet</Chip>
          <Chip>{count} POD images</Chip>
        </div>
      </div>
      <div className={cn(SUBMUT, 'mt-[12px]')}>
        Email isn’t sent from here yet. Sending puts each invoice in the
        shipper’s app.
      </div>
      <div className={cn(HSTACK, 'mt-[16px]')}>
        <Button size="sm" disabled={!ready} onClick={send}>
          Review and send
        </Button>
        {!ready && <span className={SUBMUT}>{why}</span>}
      </div>
    </CommonSectionCard>
  );
}

export function AmountBox({
  label,
  value,
  sub,
}: {
  label: string;
  value: string;
  sub: string;
}) {
  return (
    <div className={cn(CARD, 'p-[20px]')}>
      <div className={SUBMUT}>{label}</div>
      <div className={BIG}>{value}</div>
      <div className={SUBMUT}>{sub}</div>
    </div>
  );
}
