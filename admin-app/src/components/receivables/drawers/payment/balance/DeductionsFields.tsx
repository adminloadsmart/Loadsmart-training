'use client';

import { BAD_INPUT, LINK_BTN, STACK } from '@/components/receivables/ui';
import { cn } from '@/lib/utils';
import { Button } from '@/components/receivables/ui-button';
import { CommonFormField } from '@/components/admin/ui/CommonFormField';
import { Input } from '@/components/admin/ui/Input';

type Deduction = { amount: string; reason: string };

// The repeatable "other deduction" rows on the balance-payment form.
export function DeductionsFields({
  deductions,
  setDeductions,
  deductionErrors,
  updateDeduction,
}: {
  deductions: Deduction[];
  setDeductions: (next: Deduction[]) => void;
  deductionErrors: Record<string, string>;
  updateDeduction: (
    index: number,
    field: 'amount' | 'reason',
    value: string
  ) => void;
}) {
  return (
    <div className={cn(STACK, 'gap-[10px]')}>
      {deductions.map((deduction, index) => (
        <div
          key={index}
          className="grid grid-cols-[160px_1fr_auto] items-end gap-[14px]"
        >
          <CommonFormField
            label={index ? '' : 'Other deduction (₹)'}
            error={deductionErrors['amount' + index]}
          >
            <Input
              inputMode="numeric"
              value={deduction.amount}
              onChange={(event) =>
                updateDeduction(index, 'amount', event.target.value)
              }
              aria-invalid={!!deductionErrors['amount' + index]}
              className={
                deductionErrors['amount' + index] ? BAD_INPUT : undefined
              }
            />
          </CommonFormField>
          <CommonFormField
            label={index ? '' : 'Reason'}
            error={deductionErrors['reason' + index]}
          >
            <Input
              placeholder="e.g. Shortage claim, 14 bags"
              value={deduction.reason}
              onChange={(event) =>
                updateDeduction(index, 'reason', event.target.value)
              }
              aria-invalid={!!deductionErrors['reason' + index]}
              className={
                deductionErrors['reason' + index] ? BAD_INPUT : undefined
              }
            />
          </CommonFormField>
          {deductions.length > 1 ? (
            <Button
              variant="outline"
              size="xs"
              aria-label="Remove deduction"
              onClick={() =>
                setDeductions(deductions.filter((_, i) => i !== index))
              }
            >
              Remove
            </Button>
          ) : (
            <span />
          )}
        </div>
      ))}
      <div>
        <Button
          variant="ghost"
          size="sm"
          className={LINK_BTN}
          onClick={() =>
            setDeductions([...deductions, { amount: '', reason: '' }])
          }
        >
          Add another deduction
        </Button>
      </div>
    </div>
  );
}
