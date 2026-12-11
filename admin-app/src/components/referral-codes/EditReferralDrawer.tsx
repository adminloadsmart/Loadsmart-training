'use client';

import * as React from 'react';

import { CommonButton } from '@/components/admin/ui/CommonButton';
import { CommonDrawer } from '@/components/admin/ui/CommonDrawer';
import { CommonInputText } from '@/components/admin/ui/CommonInputText';
import { todayDateString } from '@/data/referral-code-data';
import type { EditReferralDrawerProps } from '@/types/components/referral-codes';

export function EditReferralDrawer({
  open,
  code,
  salesStaff,
  submitting,
  onClose,
  onSave,
}: EditReferralDrawerProps) {
  const [validUntil, setValidUntil] = React.useState(code?.validUntil ?? '');
  const [syncedCodeId, setSyncedCodeId] = React.useState(code?.id);

  if (code && code.id !== syncedCodeId) {
    setSyncedCodeId(code.id);
    setValidUntil(code.validUntil ?? '');
  }

  if (!open || !code) return null;

  const owner = salesStaff.find((s) => s.id === code.ownerUserId);
  const today = todayDateString();
  const isValidUntilValid = !validUntil || validUntil >= today;
  const canSubmit = isValidUntilValid && !submitting;

  const handleSubmit = async () => {
    if (!canSubmit) return;
    await onSave({
      validUntil: validUntil || null,
    });
  };

  return (
    <CommonDrawer
      open={open}
      onClose={onClose}
      title={`Edit — ${code.code}`}
      sub="Super Admin Only"
    >
      <div className="flex flex-col gap-1.5">
        <label className="text-[13px] font-medium text-foreground">
          Salesperson
        </label>
        <div className="rounded-md border border-border bg-muted/40 px-3 py-2 text-[13px]">
          {owner
            ? `${owner.fullName} — ${owner.coverage}`
            : code.ownerUserId
              ? 'Unknown Salesperson'
              : 'No Employee — Unassigned'}
        </div>
        <p className="text-[11.5px] text-muted-foreground">
          Owner Can&apos;t Be Changed Here — Revoke this Code and Generate a New
          One to Assign it Differently.
        </p>
      </div>

      {/* The error sits below the row, not inside the input, so items-end keeps the button level
          with the input box instead of the error text. */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-end gap-2">
          <CommonInputText
            id="referral-edit-valid-until"
            label="Valid Until"
            type="date"
            min={today}
            value={validUntil}
            onChange={(e) => setValidUntil(e.target.value)}
            className={
              !isValidUntilValid
                ? 'border-destructive focus-visible:ring-destructive'
                : undefined
            }
            aria-invalid={!isValidUntilValid}
          />
          {validUntil ? (
            <CommonButton
              label="Remove Date"
              variant="outline"
              className="h-9 shrink-0 bg-card"
              onClick={() => setValidUntil('')}
            />
          ) : null}
        </div>
        {!isValidUntilValid ? (
          <span className="text-[11.5px] font-medium text-destructive">
            Can&apos;t Be Before Today
          </span>
        ) : null}
      </div>
      <p className="text-[11.5px] text-muted-foreground">
        {validUntil
          ? 'The Code Itself Can’t Be Changed — Generate a New One If it Needs to Change. Remove the Date to Make it Never Expire.'
          : 'No Expiry — this Code Stays Valid Until it is Revoked.'}
      </p>

      <CommonButton
        label="Save Changes"
        isLoading={submitting}
        loadingText="Saving…"
        className="w-full"
        disabled={!canSubmit}
        onClick={handleSubmit}
      />
    </CommonDrawer>
  );
}
